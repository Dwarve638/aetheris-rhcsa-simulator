import { CommandHandler } from './types';
import { resolvePath } from '../fs/pathUtils';

export const ls: CommandHandler = ({ args, flags, cwd, fs, writeln }) => {
  let targetPath = cwd;
  if (args.length > 0) {
    targetPath = resolvePath(cwd, args[0]);
  }

  const node = fs.nodes[targetPath];

  if (!node) {
    writeln(`ls: cannot access '${targetPath}': No such file or directory`);
    return;
  }

  if (node.type === 'file') {
    if (flags['l'] || flags['Z']) {
       const selinuxStr = flags['Z'] ? `${node.selinuxContext || 'unconfined_u:object_r:default_t:s0'} ` : '';
       writeln(`-${node.permissions.substring(1)}. 1 ${node.owner} ${node.group} ${selinuxStr}4096 May 18 00:00 ${node.name}`);
    } else {
       writeln(node.name);
    }
    return;
  }

  const prefix = targetPath === '/' ? '/' : `${targetPath}/`;
  const children = Object.keys(fs.nodes).filter(path => {
    return path.startsWith(prefix) && path.length > prefix.length && !path.substring(prefix.length).includes('/');
  });

  if (flags['l'] || flags['Z']) {
    writeln(`total ${children.length * 4}`);
    children.forEach(path => {
      const childNode = fs.nodes[path];
      const linkCount = childNode.type === 'directory' ? 2 : 1;
      const size = childNode.type === 'directory' ? 4096 : (childNode.content?.length || 0);
      const selinuxStr = flags['Z'] ? `${childNode.selinuxContext || 'unconfined_u:object_r:default_t:s0'} ` : '';
      const typeChar = childNode.type === 'directory' ? 'd' : childNode.type === 'symlink' ? 'l' : '-';
      writeln(`${typeChar}${childNode.permissions.substring(1)}. ${linkCount} ${childNode.owner} ${childNode.group} ${selinuxStr}${size} May 18 00:00 ${childNode.name}`);
    });
  } else {
    // Pad names for rudimentary column look
    const names = children.map(p => fs.nodes[p].name);
    const padded = names.map(n => n.padEnd(16, ' '));
    writeln(padded.join(''));
  }
};
