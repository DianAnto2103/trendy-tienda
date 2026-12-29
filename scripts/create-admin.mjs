/**
 * Script seguro (solo servidor / local) para crear o promover al primer administrador.
 *
 * Uso:
 *   1. Crear nuevo admin:
 *      node scripts/create-admin.mjs --email admin@tuempresa.com --password "TuPasswordSegura123!" --name "Admin Trendy"
 *
 *   2. Promover a admin un usuario ya registrado:
 *      node scripts/create-admin.mjs --promote --email admin@tuempresa.com
 *
 * Requiere en .env.local:
 *   - NEXT_PUBLIC_SUPABASE_URL
 *   - SUPABASE_SERVICE_ROLE_KEY
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    return;
  }
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function parseArgs(argv) {
  const args = { promote: false };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--promote") {
      args.promote = true;
    } else if (token === "--email" && argv[i + 1]) {
      args.email = argv[++i].trim().toLowerCase();
    } else if (token === "--password" && argv[i + 1]) {
      args.password = argv[++i];
    } else if (token === "--name" && argv[i + 1]) {
      args.name = argv[++i].trim();
    }
  }
  return args;
}

async function main() {
  loadEnvLocal();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error(
      "Error: Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local"
    );
    process.exit(1);
  }

  const args = parseArgs(process.argv.slice(2));

  if (!args.email) {
    console.error(
      'Uso:\n  node scripts/create-admin.mjs --email admin@tuempresa.com --password "TuPasswordSegura!" --name "Admin Trendy"\n  node scripts/create-admin.mjs --promote --email admin@tuempresa.com'
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  if (args.promote) {
    const { data: profile, error: findError } = await supabase
      .from("profiles")
      .select("id, email, role")
      .eq("email", args.email)
      .maybeSingle();

    if (findError) {
      console.error("Error buscando perfil:", findError.message);
      process.exit(1);
    }

    if (!profile) {
      console.error(
        `No se encontró un perfil con el correo ${args.email}. Asegúrate de que el usuario ya exista y de haber ejecutado la migración SQL.`
      );
      process.exit(1);
    }

    const { error: updateError } = await supabase
      .from("profiles")
      .update({ role: "admin" })
      .eq("id", profile.id);

    if (updateError) {
      console.error("Error actualizando rol a admin:", updateError.message);
      process.exit(1);
    }

    console.log(`Listo: ${args.email} ahora tiene rol "admin".`);
    return;
  }

  if (!args.password || args.password.length < 8) {
    console.error(
      "Error: Debes proporcionar --password con al menos 8 caracteres (o usar --promote para un usuario existente)."
    );
    process.exit(1);
  }

  const { data: created, error: createError } =
    await supabase.auth.admin.createUser({
      email: args.email,
      password: args.password,
      email_confirm: true,
      user_metadata: {
        full_name: args.name ?? "Administrador Trendy",
      },
    });

  if (createError || !created.user) {
    console.error(
      "Error creando usuario en Auth:",
      createError?.message ?? "Respuesta vacía"
    );
    process.exit(1);
  }

  const { error: roleError } = await supabase
    .from("profiles")
    .upsert(
      {
        id: created.user.id,
        email: args.email,
        full_name: args.name ?? "Administrador Trendy",
        role: "admin",
      },
      { onConflict: "id" }
    );

  if (roleError) {
    console.error("Error asignando rol admin en profiles:", roleError.message);
    process.exit(1);
  }

  console.log(
    `Administrador creado correctamente:\n  ID: ${created.user.id}\n  Email: ${args.email}\n  Rol: admin`
  );
}

main().catch((err) => {
  console.error("Error inesperado:", err);
  process.exit(1);
});
