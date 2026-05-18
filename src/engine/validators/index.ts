import { FileSystemNode } from '../fs/useFsStore';
import { LinuxUser, LinuxGroup } from '../system/useSystemStore';
import { LinuxService } from '../system/useServiceStore';

export function runValidators(
  type: string, 
  params: any, 
  fsState: { nodes: Record<string, FileSystemNode> }, 
  systemState: { users: Record<string, LinuxUser>; groups: Record<string, LinuxGroup> },
  serviceState: { services: Record<string, LinuxService> },
  networkState: any,
  selinuxState: any,
  storageState: any
): boolean {
  switch (type) {
    case 'directory_exists': {
      const node = fsState.nodes[params.path];
      return node && node.type === 'directory';
    }
    case 'file_exists': {
      const node = fsState.nodes[params.path];
      return node && node.type === 'file';
    }
    case 'is_symlink': {
      const node = fsState.nodes[params.path];
      return node ? node.type === 'symlink' : false;
    }
    case 'symlink_target': {
      const node = fsState.nodes[params.path];
      return node ? (node.type === 'symlink' && node.content === params.target) : false;
    }
    case 'file_not_exists': {
      return !fsState.nodes[params.path];
    }
    case 'group_exists': {
      return !!systemState.groups[params.groupName];
    }
    case 'user_exists': {
      return !!systemState.users[params.username];
    }
    case 'user_max_password_age': {
      const user = systemState.users[params.username];
      return user && user.shadowMax === params.maxDays;
    }
    case 'user_exists_in_group': {
      const user = systemState.users[params.username];
      if (!user) return false;
      if (user.groups.includes(params.groupName)) return true;
      const primaryGroup = systemState.groups[user.gid]?.groupname;
      return primaryGroup === params.groupName;
    }
    case 'file_owner': {
      const node = fsState.nodes[params.path];
      return node ? node.owner === params.owner : false;
    }
    case 'file_group': {
      const node = fsState.nodes[params.path];
      return node ? node.group === params.group : false;
    }
    case 'file_permissions': {
      const node = fsState.nodes[params.path];
      return node ? node.permissions.substring(1) === params.permissions : false;
    }
    case 'service_running': {
      const serviceName = params.service.endsWith('.service') ? params.service : params.service + '.service';
      const s = serviceState.services[serviceName];
      return s && s.status === 'active';
    }
    case 'service_enabled': {
      const serviceName = params.service.endsWith('.service') ? params.service : params.service + '.service';
      const s = serviceState.services[serviceName];
      return s && s.enablement === 'enabled';
    }
    case 'service_failed': {
      const serviceName = params.service.endsWith('.service') ? params.service : params.service + '.service';
      const s = serviceState.services[serviceName];
      return s && s.status === 'failed';
    }
    case 'log_contains': {
      const serviceName = params.service.endsWith('.service') ? params.service : params.service + '.service';
      const s = serviceState.services[serviceName];
      if (!s) return false;
      return s.logs.some(l => l.includes(params.text));
    }
    case 'hostname_equals': {
      return networkState.hostname === params.hostname;
    }
    case 'interface_up': {
      const iface = networkState.interfaces[params.interface];
      return iface && iface.state === 'UP';
    }
    case 'ip_assigned': {
      const iface = networkState.interfaces[params.interface];
      return iface && iface.ipv4 === params.ip;
    }
    case 'route_exists': {
      return networkState.routes.some((r: any) => r.destination === params.destination && r.gateway === params.gateway);
    }
    case 'dns_configured': {
      return networkState.dns.includes(params.dns);
    }
    case 'host_reachable': {
      const hasGateway = networkState.routes.some((r: any) => r.destination === 'default' && r.gateway);
      const isUp = Object.values(networkState.interfaces).some((i: any) => i.state === 'UP' && i.ipv4);
      return hasGateway && isUp && networkState.dns.length > 0;
    }
    case 'selinux_mode': {
      return selinuxState.mode === params.mode;
    }
    case 'context_matches': {
      const node = fsState.nodes[params.path];
      if (!node) return false;
      if (params.type) {
         return node.selinuxContext?.split(':')[2] === params.type;
      }
      return node.selinuxContext === params.context;
    }
    case 'persistent_context_exists': {
      return selinuxState.persistentFcontexts.some((f: any) => f.regex === params.regex && f.context.includes(params.type));
    }
    case 'filesystem_exists': {
      return !!storageState.filesystems[params.device];
    }
    case 'mount_exists': {
      return storageState.mounts.some((m: any) => m.device === params.device && m.mountPoint === params.mountPoint);
    }
    case 'lv_exists': {
      return !!storageState.lvs[params.path];
    }
    case 'vg_exists': {
      return !!storageState.vgs[params.name];
    }
    case 'pv_exists': {
      return !!storageState.pvs[params.name];
    }
    case 'persistent_mount': {
      const fstabNode = fsState.nodes['/etc/fstab'];
      if (!fstabNode || !fstabNode.content) return false;
      return fstabNode.content.includes(params.mountPoint) && fstabNode.content.includes(params.device);
    }
    case 'filesystem_resized': {
      const fsData = storageState.filesystems[params.device];
      return fsData && fsData.sizeMb >= params.minSizeMb;
    }
    default:
      console.warn(`Unknown validator: ${type}`);
      return false;
  }
}
