import { parseCommand } from './tokenizer';

interface TestCase {
  input: string;
  expected: {
    command: string;
    args: string[];
    flags: Record<string, boolean | string>;
  };
}

const cases: TestCase[] = [
  // Quoted connection name (the classic nmcli breakage)
  {
    input: 'nmcli con mod "Wired connection 1" ipv4.addresses 192.168.1.50/24',
    expected: {
      command: 'nmcli',
      args: ['con', 'mod', 'Wired connection 1', 'ipv4.addresses', '192.168.1.50/24'],
      flags: {},
    },
  },
  // semanage with quoted regex argument
  {
    input: 'semanage fcontext -a -t httpd_sys_content_t "/custom/html(/.*)?"',
    expected: {
      command: 'semanage',
      args: ['fcontext', '/custom/html(/.*)?'],
      flags: { a: true, t: 'httpd_sys_content_t' },
    },
  },
  // chage value-taking -M flag
  {
    input: 'chage -M 90 alice',
    expected: {
      command: 'chage',
      args: ['alice'],
      flags: { M: '90' },
    },
  },
  // lvcreate with -L and -n value flags
  {
    input: 'lvcreate -L 5G -n data_lv data_vg',
    expected: {
      command: 'lvcreate',
      args: ['data_vg'],
      flags: { L: '5G', n: 'data_lv' },
    },
  },
  // mkfs with -t value flag
  {
    input: 'mkfs -t xfs /dev/vdb1',
    expected: {
      command: 'mkfs',
      args: ['/dev/vdb1'],
      flags: { t: 'xfs' },
    },
  },
  // usermod grouped flag -aG where G is value-taking
  {
    input: 'usermod -aG developers alice',
    expected: {
      command: 'usermod',
      args: ['alice'],
      flags: { a: true, G: 'developers' },
    },
  },
  // useradd with -G (supplementary groups)
  {
    input: 'useradd -G wheel,docker alice',
    expected: {
      command: 'useradd',
      args: ['alice'],
      flags: { G: 'wheel,docker' },
    },
  },
  // chmod boolean flag -R
  {
    input: 'chmod -R 755 /var/www',
    expected: {
      command: 'chmod',
      args: ['755', '/var/www'],
      flags: { R: true },
    },
  },
  // Single-quoted argument preserves spaces
  {
    input: "nmcli con up 'Wired connection 1'",
    expected: {
      command: 'nmcli',
      args: ['con', 'up', 'Wired connection 1'],
      flags: {},
    },
  },
  // Long flag with = syntax
  {
    input: 'hostnamectl set-hostname --static=node1.example.com',
    expected: {
      command: 'hostnamectl',
      args: ['set-hostname'],
      flags: { static: 'node1.example.com' },
    },
  },
  // echo redirection tokens treated as args (no special shell parsing)
  {
    input: 'echo "hello world" > /tmp/test.txt',
    expected: {
      command: 'echo',
      args: ['hello world', '>', '/tmp/test.txt'],
      flags: {},
    },
  },
  // Backslash escape inside double quotes
  {
    input: 'echo "line1\\nline2"',
    expected: {
      command: 'echo',
      args: ['line1\nline2'],
      flags: {},
    },
  },
  // -- end-of-flags sentinel
  {
    input: 'rm -- -weirdfile',
    expected: {
      command: 'rm',
      args: ['-weirdfile'],
      flags: {},
    },
  },
  // Negative-number-looking arg should not be treated as flag
  {
    input: 'tail -5 /var/log/messages',
    expected: {
      command: 'tail',
      args: ['-5', '/var/log/messages'],
      flags: {},
    },
  },
];

function deepEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function runTokenizerTests(): { passed: number; failed: number; failures: string[] } {
  let passed = 0;
  let failed = 0;
  const failures: string[] = [];

  for (const tc of cases) {
    const result = parseCommand(tc.input);
    const ok =
      result.command === tc.expected.command &&
      deepEqual(result.args, tc.expected.args) &&
      deepEqual(result.flags, tc.expected.flags);

    if (ok) {
      passed++;
    } else {
      failed++;
      failures.push(
        `FAIL: "${tc.input}"\n  got:      ${JSON.stringify({ command: result.command, args: result.args, flags: result.flags })}\n  expected: ${JSON.stringify(tc.expected)}`
      );
    }
  }

  return { passed, failed, failures };
}
