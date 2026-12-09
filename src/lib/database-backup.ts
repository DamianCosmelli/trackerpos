import BetterSqlite3 from "better-sqlite3";
import path from "node:path";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";

type Db = InstanceType<typeof BetterSqlite3>;

const SQLITE_HEADER = "SQLite format 3\u0000";
const MAX_RESTORE_BYTES = 100 * 1024 * 1024;

/** Data tables restored from a backup. Credentials and migration history are preserved. */
const RESTORE_ORDER = [
  "Plataforma",
  "Cv",
  "Empresa",
  "Estado",
  "Moneda",
  "FormatoPostulacion",
  "Perfil",
  "Postulacion",
  "PostulacionFormato",
] as const;

/** Delete order: children before parents. */
const DELETE_ORDER = [...RESTORE_ORDER].reverse();

export function resolveDatabaseFilePath(url = process.env.DATABASE_URL): string {
  if (!url) throw new Error("DATABASE_URL no está definida");

  const withoutScheme = url.startsWith("file:") ? url.slice("file:".length) : url;
  const clean = withoutScheme.split("?")[0].replace(/^\/\/(?=[A-Za-z]:)/, "");
  return path.isAbsolute(clean) ? clean : path.resolve(/*turbopackIgnore: true*/ process.cwd(), clean);
}

function quoteIdentifier(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

function quoteLiteral(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

function openDatabase(databasePath: string): Db {
  const db = new BetterSqlite3(databasePath, { fileMustExist: true });
  db.pragma("busy_timeout = 5000");
  return db;
}

/** Create a consistent SQLite snapshot at an external temporary path and return its bytes. */
export async function createDatabaseBackup(): Promise<Buffer> {
  const databasePath = resolveDatabaseFilePath();
  const directory = await mkdtemp(path.join(tmpdir(), "trackerpos-backup-"));

  try {
    const target = path.join(directory, "backup.db");
    const db = openDatabase(databasePath);
    try {
      db.exec(`VACUUM INTO ${quoteLiteral(target)}`);
    } finally {
      db.close();
    }
    return await readFile(target);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

export interface RestoreResult {
  safetyBackup: string;
}

function tableColumns(db: Db, schema: "main" | "backup", table: string): string[] {
  return db
    .prepare<{ name: string }>(`PRAGMA ${schema}.table_info(${quoteLiteral(table)})`)
    .all()
    .map((row) => row.name);
}

function assertCompatibleSchema(db: Db): void {
  const tables = db
    .prepare<{ name: string }>("SELECT name FROM backup.sqlite_master WHERE type = 'table'")
    .all()
    .map((row) => row.name);

  for (const table of RESTORE_ORDER) {
    if (!tables.includes(table)) {
      throw new Error(`El backup no contiene la tabla "${table}"`);
    }
    const live = tableColumns(db, "main", table);
    const backup = tableColumns(db, "backup", table);
    if (live.length !== backup.length || live.some((name, index) => name !== backup[index])) {
      throw new Error(`El backup no es compatible con la tabla "${table}"`);
    }
  }
}

/**
 * Replace the application data with the data contained in a SQLite backup.
 * Keeps the current schema, migrations and credentials (Usuario) untouched.
 */
export async function restoreDatabaseBackup(buffer: Buffer): Promise<RestoreResult> {
  if (buffer.length > MAX_RESTORE_BYTES) {
    throw new Error("El archivo supera el máximo de 100 MB");
  }
  if (buffer.subarray(0, 16).toString("latin1") !== SQLITE_HEADER) {
    throw new Error("El archivo no es una base SQLite válida");
  }

  const databasePath = resolveDatabaseFilePath();
  const directory = await mkdtemp(path.join(tmpdir(), "trackerpos-restore-"));
  const uploadedPath = path.join(directory, "upload.db");
  await writeFile(uploadedPath, buffer);

  const safetyBackup = `${path.basename(databasePath)}.pre-restore-${Date.now()}.db`;
  const safetyPath = path.join(path.dirname(databasePath), safetyBackup);
  const db = openDatabase(databasePath);

  try {
    db.exec(`VACUUM INTO ${quoteLiteral(safetyPath)}`);

    db.exec(`ATTACH DATABASE ${quoteLiteral(uploadedPath)} AS backup`);
    try {
      assertCompatibleSchema(db);

      db.exec("PRAGMA foreign_keys = OFF");
      db.exec("BEGIN IMMEDIATE");
      try {
        for (const table of DELETE_ORDER) {
          db.exec(`DELETE FROM ${quoteIdentifier(table)}`);
        }
        for (const table of RESTORE_ORDER) {
          const columns = tableColumns(db, "main", table);
          const columnList = columns.map(quoteIdentifier).join(", ");
          db.exec(
            `INSERT INTO ${quoteIdentifier(table)} (${columnList}) SELECT ${columnList} FROM backup.${quoteIdentifier(table)}`,
          );
        }
        db.exec("COMMIT");
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      } finally {
        db.exec("PRAGMA foreign_keys = ON");
      }
    } finally {
      db.exec("DETACH DATABASE backup");
    }

    return { safetyBackup };
  } finally {
    db.close();
    await rm(directory, { recursive: true, force: true });
  }
}
