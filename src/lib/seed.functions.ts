import { createServerFn } from "@tanstack/react-start";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

type Role =
  | "admin"
  | "soc_manager"
  | "senior_manager"
  | "t3_responder"
  | "t2_analyst"
  | "t1_analyst"
  | "threat_hunter";

const DEMO_USERS: Array<{ email: string; password: string; role: Role; display_name: string }> = [
  {
    email: "admin@sentinel.demo",
    password: "Sentinel#Admin2026!",
    role: "admin",
    display_name: "Avery Admin",
  },
  {
    email: "manager@sentinel.demo",
    password: "Sentinel#Manager2026!",
    role: "soc_manager",
    display_name: "Morgan Manager",
  },
  {
    email: "t3@sentinel.demo",
    password: "Sentinel#T3resp2026!",
    role: "t3_responder",
    display_name: "Riley Responder",
  },
  {
    email: "t2@sentinel.demo",
    password: "Sentinel#T2anal2026!",
    role: "t2_analyst",
    display_name: "Taylor Tier-2",
  },
  {
    email: "t1@sentinel.demo",
    password: "Sentinel#T1anal2026!",
    role: "t1_analyst",
    display_name: "Jordan Tier-1",
  },
  {
    email: "hunter@sentinel.demo",
    password: "Sentinel#Hunter2026!",
    role: "threat_hunter",
    display_name: "Harper Hunter",
  },
];

export const seedDemoUsers = createServerFn({ method: "POST" }).handler(async () => {
  const results: Array<{ email: string; role: Role; status: string }> = [];
  for (const u of DEMO_USERS) {
    // Try to find existing user
    const { data: list } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 200 });
    let user = list?.users.find((x) => x.email?.toLowerCase() === u.email);
    if (!user) {
      const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
        email: u.email,
        password: u.password,
        email_confirm: true,
        user_metadata: { display_name: u.display_name },
      });
      if (error || !created.user) {
        results.push({
          email: u.email,
          role: u.role,
          status: `error: ${error?.message ?? "unknown"}`,
        });
        continue;
      }
      user = created.user;
    }
    // Ensure role is set (handle_new_user only assigns t1_analyst by default)
    await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: user.id, role: u.role }, { onConflict: "user_id,role" });
    await supabaseAdmin.from("profiles").upsert({ id: user.id, display_name: u.display_name });
    results.push({ email: u.email, role: u.role, status: "ok" });
  }
  return { results };
});
