// Edge Function "library-clean" (deployed 2026-12-30). Empties what is due: pictures 30 days in the Trash, private files of accounts that no longer exist.
// The list comes only from the database function library_due(); the caller sends nothing and cannot choose anything, so it does not matter who calls.
// Runs every night (pg_cron job "library-clean", 08:17 UTC) and right after a ban or an account deletion.
import { createClient } from "jsr:@supabase/supabase-js@2";
Deno.serve(async (req: Request) => {
  const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  let removed = 0;
  try {
    for (let round = 0; round < 20; round++) {
      const { data, error } = await sb.rpc("library_due"); if (error) throw error;
      if (!data || !data.length) break;
      let now = 0;
      for (const bucket of ["cloud", "cloud_trash", "community"]) {
        const names = data.filter((d: any) => d.bucket === bucket).map((d: any) => d.name);
        for (let i = 0; i < names.length; i += 100) { const r = await sb.storage.from(bucket).remove(names.slice(i, i + 100)); if (r.error) throw r.error; now += (r.data || []).length; }
      }
      removed += now; if (!now) break;
    }
    const s = await sb.rpc("library_swept"); if (s.error) throw s.error;
    return new Response(JSON.stringify({ ok: true, removed }), { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (e) {
    console.error(e); return new Response(JSON.stringify({ ok: false, removed }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
