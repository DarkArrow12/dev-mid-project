# Public endpoints

Supabase turns whatever we open in the `public` database schema into an HTTP endpoint. Anyone can call it directly, without our app and as often as they like. So each one has a purpose, a list of who may call it, and a test.

**The rule:** everything starts closed (`supabase/migrations/*_locked_down_defaults.sql`). A migration opens only what one screen needs, and adds a line here.

| Endpoint | Purpose | Who may call it | What it gives away |
|---|---|---|---|
| `server_time()` | Lets a phone correct its own clock, so "last seen" and demo mode agree on every phone | Anyone, also before login | The time |

Login itself (`/auth/v1/...`) is Supabase's own service, not ours.
