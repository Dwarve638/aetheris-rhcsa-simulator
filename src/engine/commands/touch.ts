import { CommandHandler } from './types';
import { resolvePath } from '../fs/pathUtils';
import { canWriteInDir } from '../fs/permissions';
import { useSystemStore } from '../system/useSystemStore';

export const touch: CommandHandler = ({ args, cwd, fs, writeln, user, group }) => {
  if (args.length === 0) {
    writeln("touch: missing file operand");
    return;
  }
  const sys = useSystemStore.getState();

  for (const arg of args) {
    const targetPath = resolvePath(cwd, arg);
    const parentPath = resolvePath(targetPath, '..');

    if (!fs.nodes[targetPath]) {
      if (!fs.nodes[parentPath]) {
        writeln(`touch: cannot touch '${arg}': No such file or directory`);
        continue;
      }
      
      if (!canWriteInDir(fs, sys, parentPath)) {
        writeln(`touch: cannot touch '${arg}': Permission denied`);
        continue;
      }
      
      const name = targetPath.split('/').pop() || '';
      fs.addNode(targetPath, {
        name,
        type: 'file',
        owner: user,
        group: group,
        permissions: '-rw-r--r--'
      });
    }
  }
};
