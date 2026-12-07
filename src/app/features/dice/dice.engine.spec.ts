import { parseDiceExpression, rollAdvantage, rollDice } from './dice.engine';

describe('dice engine', () => {
  it('parses a simple expression with a modifier', () => {
    const parsed = parseDiceExpression('1d20+3');
    expect(parsed?.terms).toEqual([{ count: 1, sides: 20, sign: 1 }]);
    expect(parsed?.modifier).toBe(3);
    expect(parsed?.diceCount).toBe(1);
  });

  it('defaults the dice count to one', () => {
    const parsed = parseDiceExpression('d20');
    expect(parsed?.terms[0]).toEqual({ count: 1, sides: 20, sign: 1 });
  });

  it('parses negative modifiers and multiple groups', () => {
    const parsed = parseDiceExpression('2d6 - 1 + 1d4');
    expect(parsed?.terms).toEqual([
      { count: 2, sides: 6, sign: 1 },
      { count: 1, sides: 4, sign: 1 },
    ]);
    expect(parsed?.modifier).toBe(-1);
    expect(parsed?.diceCount).toBe(3);
  });

  it.each(['', 'abc', '1d', 'd', '0d6', '1d1', '1d20++3', '1d20d6', '100d6+1d6', '1d2000'])(
    'rejects invalid input %p',
    (input) => {
      expect(parseDiceExpression(input)).toBeNull();
    },
  );

  it('rolls deterministically with an injected RNG', () => {
    const parsed = parseDiceExpression('1d20+3');
    if (!parsed) {
      throw new Error('expected a parsed expression');
    }

    const values = [0.95];
    const result = rollDice(parsed, () => values.shift() ?? 0);
    expect(result.total).toBe(23);
    expect(result.detail).toBe('1d20: 20 + 3');
  });

  it('rolls advantage and keeps the higher die', () => {
    const values = [0.05, 0.95];
    const result = rollAdvantage(() => values.shift() ?? 0);
    expect(result.total).toBe(20);
    expect(result.detail).toBe('d20: 2, 20');
  });
});
