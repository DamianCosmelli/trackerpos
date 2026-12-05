import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { generatePassword, hashPassword } from "../src/lib/password";

interface CliOptions {
  username: string;
  password: string;
}

function parseArgs(argv: string[]): CliOptions {
  let username: string | undefined;
  let password: string | undefined;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--password") {
      password = argv[i + 1];
      i += 1;
    } else if (arg.startsWith("--password=")) {
      password = arg.slice("--password=".length);
    } else if (!arg.startsWith("--")) {
      username = arg;
    }
  }

  const resolvedUsername = (username ?? process.env.ADMIN_USERNAME ?? "admin").trim();
  if (!resolvedUsername) {
    throw new Error("El nombre de usuario no puede estar vacío");
  }
  if (resolvedUsername.length > 64) {
    throw new Error("El nombre de usuario no puede superar los 64 caracteres");
  }

  const resolvedPassword = password ?? generatePassword();
  if (resolvedPassword.length < 8) {
    throw new Error("La contraseña debe tener al menos 8 caracteres");
  }

  return { username: resolvedUsername, password: resolvedPassword };
}

async function main() {
  const { username, password } = parseArgs(process.argv.slice(2));

  const user = await prisma.usuario.upsert({
    where: { username },
    update: {
      passwordHash: hashPassword(password),
      sessionVersion: { increment: 1 },
    },
    create: {
      username,
      passwordHash: hashPassword(password),
    },
  });

  console.log("");
  console.log(`  Usuario:    ${user.username}`);
  console.log(`  Contraseña: ${password}`);
  console.log("");
  console.log("  Guardá esta contraseña ahora. No se puede recuperar.");
  console.log("  Podés cambiarla luego desde /cuenta.");
  console.log("");
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
