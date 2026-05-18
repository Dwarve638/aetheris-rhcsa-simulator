import { CommandHandler } from './types';
import { resolvePath } from '../fs/pathUtils';
import { canWriteInDir } from '../fs/permissions';
import { useSystemStore } from '../system/useSystemStore';

export const rmdir: CommandHandler = ({ args, cwd, fs, writeln }) => {
  if (args.length === 0) {
    writeln("rmdir: missing operand");
    return;
  }

  const sys = useSystemStore.getState();

  for (const arg of args) {
    const targetPath = resolvePath(cwd, arg);
    const node = fs.nodes[targetPath];
    if (!node) {
      writeln(`rmdir: failed to remove '${arg}': No such file or directory`);
      continue;
    }
    if (node.type !== 'directory') {
      writeln(`rmdir: failed to remove '${arg}': Not a directory`);
      continue;
    }
    
    const parentPath = resolvePath(targetPath, '..');
    if (!canWriteInDir(fs, sys, parentPath)) {
      writeln(`rmdir: failed to remove '${arg}': Permission denied`);
      continue;
    }

    const prefix = targetPath === '/' ? '/' : `${targetPath}/`;
    const keys = Object.keys(fs.nodes);
    const hasChildren = keys.some(k => k !== targetPath && k.startsWith(prefix));
    
    if (hasChildren) {
      writeln(`rmdir: failed to remove '${arg}': Directory not empty`);
      continue;
    }

    fs.removeNode(targetPath);
  }
};
