import { CommandHandler } from './types';
import { resolvePath, getDescendants } from '../fs/pathUtils';

export const chcon: CommandHandler = ({ args, flags, cwd, fs, writeln, user }) => {
  if (user !== 'root') { writeln("chcon: Permission denied"); return; }
  if (args.length < 2 && !flags['t']) { writeln("chcon: missing operand"); return; }
  
  let type = typeof flags['t'] === 'string' ? flags['t'] : null;
  let context = '';
  let paths: string[] = [];
  
  if (type) {
    paths = args;
  } else {
    context = args[0];
    paths = args.slice(1);
  }

  const updateNode = (path: string) => {
    const node = fs.nodes[path];
    if (!node) return;
    let newContext = node.selinuxContext || 'unconfined_u:object_r:default_t:s0';
    if (type) {
      const parts = newContext.split(':');
      if (parts.length >= 3) parts[2] = type;
      newContext = parts.join(':');
    } else if (context) {
      newContext = context;
    }
    fs.addNode(path, { ...node, selinuxContext: newContext });
  };

  for (const p of paths) {
    const targetPath = resolvePath(cwd, p);
    if (!fs.nodes[targetPath]) {
      writeln(`chcon: cannot access '${p}': No such file or directory`);
      continue;
    }
    updateNode(targetPath);
    if (flags['R'] && fs.nodes[targetPath].type === 'directory') {
      getDescendants(fs.nodes, targetPath).forEach(k => updateNode(k));
    }
  }
};
