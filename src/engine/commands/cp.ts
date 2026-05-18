import { CommandHandler } from './types';
import { resolvePath, getDescendantsAndSelf } from '../fs/pathUtils';
import { canWriteInDir } from '../fs/permissions';
import { useSystemStore } from '../system/useSystemStore';

export const cp: CommandHandler = ({ args, flags, cwd, fs, writeln, user, group }) => {
  if (args.length < 2) {
    writeln("cp: missing file operand");
    return;
  }

  const sys = useSystemStore.getState();
  const sourceArg = args[0];
  const destArg = args[1];

  const sourcePath = resolvePath(cwd, sourceArg);
  const destPath = resolvePath(cwd, destArg);

  const sourceNode = fs.nodes[sourcePath];
  if (!sourceNode) {
    writeln(`cp: cannot stat '${sourceArg}': No such file or directory`);
    return;
  }

  if (sourceNode.type === 'directory' && !flags['r'] && !flags['R']) {
    writeln(`cp: -r not specified; omitting directory '${sourceArg}'`);
    return;
  }

  let finalDestPath = destPath;
  const destNode = fs.nodes[destPath];

  if (destNode && destNode.type === 'directory') {
    finalDestPath = `${destPath === '/' ? '' : destPath}/${sourceNode.name}`;
  }

  const parentPath = resolvePath(finalDestPath, '..');
  if (!canWriteInDir(fs, sys, parentPath)) {
    writeln(`cp: cannot create regular file '${finalDestPath}': Permission denied`);
    return;
  }

  if (sourceNode.type === 'file') {
    fs.addNode(finalDestPath, {
      ...sourceNode,
      name: finalDestPath.split('/').pop() || '',
      owner: user,
      group: group
    });
  } else {
    const keys = getDescendantsAndSelf(fs.nodes, sourcePath);
    for (const k of keys) {
      const relative = k.substring(sourcePath.length);
      const newPath = finalDestPath + relative;
      const nodeToCopy = fs.nodes[k];
      
      const newParentPath = resolvePath(newPath, '..');
      if (!fs.nodes[newParentPath] && newParentPath !== '/') continue; 
      
      fs.addNode(newPath, {
        ...nodeToCopy,
        name: newPath.split('/').pop() || '',
        owner: user,
        group: group
      });
    }
  }
};
