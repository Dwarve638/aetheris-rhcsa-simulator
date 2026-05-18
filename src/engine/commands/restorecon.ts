import { CommandHandler } from './types';
import { resolvePath, getDescendants } from '../fs/pathUtils';
import { getMatchContext } from '../selinux/selinuxUtils';

export const restorecon: CommandHandler = ({ args, flags, cwd, fs, writeln, user }) => {
  if (user !== 'root') { writeln("restorecon: Permission denied"); return; }
  if (args.length === 0) { writeln("usage: restorecon [-R] [-v] path"); return; }
  
  const updateNode = (path: string) => {
     const node = fs.nodes[path];
     if (!node) return;
     const correct = getMatchContext(path);
     if (node.selinuxContext !== correct) {
        if (flags['v']) writeln(`Relabeled ${path} from ${node.selinuxContext || '?'} to ${correct}`);
        fs.addNode(path, { ...node, selinuxContext: correct });
     }
  };

  for (const p of args) {
     const targetPath = resolvePath(cwd, p);
     if (!fs.nodes[targetPath]) {
       writeln(`restorecon: lstat error on ${p}: No such file or directory`);
       continue;
     }
     updateNode(targetPath);
     if (flags['R'] || flags['r']) {
       getDescendants(fs.nodes, targetPath).forEach(k => updateNode(k));
     }
  }
};
