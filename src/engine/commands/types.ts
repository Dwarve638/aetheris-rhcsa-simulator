export interface CommandContext {
  args: string[];
  flags: Record<string, boolean | string>;
  cwd: string;
  user: string;
  group: string;
  fs: ReturnType<typeof import('../fs/useFsStore').useFsStore.getState>;
  write: (text: string) => void;
  writeln: (text: string) => void;
  clearTerminal: () => void;
}

export type CommandHandler = (ctx: CommandContext) => void;
