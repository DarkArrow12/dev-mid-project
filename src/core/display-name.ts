/** The same rules are enforced by the database (profiles_display_name_valid). Keep them in step. */
export const DISPLAY_NAME_MAX_LENGTH = 40;

export type DisplayNameProblem = 'empty' | 'too-long' | 'invalid-characters';

export type ParsedDisplayName =
  { ok: true; name: string } | { ok: false; reason: DisplayNameProblem };

// Characters nobody can see, and marks that reverse text direction. With them, one person's name
// could look like another's. Joiners used by emoji and some languages stay allowed.
const INVISIBLE =
  /[\u0000-\u001F\u007F-\u009F\u00AD\u034F\u115F\u1160\u200B\u200E\u200F\u2028\u2029\u202A-\u202E\u2060\u2066-\u2069\u2800\u3164\uFEFF\uFFA0]/;

// Joiners and emoji marks can't be a name by themselves.
const SOMETHING_VISIBLE = /[^\s\u200C\u200D\uFE0E\uFE0F]/;

/** Cleans up spaces, then checks the name. */
export function parseDisplayName(typed: string): ParsedDisplayName {
  const name = typed.replace(/[ \t\r\n]+/g, ' ').trim();
  if (INVISIBLE.test(typed.replace(/[\t\r\n]/g, ' '))) {
    return { ok: false, reason: 'invalid-characters' };
  }
  if (!SOMETHING_VISIBLE.test(name)) return { ok: false, reason: 'empty' };
  if (Array.from(name).length > DISPLAY_NAME_MAX_LENGTH) return { ok: false, reason: 'too-long' };
  return { ok: true, name };
}
