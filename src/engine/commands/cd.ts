import { CommandHandler } from './types';
import { resolvePath } from '../fs/pathUtils';

export const cd: CommandHandler = ({ args, cwd, fs, writeln }) => {
  const target = args[0] || '/home/' + fs.user;
  const newPath = resolvePath(cwd, target);
  
  const node = fs.nodes[newPath];
  if (!node) {
    writeln(`bash: cd: ${target}: No such file or directory`);
    return;
  }
  if (node.type !== 'directory') {
    writeln(`bash: cd: ${target}: Not a directory`);
    return;
  }
  
  fs.setCwd(newPath);
};
