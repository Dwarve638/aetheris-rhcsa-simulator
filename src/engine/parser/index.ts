import { commands } from '../commands';
import { parseCommand } from './tokenizer';
import { useFsStore } from '../fs/useFsStore';
import { useLabStore } from '@/state/useLabStore';
import { evaluateCommandConcepts } from '../concepts';

export function executeCommand(
  input: string, 
  write: (text: string) => void, 
  writeln: (text: string) => void,
  clearTerminal: () => void
) {
  if (!input.trim()) return;

  const { command, args, flags } = parseCommand(input);
  
  const handler = commands[command];
  if (!handler) {
    writeln(`bash: ${command}: command not found`);
    return;
  }

  const fsState = useFsStore.getState();

  const ctx = {
    args,
    flags,
    cwd: fsState.cwd,
    user: fsState.user,
    group: fsState.group,
    fs: fsState,
    write,
    writeln,
    clearTerminal
  };

  try {
    handler(ctx);
    // After command success, evaluate lab objectives
    const store = useLabStore.getState();
    store.checkObjectives();
    const concepts = evaluateCommandConcepts(command, args, flags);
    if (concepts.length > 0) store.setDynamicConcepts(concepts);
  } catch (error: any) {
    writeln(`bash: ${command}: ${error.message}`);
    const concepts = evaluateCommandConcepts(command, args, flags, error.message);
    if (concepts.length > 0) useLabStore.getState().setDynamicConcepts(concepts);
  }
}
