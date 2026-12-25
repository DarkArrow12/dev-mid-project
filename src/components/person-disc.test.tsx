import { firstCharacter } from './person-disc';

describe('the letter on a person disc', () => {
  it.each([
    ['dana', 'D'],
    ['  noa', 'N'],
    ['דנה', 'ד'],
    ['Q', 'Q'],
    ['👩‍🚀 Mia', '👩‍🚀'],
    ['🇫🇷 Luc', '🇫🇷'],
    ['e\u0301lodie', 'E\u0301'],
    ['', ''],
  ])('%s gives %s', (name, letter) => {
    expect(firstCharacter(name)).toBe(letter);
  });
});
