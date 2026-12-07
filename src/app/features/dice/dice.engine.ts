export interface DiceTerm {
  count: number;
  sides: number;
  sign: 1 | -1;
}

export interface ParsedDice {
  terms: DiceTerm[];
  modifier: number;
  expression: string;
  diceCount: number;
}

export interface DiceRollResult {
  total: number;
  detail: string;
}

const MAX_DICE = 100;
const MAX_SIDES = 1000;

/**
 * Parses expressions such as `1d20+3`, `d20`, `2d6-1` or `2d6+1d4+2`.
 * Returns null for invalid input so callers can show a friendly error.
 */
export function parseDiceExpression(input: string): ParsedDice | null {
  const compact = input.replace(/\s+/g, '').toLowerCase();
  if (!compact || !/^[0-9d+-]+$/.test(compact)) {
    return null;
  }

  const terms: DiceTerm[] = [];
  let modifier = 0;
  let diceCount = 0;
  let index = 0;
  const token = /([+-]?)(?:(\d*)d(\d+)|(\d+))/g;
  let match: RegExpExecArray | null;

  while ((match = token.exec(compact)) !== null) {
    if (match.index !== index) {
      return null;
    }

    if (match.index !== 0 && match[1] === '') {
      return null;
    }

    index = token.lastIndex;
    const sign: 1 | -1 = match[1] === '-' ? -1 : 1;

    if (match[3] !== undefined) {
      const count = match[2] === '' ? 1 : Number(match[2]);
      const sides = Number(match[3]);

      if (!Number.isInteger(count) || count < 1 || count > MAX_DICE) {
        return null;
      }
      if (!Number.isInteger(sides) || sides < 2 || sides > MAX_SIDES) {
        return null;
      }

      diceCount += count;
      if (diceCount > MAX_DICE) {
        return null;
      }

      terms.push({ count, sides, sign });
      continue;
    }

    const value = Number(match[4]);
    if (!Number.isInteger(value)) {
      return null;
    }
    modifier += sign * value;
  }

  if (index !== compact.length || terms.length === 0) {
    return null;
  }

  return {
    terms,
    modifier,
    expression: input.trim(),
    diceCount,
  };
}

export function rollDice(parsed: ParsedDice, random: () => number = Math.random): DiceRollResult {
  let total = 0;
  const parts: string[] = [];

  parsed.terms.forEach((term, index) => {
    const values = Array.from({ length: term.count }, () => Math.floor(random() * term.sides) + 1);
    const sum = values.reduce((left, right) => left + right, 0);
    total += term.sign * sum;

    const prefix = index === 0 ? (term.sign < 0 ? '− ' : '') : term.sign < 0 ? '− ' : '+ ';
    parts.push(`${prefix}${term.count}d${term.sides}: ${values.join(', ')}`);
  });

  if (parsed.modifier !== 0) {
    total += parsed.modifier;
    parts.push(`${parsed.modifier < 0 ? '−' : '+'} ${Math.abs(parsed.modifier)}`);
  }

  return { total, detail: parts.join(' ') };
}

/** Rolls two d20 and keeps the higher result. */
export function rollAdvantage(random: () => number = Math.random): DiceRollResult {
  const first = Math.floor(random() * 20) + 1;
  const second = Math.floor(random() * 20) + 1;
  return {
    total: Math.max(first, second),
    detail: `d20: ${first}, ${second}`,
  };
}
