import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import prisma from "@/lib/prisma";

const FUSO_PADRAO = "America/Sao_Paulo";

// Aceita só nomes de fuso que o JavaScript reconhece (ex.: America/Sao_Paulo)
function fusoValido(fuso: unknown): fuso is string {
  if (typeof fuso !== "string") return false;
  try {
    new Intl.DateTimeFormat("pt-BR", { timeZone: fuso });
    return true;
  } catch {
    return false;
  }
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: { enabled: true },
  user: {
    additionalFields: {
      fusoHorario: {
        type: "string",
        required: false,
        defaultValue: FUSO_PADRAO,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          // O navegador sugere o fuso, mas quem decide é o servidor.
          const enviado = (user as { fusoHorario?: unknown }).fusoHorario;
          return {
            data: {
              ...user,
              fusoHorario: fusoValido(enviado) ? enviado : FUSO_PADRAO,
            },
          };
        },
      },
    },
  },
});
