import { CommandHandler } from './types';
import { useNetworkStore } from '../network/useNetworkStore';

export const hostnamectl: CommandHandler = ({ args, writeln, user }) => {
  const net = useNetworkStore.getState();

  if (args.length === 0 || args[0] === 'status') {
    writeln(`   Static hostname: ${net.hostname}`);
    writeln(`         Icon name: computer-vm`);
    writeln(`           Chassis: vm`);
    writeln(`        Machine ID: 1234567890abcdef1234567890abcdef`);
    writeln(`           Boot ID: abcdef1234567890abcdef1234567890`);
    writeln(`    Virtualization: kvm`);
    writeln(`  Operating System: Red Hat Enterprise Linux 9.0 (Plow)`);
    writeln(`       CPE OS Name: cpe:/o:redhat:enterprise_linux:9::baseos`);
    writeln(`            Kernel: Linux 5.14.0-70.13.1.el9_0.x86_64`);
    writeln(`      Architecture: x86-64`);
    return;
  }

  if (args[0] === 'set-hostname') {
     if (user !== 'root') {
       writeln(`==== AUTHENTICATING FOR org.freedesktop.hostname1.set-static-hostname ===`);
       writeln(`Authentication is required to set the statically configured local hostname.`);
       writeln(`Authenticating as: root`);
       writeln(`polkit-agent-helper-1: pam_authenticate failed: Authentication failure`);
       writeln(`Failed to set static hostname: Access denied`);
       return;
     }
     if (!args[1]) {
       writeln(`hostnamectl: option requires an argument -- 'set-hostname'`);
       return;
     }
     net.setHostname(args[1]);
  } else {
     writeln(`hostnamectl: Unknown command '${args[0]}'`);
  }
};
