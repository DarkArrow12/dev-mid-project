import { DISPLAY_NAME_MAX_LENGTH, parseDisplayName } from './display-name';

describe('parseDisplayName', () => {
  it.each([
    ['Dana', 'Dana'],
    ['  Dana   Levi ', 'Dana Levi'],
    ['אברהם', 'אברהם'],
    ["Zoë O'Neil", "Zoë O'Neil"],
    ['🎿', '🎿'],
  ])('accepts %j', (typed, saved) => {
    expect(parseDisplayName(typed)).toEqual({ ok: true, name: saved });
  });

  it('refuses a name with nothing in it', () => {
    expect(parseDisplayName(' \n\t ')).toEqual({ ok: false, reason: 'empty' });
  });

  it.each(['\u00A0', '\u3000\u2003', '\u200D', '\u2800', '\u3164', '\u00AD'])(
    'refuses a name that only looks blank: %j',
    (typed) => {
      expect(parseDisplayName(typed).ok).toBe(false);
    },
  );

  it('counts an emoji as one character, like the database does', () => {
    expect(parseDisplayName('🎿'.repeat(DISPLAY_NAME_MAX_LENGTH)).ok).toBe(true);
    expect(parseDisplayName('🎿'.repeat(DISPLAY_NAME_MAX_LENGTH + 1))).toEqual({
      ok: false,
      reason: 'too-long',
    });
  });

  it.each([
    'Da\u0000na',
    'Dana\u202Eanad',
    '\u2066Dana',
    '\u200B',
    'Da\u200Bna',
    '\u034F',
    'Da\u2028na',
  ])('refuses invisible characters that could disguise a name: %j', (typed) => {
    expect(parseDisplayName(typed)).toEqual({ ok: false, reason: 'invalid-characters' });
  });
});
