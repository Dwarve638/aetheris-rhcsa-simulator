import { CommandHandler } from './types';

export const clear: CommandHandler = ({ clearTerminal }) => {
  clearTerminal();
};
