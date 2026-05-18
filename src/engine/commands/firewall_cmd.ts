import { CommandHandler } from './types';

// We will store firewall rules in a virtual /etc/firewalld/zones/public.xml 
// or simply use the fs store for realism. 
// However, the simplest way to support firewalld in the deterministic state 
// without aggressive refactoring is to save rules in a specific file and write validators against it, 
// or add it to a new store. Since we can't add to stores easily without touching many files,
// we'll simulate state by reading/writing to /etc/firewalld/simulator_state.json

import { resolvePath } from '../fs/pathUtils';

export const firewall_cmd: CommandHandler = ({ args, flags, cwd, fs, writeln, user, group }) => {
  if (user !== 'root') {
    writeln('Authorization failed.');
    writeln('    Make sure polkit agent is running or run the application as superuser.');
    return;
  }

  const statePath = '/etc/firewalld/simulator_state.json';
  
  if (!fs.nodes['/etc/firewalld']) {
    fs.addNode('/etc/firewalld', {
      name: 'firewalld',
      type: 'directory',
      owner: 'root',
      group: 'root',
      permissions: 'drwxr-x---'
    });
  }

  let fwState = { services: ['dhcpv6-client', 'cockpit', 'ssh'], ports: [] as string[] };
  if (fs.nodes[statePath]?.content) {
    try {
      fwState = JSON.parse(fs.nodes[statePath].content!);
    } catch (e) {}
  }

  let permanent = flags['permanent'] || args.includes('--permanent');
  let reload = args.includes('--reload');
  let listAll = args.includes('--list-all');

  // Handle reload
  if (reload) {
    writeln('success');
    return;
  }

  // Handle list-all
  if (listAll) {
    writeln('public (active)');
    writeln('  target: default');
    writeln('  icmp-block-inversion: no');
    writeln('  interfaces: enp1s0');
    writeln('  sources: ');
    writeln(`  services: ${fwState.services.join(' ')}`);
    writeln(`  ports: ${fwState.ports.join(' ')}`);
    writeln('  protocols: ');
    writeln('  forward: yes');
    writeln('  masquerade: no');
    writeln('  forward-ports: ');
    writeln('  source-ports: ');
    writeln('  icmp-blocks: ');
    writeln('  rich rules: ');
    return;
  }

  // Handle --add-service=http
  const addServiceArg = args.find(a => a.startsWith('--add-service='));
  if (addServiceArg) {
    const service = addServiceArg.split('=')[1];
    if (!fwState.services.includes(service)) {
      fwState.services.push(service);
    }
    writeln('success');
  }

  // Handle --add-port=8080/tcp
  const addPortArg = args.find(a => a.startsWith('--add-port='));
  if (addPortArg) {
    const port = addPortArg.split('=')[1];
    if (!fwState.ports.includes(port)) {
      fwState.ports.push(port);
    }
    writeln('success');
  }

  // Save state back
  fs.addNode(statePath, {
    name: 'simulator_state.json',
    type: 'file',
    owner: 'root',
    group: 'root',
    permissions: '-rw-r--r--',
    content: JSON.stringify(fwState)
  });
};
