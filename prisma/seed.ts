import "dotenv/config";
import { prisma } from "../src/lib/prisma";

async function main() {
  for (const nombre of ["Linkedin", "Indeed", "EmpleosIT"]) {
    await prisma.plataforma.upsert({ where: { nombre }, update: {}, create: { nombre } });
  }

  for (const nombre of ["Form Web", "Postulacion Directa", "Email", "Linkedin Chat"]) {
    await prisma.formatoPostulacion.upsert({ where: { nombre }, update: {}, create: { nombre } });
  }

  await prisma.perfil.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
