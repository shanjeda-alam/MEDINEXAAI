<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules (Medinexa AI)

- **Origin.** Migrated from a Next.js + FastAPI + SQLite repo. The Python `backend/` and `ml/` folders are not part of this project: their logic lives in Lovable Cloud tables, policies, triggers and TanStack server code. Why: Python cannot run on this stack.
- **Safety screen first.** `src/lib/triage.ts` (rule-based red flags, English + Bangla) runs in the browser and on the server before any model call; an emergency match returns a fixed reply and never calls the model. Why: emergency guidance must not wait on or depend on AI.
- **AI calls.** Only through `@lovable.dev/ai-gateway` in server code (`src/routes/api/chat.ts` streams plain text; `src/lib/injury.server.ts` returns strict JSON). Each handler verifies the caller's session itself.
- **Business rules live in the database.** Double-booking, consultation-hours checks, who may change an appointment status, doctor verification and role grants are enforced by constraints and triggers, not only in the UI. Why: the browser client writes directly under RLS.
- **Roles.** `user_roles` + `has_role()`; `doctor` is granted by the verification trigger, `admin` by an admin or a `role_grants` pre-approval. Never store roles on `profiles`.
- **Data access.** Public directory reads go through server functions in `src/lib/directory.functions.ts` (SSR-safe). Signed-in pages under `src/routes/_authenticated/` query with the browser client and React Query.
- **Time.** Appointments are stored in UTC and shown in Asia/Dhaka; slot maths is in `src/lib/slots.ts`.
- **3D.** Three.js loads only via `React.lazy` in `src/components/three/Hero3D.tsx`, with a static fallback for reduced motion or no WebGL. Do not import three from an SSR-reachable module.
- **Tests.** Rule tests are in `src/test/rules.test.ts`; run `bunx vitest run`.
- **Staff email domain.** The doctor work-email domain is defined once for the browser in `src/lib/accounts.ts` and once for the database in `is_staff_email()`; change both together. Why: the doctor-application rule is enforced by a trigger, the UI only mirrors it.
