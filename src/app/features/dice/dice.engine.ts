export interface DiceTerm {
  count: number;
  sides: number;
  sign: 1 | -1;
  keep?: { mode: 'high' | 'low'; count: number };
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
 * Parses expressions such as `1d20+3`, `d20`, `2d6-1`, `2d6+1d4+2`,
 * `2d20kh1` (keep highest), `2d20kl1` (keep lowest) or `1d20 adv`.
 * Returns null for invalid input so callers can show a friendly error.
 */
export function parseDiceExpression(input: string): ParsedDice | null {
  let compact = input.replace(/\s+/g, '').toLowerCase();
  const modeMatch = /(advantage|adv|disadvantage|dis)$/.exec(compact);
  let mode: 'high' | 'low' | null = null;

  if (modeMatch) {
    mode = modeMatch[1].startsWith('dis') ? 'low' : 'high';
    compact = compact.slice(0, -modeMatch[1].length);
  }

  if (!compact || !/^[0-9d+-khl]+$/.test(compact)) {
    return null;
  }

  const terms: DiceTerm[] = [];
  let modifier = 0;
  let diceCount = 0;
  let index = 0;
  const token = /([+-]?)(?:(\d*)d(\d+)(?:(kh|kl)(\d+))?|(\d+))/g;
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

      const keepMode = match[4];
      const keepCount = match[5] ? Number(match[5]) : 0;
      if (keepMode && (!Number.isInteger(keepCount) || keepCount < 1 || keepCount > count)) {
        return null;
      }

      diceCount += count;
      if (diceCount > MAX_DICE) {
        return null;
      }

      terms.push({
        count,
        sides,
        sign,
        ...(keepMode ? { keep: { mode: keepMode === 'kh' ? 'high' : 'low', count: keepCount } } : {}),
      });
      continue;
    }

    const value = Number(match[6]);
    if (!Number.isInteger(value)) {
      return null;
    }
    modifier += sign * value;
  }

  if (index !== compact.length || terms.length === 0) {
    return null;
  }

  if (mode) {
    // Advantage/disadvantage applies to a single d20, e.g. `1d20+3 adv`.
    if (terms.length !== 1 || terms[0].count !== 1 || terms[0].sides !== 20 || terms[0].keep) {
      return null;
    }

    terms[0] = {
      count: 2,
      sides: 20,
      sign: terms[0].sign,
      keep: { mode, count: 1 },
    };
    diceCount += 1;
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
    let used = values;
    let detail = values.join(', ');

    if (term.keep) {
      const sorted = [...values].sort((left, right) => left - right);
      used = term.keep.mode === 'high' ? sorted.slice(-term.keep.count) : sorted.slice(0, term.keep.count);
      detail = `${values.join(', ')} → ${used.join(', ')}`;
    }

    const sum = used.reduce((left, right) => left + right, 0);
    total += term.sign * sum;

    const prefix = index === 0 ? (term.sign < 0 ? '−' : '') : term.sign < 0 ? '− ' : '+ ';
    const keepLabel = term.keep ? `k${term.keep.mode === 'high' ? 'h' : 'l'}${term.keep.count}` : '';
    parts.push(`${prefix}${term.count}d${term.sides}${keepLabel}: ${detail}`);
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
