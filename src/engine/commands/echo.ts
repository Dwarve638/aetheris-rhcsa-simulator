import { CommandHandler } from './types';
import { resolvePath } from '../fs/pathUtils';
import { hasPermission, canWriteInDir } from '../fs/permissions';
import { useSystemStore } from '../system/useSystemStore';

export const echo: CommandHandler = ({ args, fs, writeln, cwd, user, group }) => {
  const content: string[] = [];
  let file = '';
  let append = false;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '>>') {
      append = true;
      file = args[i + 1];
      break;
    } else if (args[i] === '>') {
      append = false;
      file = args[i + 1];
      break;
    } else {
      content.push(args[i]);
    }
  }

  const output = content.join(' ');

  if (!file) {
    writeln(output);
    return;
  }

  const targetPath = resolvePath(cwd, file);
  const existing = fs.nodes[targetPath];
  const sys = useSystemStore.getState();

  if (existing) {
    if (!hasPermission(existing, sys.users[user], sys.groups, 'w')) {
      writeln(`bash: ${file}: Permission denied`);
      return;
    }
    const prev = append ? (existing.content ?? '') : '';
    const separator = append && prev && !prev.endsWith('\n') ? '\n' : '';
    fs.addNode(targetPath, { ...existing, content: prev + separator + output + '\n' });
  } else {
    const parentPath = targetPath.substring(0, targetPath.lastIndexOf('/')) || '/';
    if (!canWriteInDir(fs, sys, parentPath)) {
      writeln(`bash: ${file}: Permission denied`);
      return;
    }
    const fileName = file.split('/').pop() ?? file;
    fs.addNode(targetPath, {
      name: fileName,
      type: 'file',
      owner: user,
      group,
      permissions: '-rw-r--r--',
      content: output + '\n',
    });
  }
};
