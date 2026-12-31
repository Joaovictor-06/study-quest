import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

// Recebe todos os pedidos de login (/api/auth/sign-in, /api/auth/sign-up...)
// e os entrega ao Better Auth.
export const { POST, GET } = toNextJsHandler(auth);
