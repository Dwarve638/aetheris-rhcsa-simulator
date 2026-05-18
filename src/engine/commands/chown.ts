import { CommandHandler } from './types';
import { resolvePath, getDescendants } from '../fs/pathUtils';
import { useSystemStore } from '../system/useSystemStore';

export const chown: CommandHandler = ({ args, flags, cwd, fs, writeln, user }) => {
  if (args.length < 2) {
    writeln("chown: missing operand");
    return;
  }
  const ownerGroup = args[0];
  const targetPaths = args.slice(1);
  const sys = useSystemStore.getState();
  const currentUser = sys.users[user];

  const [owner, group] = ownerGroup.includes(':') ? ownerGroup.split(':') : [ownerGroup, undefined];

  const updateNode = (path: string) => {
    const node = fs.nodes[path];
    if (!node) return;

    if (currentUser.username !== 'root') {
      writeln(`chown: changing ownership of '${node.name}': Operation not permitted`);
      return;
    }

    if (owner && !sys.users[owner]) {
       writeln(`chown: invalid user: '${owner}'`);
       return;
    }
    if (group && !sys.groups[group]) {
       writeln(`chown: invalid group: '${group}'`);
       return;
    }

    fs.addNode(path, { 
       ...node, 
       owner: owner || node.owner,
       group: group || node.group 
    });
  };

  for (const target of targetPaths) {
    const targetPath = resolvePath(cwd, target);
    const node = fs.nodes[targetPath];
    if (!node) {
      writeln(`chown: cannot access '${target}': No such file or directory`);
      continue;
    }

    updateNode(targetPath);

    if (flags['R'] && node.type === 'directory') {
      for (const k of getDescendants(fs.nodes, targetPath)) updateNode(k);
    }
  }
};
