import path from "node:path";
import dotenv from "dotenv";
import { promoteAdminByEmail } from "../src/services/admin-provisioning.service";
import prisma from "../src/lib/prisma";

// O projeto mantém um único .env na raiz do monorepo.
dotenv.config({ path: path.resolve(process.cwd(), "..", ".env") });

async function main() {
  const rawEmail = process.env.ADMIN_EMAIL;

  if (!rawEmail || !rawEmail.trim()) {
    throw new Error(
      "Defina a variável ADMIN_EMAIL com o e-mail da conta que será promovida a administradora.",
    );
  }

  const result = await promoteAdminByEmail(rawEmail);

  if (!result.changed) {
    console.log(`A conta ${result.email} já é administradora e está ativa. Nenhuma alteração necessária.`);
    return;
  }

  console.log("Conta promovida a administradora com sucesso:");
  console.log(`- id: ${result.id}`);
  console.log(`- nome: ${result.name}`);
  console.log(`- e-mail: ${result.email}`);
  console.log(`- role: ${result.role}`);
  console.log(`- status: ${result.status}`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
