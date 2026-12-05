import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/auth";
import { createDatabaseBackup } from "@/lib/database-backup";

export async function GET() {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;

  const buffer = await createDatabaseBackup();
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.sqlite3",
      "Content-Disposition": `attachment; filename="trackerpos-backup-${timestamp}.db"`,
      "Cache-Control": "no-store",
    },
  });
}
