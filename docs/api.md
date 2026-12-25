# Public endpoints

Supabase turns whatever we open in the `public` database schema into an HTTP endpoint. Anyone can call it directly, without our app and as often as they like. So each one has a purpose, a list of who may call it, and a test.

**The rule:** everything starts closed (`supabase/migrations/*_locked_down_defaults.sql`). A migration opens only what one screen needs, and adds a line here.

| Endpoint | Purpose | Who may call it | What it gives away |
|---|---|---|---|
| `server_time()` | Lets a phone correct its own clock, so "last seen" and demo mode agree on every phone | Anyone, also before login | The time |
| `profiles` read (`GET /rest/v1/profiles`) | Shows your own name | A logged-in person, their own row only | Their `id` and `display_name`. Never an email; `created_at` is closed |
| `profiles` update (`PATCH /rest/v1/profiles`) | Changes your own name | A logged-in person, their own row only, the `display_name` column only | The saved row. A name that breaks the rules is refused |

Nobody can add or delete a profile through the API. It appears and disappears with the account.

Login itself (`/auth/v1/...`) is Supabase's own service, not ours. What it gives away, knowingly:

- **Sign-up tells whether an email already has an account** ("User already registered"). Hiding that needs email confirmation, which this app doesn't have. Without it, anyone can also sign up with an address that isn't theirs.
- Log-in never says whether the email or the password was wrong.
- **Logging out can't take back a copied login at once.** A copy of the access token keeps working until it expires (up to 1 hour, `jwt_expiry` in `supabase/config.jsonc`). If the device was offline when the person logged out, Supabase never heard about it, so a copied refresh token can keep working longer. The device itself is logged out either way.
