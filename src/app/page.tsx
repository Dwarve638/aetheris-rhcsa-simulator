"use client";

import { useState } from 'react';
import Sidebar from '@/components/sidebar/Sidebar';
import LabDashboard from '@/components/lab/LabDashboard';
import TerminalView from '@/components/terminal/TerminalView';
import { PanelRightClose, PanelRightOpen } from 'lucide-react';

export default function Home() {
  const [rightPanelOpen, setRightPanelOpen] = useState(true);

  return (
    <main className="flex flex-col h-screen w-full bg-black overflow-hidden font-mono">
      {/* Top brand bar */}
      <div className="shrink-0 h-8 bg-[#050505] border-b border-[#1f1f1f] flex items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <span className="text-gray-500 text-xs uppercase tracking-widest">Made by Aetheris Technologies</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-gray-600 text-[10px]">v1.0.0-rc1</span>
          <span className="flex items-center gap-1.5 text-[10px] text-green-600 uppercase tracking-widest">
            <span className="w-1.5 h-1.5 rounded-full bg-green-600 inline-block"></span>
            SYS_ONLINE
          </span>
          <button
            onClick={() => setRightPanelOpen(!rightPanelOpen)}
            className="text-gray-500 hover:text-gray-300 transition-colors ml-2"
          >
            {rightPanelOpen ? <PanelRightClose size={14} /> : <PanelRightOpen size={14} />}
          </button>
        </div>
      </div>

      {/* Three-column workspace */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Left Sidebar */}
        <div className="w-56 shrink-0 h-full hidden md:block border-r border-[#1f1f1f]">
          <Sidebar />
        </div>

        {/* Center Terminal */}
        <div className="flex-1 h-full p-0 flex flex-col min-w-0 bg-black">
          <TerminalView />
        </div>

        {/* Right Lab Info */}
        {rightPanelOpen && (
          <div className="w-80 shrink-0 h-full hidden xl:block border-l border-[#1f1f1f]">
            <LabDashboard />
          </div>
        )}
      </div>
    </main>
  );
}
