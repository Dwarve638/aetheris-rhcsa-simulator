import { CommandHandler } from './types';
import { resolvePath, getDescendantsAndSelf } from '../fs/pathUtils';
import { canWriteInDir } from '../fs/permissions';
import { useSystemStore } from '../system/useSystemStore';

export const mv: CommandHandler = ({ args, cwd, fs, writeln }) => {
  if (args.length < 2) {
    writeln("mv: missing file operand");
    return;
  }

  const sys = useSystemStore.getState();
  const sourceArg = args[0];
  const destArg = args[1];

  const sourcePath = resolvePath(cwd, sourceArg);
  const destPath = resolvePath(cwd, destArg);

  const sourceNode = fs.nodes[sourcePath];
  if (!sourceNode) {
    writeln(`mv: cannot stat '${sourceArg}': No such file or directory`);
    return;
  }

  let finalDestPath = destPath;
  const destNode = fs.nodes[destPath];

  if (destNode && destNode.type === 'directory') {
    finalDestPath = `${destPath === '/' ? '' : destPath}/${sourceNode.name}`;
  }

  const sourceParentPath = resolvePath(sourcePath, '..');
  const destParentPath = resolvePath(finalDestPath, '..');

  if (!canWriteInDir(fs, sys, sourceParentPath) || !canWriteInDir(fs, sys, destParentPath)) {
    writeln(`mv: cannot move '${sourceArg}' to '${destArg}': Permission denied`);
    return;
  }

  if (sourceNode.type === 'file') {
    fs.addNode(finalDestPath, { ...sourceNode, name: finalDestPath.split('/').pop() || '' });
    fs.removeNode(sourcePath);
  } else {
    const keys = getDescendantsAndSelf(fs.nodes, sourcePath);
    for (const k of keys) {
      const relative = k.substring(sourcePath.length);
      const newPath = finalDestPath + relative;
      const nodeToMove = fs.nodes[k];
      
      fs.addNode(newPath, { ...nodeToMove, name: newPath.split('/').pop() || '' });
      fs.removeNode(k);
    }
  }
};
