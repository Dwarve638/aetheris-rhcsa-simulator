"use client";

import { useEffect, useRef } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { useTerminalStore } from '@/state/useTerminalStore';
import { executeCommand } from '@/engine/parser';
import { useFsStore } from '@/engine/fs/useFsStore';
import { useNetworkStore } from '@/engine/network/useNetworkStore';

function formatCwd(cwd: string, user: string): string {
  if (cwd === '/') return '/';
  if (user === 'root' && cwd === '/root') return '~';
  if (cwd === `/home/${user}`) return '~';
  
  // RHEL default prompt uses \W (basename), not \w (full path)
  const parts = cwd.split('/');
  return parts[parts.length - 1];
}

function getPromptText(user: string, cwd: string, hostname: string): string {
  const symbol = user === 'root' ? '#' : '$';
  const shortHost = hostname.split('.')[0];
  // Vanilla RHEL does not use colored prompts by default
  return `[${user}@${shortHost} ${formatCwd(cwd, user)}]${symbol} `;
}

export default function TerminalView() {
  const terminalRef = useRef<HTMLDivElement>(null);
  const termInstance = useRef<Terminal | null>(null);
  const fitAddonInstance = useRef<FitAddon | null>(null);

  const { addToHistory } = useTerminalStore();
  const resetCounter = useTerminalStore((state) => state.resetCounter);
  const cwd = useFsStore((state) => state.cwd);
  const user = useFsStore((state) => state.user);
  const hostname = useNetworkStore((state) => state.hostname);



  useEffect(() => {
    if (termInstance.current && resetCounter > 0) {
      termInstance.current.clear();
      termInstance.current.writeln('\x1b[3J');
      termInstance.current.writeln('Red Hat Enterprise Linux 9.4 (Plow)');
      termInstance.current.writeln('Kernel 5.14.0-427.13.1.el9_4.x86_64 on an x86_64');
      termInstance.current.writeln('');
      termInstance.current.writeln('Activate the web console with: systemctl enable --now cockpit.socket');
      termInstance.current.writeln('');
      termInstance.current.writeln('Last login: ' + new Date().toString().substring(0, 24) + ' from 192.168.1.5');
      const currentFs = useFsStore.getState();
      const currentNet = useNetworkStore.getState();
      termInstance.current.write(getPromptText(currentFs.user, currentFs.cwd, currentNet.hostname));
    }
  }, [resetCounter]);

  useEffect(() => {
    if (!terminalRef.current || termInstance.current) return;

    const term = new Terminal({
      cursorBlink: true,
      theme: {
        background: '#000000',
        foreground: '#e2e8f0',
        cursor: '#94a3b8',
        cursorAccent: '#0b1120',
        selectionBackground: '#1e3a5f',
        black: '#1e293b',
        brightBlack: '#475569',
        red: '#f87171',
        brightRed: '#fca5a5',
        green: '#4ade80',
        brightGreen: '#86efac',
        yellow: '#facc15',
        brightYellow: '#fde047',
        blue: '#60a5fa',
        brightBlue: '#93c5fd',
        magenta: '#c084fc',
        brightMagenta: '#d8b4fe',
        cyan: '#22d3ee',
        brightCyan: '#67e8f9',
        white: '#e2e8f0',
        brightWhite: '#f8fafc',
      },
      fontFamily: '"Fira Code", "JetBrains Mono", "Cascadia Code", Menlo, monospace',
      fontSize: 14,
      lineHeight: 1.5,
      letterSpacing: 0.3,
      scrollback: 10000,
      allowProposedApi: true,
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(terminalRef.current);
    fitAddon.fit();
    termInstance.current = term;
    fitAddonInstance.current = fitAddon;

    term.writeln('Red Hat Enterprise Linux 9.4 (Plow)');
    term.writeln('Kernel 5.14.0-427.13.1.el9_4.x86_64 on an x86_64');
    term.writeln('');
    term.writeln('Activate the web console with: systemctl enable --now cockpit.socket');
    term.writeln('');
    term.writeln('Last login: ' + new Date().toString().substring(0, 24) + ' from 192.168.1.5');

    const initialFs = useFsStore.getState();
    const initialNet = useNetworkStore.getState();
    term.write(getPromptText(initialFs.user, initialFs.cwd, initialNet.hostname));

    let currentLine = '';
    let historyIndex = -1;

    term.onData((data) => {
      const store = useTerminalStore.getState();
      const code = data.charCodeAt(0);

      if (data === '\x1b[A') {
        if (store.history.length > 0 && historyIndex < store.history.length - 1) {
          historyIndex++;
          const oldLen = currentLine.length;
          currentLine = store.history[store.history.length - 1 - historyIndex];
          term.write('\b \b'.repeat(oldLen) + currentLine);
        }
        return;
      }

      if (data === '\x1b[B') {
        if (historyIndex >= 0) {
          historyIndex--;
          const oldLen = currentLine.length;
          currentLine = historyIndex >= 0 ? store.history[store.history.length - 1 - historyIndex] : '';
          term.write('\b \b'.repeat(oldLen) + currentLine);
        }
        return;
      }

      if (code === 13) {
        term.write('\r\n');

        if (currentLine.trim() !== '') {
          addToHistory(currentLine);
          executeCommand(
            currentLine,
            (text) => term.write(text),
            (text) => term.writeln(text),
            () => term.clear()
          );
        }

        currentLine = '';
        historyIndex = -1;

        const currentFs = useFsStore.getState();
        const currentNet = useNetworkStore.getState();
        term.write(getPromptText(currentFs.user, currentFs.cwd, currentNet.hostname));
      } else if (code === 127) {
        if (currentLine.length > 0) {
          currentLine = currentLine.slice(0, -1);
          term.write('\b \b');
        }
      } else if (code >= 32 && code <= 126) {
        currentLine += data;
        term.write(data);
      }
    });

    const handleResize = () => fitAddon.fit();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      term.dispose();
      termInstance.current = null;
    };
  }, [addToHistory]);

  return (
    <div className="w-full h-full flex flex-col bg-black overflow-hidden">
      {/* Terminal chrome */}
      <div className="shrink-0 flex items-center justify-between px-3 py-1.5 bg-[#111] border-b border-[#1f1f1f]">
        <div className="flex items-center gap-2">
          <span className="text-gray-500 text-[10px] font-mono">{user}@{hostname.split('.')[0]}:{formatCwd(cwd, user)}</span>
        </div>
        <span className="text-gray-600 text-[10px] font-mono">/bin/bash</span>
      </div>

      {/* xterm.js mount */}
      <div ref={terminalRef} className="flex-1 min-h-0 p-2" />
    </div>
  );
}
