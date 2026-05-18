import { CommandHandler } from './types';
import { resolvePath } from '../fs/pathUtils';
import { canWriteInDir } from '../fs/permissions';
import { useSystemStore } from '../system/useSystemStore';

export const ln: CommandHandler = ({ args, flags, cwd, fs, writeln, user, group }) => {
  if (args.length < 2) {
    writeln("ln: missing file operand");
    return;
  }
  if (!flags['s']) {
    writeln("ln: hard links not supported in simulator, use -s");
    return;
  }

  const sys = useSystemStore.getState();
  const targetArg = args[0];
  const linkArg = args[1];

  const linkPath = resolvePath(cwd, linkArg);

  let finalLinkPath = linkPath;
  const destNode = fs.nodes[linkPath];
  if (destNode && destNode.type === 'directory') {
    const targetName = targetArg.split('/').pop() || '';
    finalLinkPath = `${linkPath === '/' ? '' : linkPath}/${targetName}`;
  } else if (destNode) {
    writeln(`ln: failed to create symbolic link '${linkArg}': File exists`);
    return;
  }

  const parentPath = resolvePath(finalLinkPath, '..');
  if (!canWriteInDir(fs, sys, parentPath)) {
    writeln(`ln: failed to create symbolic link '${linkArg}': Permission denied`);
    return;
  }

  fs.addNode(finalLinkPath, {
    name: finalLinkPath.split('/').pop() || '',
    type: 'symlink' as any,
    owner: user,
    group: group,
    permissions: 'lrwxrwxrwx',
    content: targetArg
  });
};
