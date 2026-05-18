export function requireRoot(user: string, command: string, writeln: (line: string) => void): boolean {
  if (user !== 'root') {
    writeln(`${command}: Permission denied.`);
    return false;
  }
  return true;
}
