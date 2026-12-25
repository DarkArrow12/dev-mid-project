import { problemText } from './problems';

describe('problem texts', () => {
  it('gives every backend error its own text', () => {
    const texts = Object.values(problemText);
    expect(new Set(texts).size).toBe(texts.length);
  });

  it('never tells a stranger which half of a login was wrong', () => {
    expect(problemText['wrong-login']).toMatch(/email and password/);
  });
});
