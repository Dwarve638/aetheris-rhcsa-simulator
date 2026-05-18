import { CommandHandler } from './types';
import { resolvePath } from '../fs/pathUtils';

export const cat: CommandHandler = ({ args, cwd, fs, writeln }) => {
  if (args.length === 0) {
    writeln("cat: missing operand");
    return;
  }

  for (const arg of args) {
    const path = resolvePath(cwd, arg);
    const node = fs.nodes[path];
    if (!node) {
      writeln(`cat: ${arg}: No such file or directory`);
      continue;
    }
    if (node.type === 'directory') {
      writeln(`cat: ${arg}: Is a directory`);
      continue;
    }
    writeln(node.content || "");
  }
};
