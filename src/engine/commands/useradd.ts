import { CommandHandler } from './types';
import { useSystemStore } from '../system/useSystemStore';
import { useFsStore } from '../fs/useFsStore';

export const useradd: CommandHandler = ({ args, flags, user, writeln }) => {
  if (user !== 'root') {
    writeln("useradd: Permission denied.");
    return;
  }
  if (args.length === 0) {
    writeln("useradd: invalid number of arguments");
    return;
  }

  const username = args[args.length - 1];
  const sys = useSystemStore.getState();

  if (sys.users[username]) {
    writeln(`useradd: user '${username}' already exists`);
    return;
  }

  const suppGroups = typeof flags['G'] === 'string' ? flags['G'].split(',') : [];
  const uid = Object.values(sys.users).reduce((max, u) => Math.max(max, u.uid), 999) + 1;
  const gid = uid;

  // Create primary group matching the username
  if (!sys.groups[username]) {
    sys.addGroup({ groupname: username, gid });
  }

  sys.addUser({
    username,
    uid,
    gid,
    groups: [username, ...suppGroups],
    home: `/home/${username}`,
    shell: '/bin/bash',
  });

  // Create home directory
  const fs = useFsStore.getState();
  if (!fs.nodes[`/home/${username}`]) {
    fs.addNode(`/home/${username}`, {
      name: username,
      type: 'directory',
      owner: username,
      group: username,
      permissions: 'drwx------',
    });
  }
};
