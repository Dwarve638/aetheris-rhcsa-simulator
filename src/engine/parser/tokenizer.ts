// Short flags that consume the following token as their value, keyed by command name.
// Flags not listed here are treated as boolean.
const VALUE_FLAGS: Record<string, ReadonlySet<string>> = {
  useradd:     new Set(['G', 'g', 'u', 'd', 's', 'c']),
  usermod:     new Set(['G', 'g', 'u', 'd', 's', 'c', 'l']),
  groupadd:    new Set(['g']),
  chage:       new Set(['M', 'm', 'W', 'E', 'I', 'd']),
  lvcreate:    new Set(['L', 'l', 'n', 'V']),
  lvextend:    new Set(['L', 'l']),
  mkfs:        new Set(['t']),
  'mkfs.xfs':  new Set(['t']),
  'mkfs.ext4': new Set(['t']),
  semanage:    new Set(['t', 'T']),
  mount:       new Set(['t', 'o']),
  chcon:       new Set(['t']),
  fdisk:       new Set(['l']),
};

/**
 * Split raw input into tokens, respecting single/double quotes and backslash escapes.
 * Quotes are stripped from the resulting tokens.
 */
function tokenize(input: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];

    if (ch === '\\' && !inSingle) {
      i++;
      if (i < input.length) current += input[i];
      continue;
    }

    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      continue;
    }

    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      continue;
    }

    if ((ch === ' ' || ch === '\t') && !inSingle && !inDouble) {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
      continue;
    }

    current += ch;
  }

  if (current.length > 0) tokens.push(current);
  return tokens;
}

export function parseCommand(input: string): {
  command: string;
  args: string[];
  flags: Record<string, boolean | string>;
} {
  const tokens = tokenize(input.trim());
  if (tokens.length === 0) return { command: '', args: [], flags: {} };

  const command = tokens[0];
  const args: string[] = [];
  const flags: Record<string, boolean | string> = {};
  const valueFlags = VALUE_FLAGS[command] ?? new Set<string>();

  for (let i = 1; i < tokens.length; i++) {
    const token = tokens[i];

    // '--' signals end of flags; everything after is positional args
    if (token === '--') {
      for (let j = i + 1; j < tokens.length; j++) args.push(tokens[j]);
      break;
    }

    if (token.startsWith('--')) {
      const eqIdx = token.indexOf('=');
      if (eqIdx > -1) {
        flags[token.substring(2, eqIdx)] = token.substring(eqIdx + 1);
      } else {
        flags[token.substring(2)] = true;
      }
      continue;
    }

    // Short flags: -x, -abc (grouped), or numeric args like -1 are treated as args
    if (token.startsWith('-') && token.length > 1 && !/^-\d/.test(token)) {
      const flagStr = token.substring(1);
      const lastChar = flagStr[flagStr.length - 1];

      if (flagStr.length === 1) {
        // Single short flag
        if (valueFlags.has(flagStr)) {
          // Consume next token as value if it doesn't look like a flag
          const next = tokens[i + 1];
          if (next !== undefined && !next.startsWith('-')) {
            flags[flagStr] = next;
            i++;
          } else {
            flags[flagStr] = true;
          }
        } else {
          flags[flagStr] = true;
        }
      } else if (valueFlags.has(lastChar)) {
        // Grouped flags where the last char takes a value: e.g. -aG developers
        for (let j = 0; j < flagStr.length - 1; j++) {
          flags[flagStr[j]] = true;
        }
        const next = tokens[i + 1];
        if (next !== undefined && !next.startsWith('-')) {
          flags[lastChar] = next;
          i++;
        } else {
          flags[lastChar] = true;
        }
      } else {
        // All chars are boolean flags
        for (const char of flagStr) {
          flags[char] = true;
        }
      }
      continue;
    }

    args.push(token);
  }

  return { command, args, flags };
}
