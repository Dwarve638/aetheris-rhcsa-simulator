import { CommandHandler } from './types';
import { useServiceStore } from '../system/useServiceStore';
import { useFsStore } from '../fs/useFsStore';
import { useSELinuxStore } from '../selinux/useSELinuxStore';

export const systemctl: CommandHandler = ({ args, writeln, user }) => {
  if (args.length === 0) {
    writeln("systemctl: missing command");
    return;
  }
  const cmd = args[0];
  const sys = useServiceStore.getState();
  const fsState = useFsStore.getState();

  if (args.length < 2 && ['start', 'stop', 'restart', 'status', 'enable', 'disable'].includes(cmd)) {
    writeln(`systemctl: missing service name`);
    return;
  }

  const serviceName = args[1] && !args[1].endsWith('.service') ? args[1] + '.service' : args[1];
  const service = sys.services[serviceName];

  if (!service && ['start', 'stop', 'restart', 'status', 'enable', 'disable'].includes(cmd)) {
    writeln(`Failed to ${cmd} ${serviceName}: Unit ${serviceName} not found.`);
    return;
  }

  if (['start', 'stop', 'restart', 'enable', 'disable'].includes(cmd) && user !== 'root') {
    writeln(`==== AUTHENTICATING FOR org.freedesktop.systemd1.manage-units ===`);
    writeln(`Authentication is required to manage system services or other units.`);
    writeln(`Authenticating as: root`);
    writeln(`polkit-agent-helper-1: pam_authenticate failed: Authentication failure`);
    writeln(`Failed to ${cmd} ${serviceName}: Access denied`);
    return;
  }

  const timestamp = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute:'2-digit', second:'2-digit' });

  switch (cmd) {
    case 'status': {
       const activeColor = service.status === 'active' ? '\x1b[32mactive (running)\x1b[0m' : 
                           service.status === 'failed' ? '\x1b[31mfailed (Result: exit-code)\x1b[0m' :
                           'inactive (dead)';
       writeln(`● ${service.name} - ${service.description}`);
       writeln(`   Loaded: loaded (/usr/lib/systemd/system/${service.name}; ${service.enablement}; vendor preset: disabled)`);
       writeln(`   Active: ${activeColor} since Mon 2026-05-18 ${timestamp()}`);
       if (service.pid) writeln(` Main PID: ${service.pid} (${service.name.replace('.service','')})`);
       writeln(``);
       const recentLogs = service.logs.slice(-5);
       recentLogs.forEach(l => writeln(`  ${l}`));
       break;
    }
    case 'start': {
       if (service.configPath) {
         if (!fsState.nodes[service.configPath]) {
           sys.setServiceState(serviceName, 'failed');
           sys.appendLog(serviceName, `Failed to start ${service.name}: missing configuration file ${service.configPath}`);
           writeln(`Job for ${serviceName} failed because the control process exited with error code.`);
           writeln(`See "systemctl status ${serviceName}" and "journalctl -xe" for details.`);
           return;
         }
       }
       if (service.selinuxCheckPath && service.selinuxRequiredType) {
          const selinux = useSELinuxStore.getState();
          const node = fsState.nodes[service.selinuxCheckPath];
          if (selinux.mode === 'Enforcing') {
             const type = node?.selinuxContext?.split(':')[2] || 'default_t';
             if (type !== service.selinuxRequiredType) {
                 sys.setServiceState(serviceName, 'failed');
                 sys.appendLog(serviceName, `AVC avc:  denied  { read } for  pid=1234 comm="${serviceName.replace('.service','')}" name="${service.selinuxCheckPath.split('/').pop()}" scontext=system_u:system_r:httpd_t:s0 tcontext=${node?.selinuxContext || 'unconfined_u:object_r:default_t:s0'} tclass=file permissive=0`);
                 sys.appendLog(serviceName, `Failed to start ${service.description}.`);
                 writeln(`Job for ${serviceName} failed because the control process exited with error code.`);
                 return;
             }
          }
       }
       sys.setServiceState(serviceName, 'active');
       sys.appendLog(serviceName, `Started ${service.description}.`);
       break;
    }
    case 'stop': {
       sys.setServiceState(serviceName, 'inactive');
       sys.appendLog(serviceName, `Stopped ${service.description}.`);
       break;
    }
    case 'restart': {
       sys.setServiceState(serviceName, 'inactive');
       sys.appendLog(serviceName, `Stopping ${service.description}...`);
       sys.appendLog(serviceName, `Stopped ${service.description}.`);
       if (service.configPath && !fsState.nodes[service.configPath]) {
           sys.setServiceState(serviceName, 'failed');
           sys.appendLog(serviceName, `Failed to start ${service.name}: missing configuration file ${service.configPath}`);
           writeln(`Job for ${serviceName} failed because the control process exited with error code.`);
           return;
       }
       if (service.selinuxCheckPath && service.selinuxRequiredType) {
          const selinux = useSELinuxStore.getState();
          const node = fsState.nodes[service.selinuxCheckPath];
          if (selinux.mode === 'Enforcing') {
             const type = node?.selinuxContext?.split(':')[2] || 'default_t';
             if (type !== service.selinuxRequiredType) {
                 sys.setServiceState(serviceName, 'failed');
                 sys.appendLog(serviceName, `AVC avc:  denied  { read } for  pid=1234 comm="${serviceName.replace('.service','')}" name="${service.selinuxCheckPath.split('/').pop()}" scontext=system_u:system_r:httpd_t:s0 tcontext=${node?.selinuxContext || 'unconfined_u:object_r:default_t:s0'} tclass=file permissive=0`);
                 sys.appendLog(serviceName, `Failed to start ${service.description}.`);
                 writeln(`Job for ${serviceName} failed because the control process exited with error code.`);
                 return;
             }
          }
       }
       sys.setServiceState(serviceName, 'active');
       sys.appendLog(serviceName, `Started ${service.description}.`);
       break;
    }
    case 'enable': {
       sys.setServiceState(serviceName, undefined, 'enabled');
       writeln(`Created symlink /etc/systemd/system/multi-user.target.wants/${serviceName} → /usr/lib/systemd/system/${serviceName}.`);
       break;
    }
    case 'disable': {
       sys.setServiceState(serviceName, undefined, 'disabled');
       writeln(`Removed /etc/systemd/system/multi-user.target.wants/${serviceName}.`);
       break;
    }
    default:
       writeln(`systemctl: Unknown command '${cmd}'`);
  }
};
