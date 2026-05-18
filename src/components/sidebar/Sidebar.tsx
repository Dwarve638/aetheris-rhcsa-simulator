"use client";

import { Folder, TerminalSquare, ShieldCheck, Server, Settings, Activity, HardDrive, Lock, Wrench } from 'lucide-react';
import { cn } from '@/utils/cn';
import { useLabStore, LABS } from '@/state/useLabStore';

const CATEGORIES = [
  { name: 'Users & Groups', icon: <TerminalSquare className="w-4 h-4" /> },
  { name: 'Permissions', icon: <ShieldCheck className="w-4 h-4" /> },
  { name: 'Ownership', icon: <Lock className="w-4 h-4" /> },
  { name: 'Filesystem', icon: <HardDrive className="w-4 h-4" /> },
  { name: 'Networking', icon: <Activity className="w-4 h-4" /> },
  { name: 'Storage', icon: <Folder className="w-4 h-4" /> },
  { name: 'Services', icon: <Server className="w-4 h-4" /> },
  { name: 'SELinux', icon: <Settings className="w-4 h-4" /> },
  { name: 'Troubleshooting', icon: <Wrench className="w-4 h-4" /> },
];

export default function Sidebar() {
  const completedLabs = useLabStore(state => state.completedLabs) || [];
  const totalLabs = Object.keys(LABS).length;
  const progressPercent = totalLabs > 0 ? Math.round((completedLabs.length / totalLabs) * 100) : 0;

  return (
    <div className="w-full h-full bg-[#050505] text-gray-400 flex flex-col font-mono">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#1f1f1f]">
        <div className="flex items-baseline gap-2">
          <span className="text-gray-200 font-bold text-sm tracking-tight">TRAINING_ENV</span>
          <span className="text-gray-500 font-semibold text-xs">[RHEL 9]</span>
        </div>
      </div>

      {/* Category list */}
      <div className="flex-1 overflow-y-auto px-2 py-3">
        <p className="text-[9px] font-bold text-gray-600 uppercase tracking-widest mb-1.5 px-2">Domains</p>
        <ul className="space-y-0">
          {CATEGORIES.map((cat, i) => (
            <li key={i}>
              <button
                className={cn(
                  "w-full flex items-center gap-2.5 px-2 py-1.5 rounded-sm transition-colors text-xs",
                  "text-gray-500 hover:text-gray-300 hover:bg-[#111]"
                )}
              >
                <span className="shrink-0 text-gray-600">{cat.icon}</span>
                <span>{cat.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Progress */}
      <div className="px-3 pb-3 border-t border-[#1f1f1f] pt-3">
        <div className="bg-[#0a0a0a] rounded-sm p-2 border border-[#1f1f1f]">
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-[10px] font-semibold text-gray-400">SYS_PROGRESS</span>
            <span className="text-[10px] font-mono text-green-500 tabular-nums">{progressPercent}%</span>
          </div>
          <div className="w-full bg-[#111] rounded-none h-1 overflow-hidden">
            <div
              className="bg-green-600 h-1 rounded-none transition-all duration-700 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="text-[9px] text-gray-600 mt-1.5 text-center tabular-nums">
            {completedLabs.length} / {totalLabs} MODULES OK
          </p>
        </div>
      </div>
    </div>
  );
}
