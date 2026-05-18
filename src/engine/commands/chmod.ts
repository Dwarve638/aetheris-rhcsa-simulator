import { CommandHandler } from './types';
import { resolvePath, getDescendants } from '../fs/pathUtils';
import { useSystemStore } from '../system/useSystemStore';

function applySymbolicChmod(currentPerms: string, symbolic: string): string {
  const typeIndicator = currentPerms[0];
  let u = currentPerms.substring(1, 4).split('');
  let g = currentPerms.substring(4, 7).split('');
  let o = currentPerms.substring(7, 10).split('');

  const regex = /^([ugoa]*)([-+=])([rwxst]*)$/;
  const parts = symbolic.split(',');

  for (const part of parts) {
    const match = part.match(regex);
    if (!match) return currentPerms;

    const who = match[1] || 'a';
    const op = match[2];
    const perms = match[3];

    const apply = (target: string[], isU: boolean, isG: boolean, isO: boolean) => {
      if (op === '=') {
        target[0] = perms.includes('r') ? 'r' : '-';
        target[1] = perms.includes('w') ? 'w' : '-';
        if (isU && perms.includes('s')) target[2] = 's';
        else if (isG && perms.includes('s')) target[2] = 's';
        else if (isO && perms.includes('t')) target[2] = 't';
        else target[2] = perms.includes('x') ? 'x' : '-';
      } else if (op === '+') {
        if (perms.includes('r')) target[0] = 'r';
        if (perms.includes('w')) target[1] = 'w';
        if (perms.includes('x')) {
            if (target[2] === 'S') target[2] = 's';
            else if (target[2] === 'T') target[2] = 't';
            else if (target[2] !== 's' && target[2] !== 't') target[2] = 'x';
        }
        if (isU && perms.includes('s')) target[2] = target[2] === 'x' || target[2] === 's' ? 's' : 'S';
        if (isG && perms.includes('s')) target[2] = target[2] === 'x' || target[2] === 's' ? 's' : 'S';
        if (isO && perms.includes('t')) target[2] = target[2] === 'x' || target[2] === 't' ? 't' : 'T';
      } else if (op === '-') {
        if (perms.includes('r')) target[0] = '-';
        if (perms.includes('w')) target[1] = '-';
        if (perms.includes('x')) {
            if (target[2] === 's') target[2] = 'S';
            else if (target[2] === 't') target[2] = 'T';
            else target[2] = '-';
        }
        if (isU && perms.includes('s')) target[2] = target[2] === 's' ? 'x' : '-';
        if (isG && perms.includes('s')) target[2] = target[2] === 's' ? 'x' : '-';
        if (isO && perms.includes('t')) target[2] = target[2] === 't' ? 'x' : '-';
      }
    };

    if (who.includes('u') || who === 'a') apply(u, true, false, false);
    if (who.includes('g') || who === 'a') apply(g, false, true, false);
    if (who.includes('o') || who === 'a') apply(o, false, false, true);
  }

  return typeIndicator + u.join('') + g.join('') + o.join('');
}

export const chmod: CommandHandler = ({ args, flags, cwd, fs, writeln, user }) => {
  if (args.length < 2) {
    writeln("chmod: missing operand");
    return;
  }
  const mode = args[0];
  const targetPaths = args.slice(1);
  const sys = useSystemStore.getState();
  const currentUser = sys.users[user];

  const updateNode = (path: string) => {
    const node = fs.nodes[path];
    if (!node) return;

    if (currentUser.username !== 'root' && node.owner !== currentUser.username) {
      writeln(`chmod: changing permissions of '${node.name}': Operation not permitted`);
      return;
    }

    let newPerms = node.permissions;
    if (/^[0-7]{3,4}$/.test(mode)) {
       const special = mode.length === 4 ? parseInt(mode[0], 8) : 0;
       const octal = mode.length === 4 ? mode.substring(1) : mode;
       const p = Array.from(octal).map(n => {
         const val = parseInt(n, 8);
         return (val & 4 ? 'r' : '-') + (val & 2 ? 'w' : '-') + (val & 1 ? 'x' : '-');
       });
       
       let u = p[0].split('');
       let g = p[1].split('');
       let o = p[2].split('');
       
       if (special & 4) u[2] = u[2] === 'x' ? 's' : 'S';
       if (special & 2) g[2] = g[2] === 'x' ? 's' : 'S';
       if (special & 1) o[2] = o[2] === 'x' ? 't' : 'T';
       
       newPerms = node.permissions[0] + u.join('') + g.join('') + o.join('');
    } else {
       newPerms = applySymbolicChmod(node.permissions, mode);
       if (newPerms === node.permissions && !/^[ugoa]*[-+=][rwxst]*$/.test(mode)) {
          writeln(`chmod: invalid mode: '${mode}'`);
          return;
       }
    }
    fs.addNode(path, { ...node, permissions: newPerms });
  };

  for (const target of targetPaths) {
    const targetPath = resolvePath(cwd, target);
    const node = fs.nodes[targetPath];
    if (!node) {
      writeln(`chmod: cannot access '${target}': No such file or directory`);
      continue;
    }
    
    updateNode(targetPath);

    if (flags['R'] && node.type === 'directory') {
      for (const k of getDescendants(fs.nodes, targetPath)) updateNode(k);
    }
  }
};
