import { CommandHandler } from './types';
import { resolvePath } from '../fs/pathUtils';
import { canWriteInDir } from '../fs/permissions';
import { useSystemStore } from '../system/useSystemStore';

export const mkdir: CommandHandler = ({ args, flags, cwd, fs, writeln, user, group }) => {
  if (args.length === 0) {
    writeln("mkdir: missing operand");
    return;
  }
  const sys = useSystemStore.getState();

  for (const arg of args) {
    const targetPath = resolvePath(cwd, arg);
    if (fs.nodes[targetPath]) {
      writeln(`mkdir: cannot create directory '${arg}': File exists`);
      continue;
    }
    
    const parentPath = resolvePath(targetPath, '..');
    
    if (!flags['p'] && !fs.nodes[parentPath]) {
      writeln(`mkdir: cannot create directory '${arg}': No such file or directory`);
      continue;
    }

    if (!canWriteInDir(fs, sys, parentPath)) {
      writeln(`mkdir: cannot create directory '${arg}': Permission denied`);
      continue;
    }

    if (flags['p']) {
      const parts = targetPath.split('/').filter(Boolean);
      let current = '';
      for (const part of parts) {
        current += '/' + part;
        if (!fs.nodes[current]) {
          fs.addNode(current, {
            name: part,
            type: 'directory',
            owner: user,
            group: group,
            permissions: 'drwxr-xr-x'
          });
        }
      }
    } else {
      const name = targetPath.split('/').pop() || '';
      fs.addNode(targetPath, {
        name,
        type: 'directory',
        owner: user,
        group: group,
        permissions: 'drwxr-xr-x'
      });
    }
  }
};
