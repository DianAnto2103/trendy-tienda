import { NextResponse } from "next/server";
import { verifyAdminAction } from "@/features/auth/guards";

/**
 * Endpoint protegido de verificación de sesión administrativa.
 * Valida sesión y rol "admin" exclusivamente en el servidor.
 */
export async function GET() {
  const verification = await verifyAdminAction();

  if (!verification.ok) {
    const status = verification.error.includes("iniciar sesión") ? 401 : 403;
    return NextResponse.json({ error: verification.error }, { status });
  }

  return NextResponse.json({
    ok: true,
    role: verification.context.role,
    email: verification.context.email,
  });
}
