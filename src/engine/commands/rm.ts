import { CommandHandler } from './types';
import { resolvePath, getDescendantsAndSelf } from '../fs/pathUtils';
import { canWriteInDir } from '../fs/permissions';
import { useSystemStore } from '../system/useSystemStore';

export const rm: CommandHandler = ({ args, flags, cwd, fs, writeln }) => {
  if (args.length === 0) {
    writeln("rm: missing operand");
    return;
  }
  const sys = useSystemStore.getState();

  for (const arg of args) {
    const targetPath = resolvePath(cwd, arg);
    const node = fs.nodes[targetPath];
    if (!node) {
      if (!flags['f']) writeln(`rm: cannot remove '${arg}': No such file or directory`);
      continue;
    }

    const parentPath = resolvePath(targetPath, '..');
    if (!canWriteInDir(fs, sys, parentPath)) {
      writeln(`rm: cannot remove '${arg}': Permission denied`);
      continue;
    }

    if (node.type === 'directory' && !flags['r']) {
      writeln(`rm: cannot remove '${arg}': Is a directory`);
      continue;
    }

    if (node.type === 'directory' && flags['r']) {
      for (const k of getDescendantsAndSelf(fs.nodes, targetPath)) fs.removeNode(k);
    } else {
       fs.removeNode(targetPath);
    }
  }
};
