export function getDescendants(nodes: Record<string, unknown>, path: string): string[] {
  const prefix = path === '/' ? '/' : `${path}/`;
  return Object.keys(nodes).filter(k => k.startsWith(prefix));
}

export function getDescendantsAndSelf(nodes: Record<string, unknown>, path: string): string[] {
  const prefix = path === '/' ? '/' : `${path}/`;
  return Object.keys(nodes).filter(k => k === path || k.startsWith(prefix));
}

export function resolvePath(cwd: string, pathArg: string): string {
  if (!pathArg) return cwd;
  
  let parts: string[];
  if (pathArg.startsWith('/')) {
    parts = pathArg.split('/').filter(Boolean);
  } else {
    parts = [...cwd.split('/').filter(Boolean), ...pathArg.split('/').filter(Boolean)];
  }

  const resolved: string[] = [];
  for (const part of parts) {
    if (part === '.') continue;
    if (part === '..') {
      resolved.pop();
    } else {
      resolved.push(part);
    }
  }

  return '/' + resolved.join('/');
}
