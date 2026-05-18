import { CommandHandler } from './types';

export const pwd: CommandHandler = ({ cwd, writeln }) => {
  writeln(cwd);
};
