"use client";

import { useState, useEffect } from 'react';
import { Lightbulb, RotateCcw, ChevronDown, Code, CheckCircle2, Circle } from 'lucide-react';
import { cn } from '@/utils/cn';
import { useLabStore, LABS } from '@/state/useLabStore';

const DIFFICULTY_LABEL: Record<number, string> = { 1: 'Beginner', 2: 'Intermediate', 3: 'Advanced', 4: 'Advanced', 5: 'Capstone' };
const DIFFICULTY_COLOR: Record<number, string> = {
  1: 'text-emerald-500',
  2: 'text-amber-500',
  3: 'text-orange-500',
  4: 'text-rose-500',
  5: 'text-purple-500',
};

function getRelevantSyntax(stepDesc: string, fullSyntax: string[]): string[] {
  if (!stepDesc || !fullSyntax) return [];
  const desc = stepDesc.toLowerCase();
  let keywords: string[] = [];
  
  if (desc.includes('group')) keywords.push('groupadd', 'usermod', 'chown');
  if (desc.includes('user')) keywords.push('useradd', 'usermod', 'chown');
  if (desc.includes('permission') || desc.includes('sgid') || desc.includes('chmod')) keywords.push('chmod');
  if (desc.includes('ownership') || desc.includes('own')) keywords.push('chown');
  if (desc.includes('directory') || desc.includes('folder')) keywords.push('mkdir');
  if (desc.includes('symlink') || desc.includes('link')) keywords.push('ln');
  if (desc.includes('echo') || desc.includes('file') || desc.includes('log')) keywords.push('echo', 'touch', 'grep');
  if (desc.includes('mount')) keywords.push('mount', 'echo');
  if (desc.includes('volume') || desc.includes('lvm')) keywords.push('pvcreate', 'vgcreate', 'lvcreate', 'lvextend', 'xfs_growfs', 'mkfs');
  if (desc.includes('firewall') || desc.includes('port')) keywords.push('firewall-cmd');
  if (desc.includes('service') || desc.includes('systemctl')) keywords.push('systemctl', 'journalctl');
  if (desc.includes('selinux') || desc.includes('context')) keywords.push('semanage', 'restorecon');
  if (desc.includes('network') || desc.includes('interface')) keywords.push('nmcli');
  if (desc.includes('archive') || desc.includes('tar') || desc.includes('compress')) keywords.push('tar');
  
  if (keywords.length === 0) return fullSyntax;

  const matched = fullSyntax.filter(cmd => keywords.some(kw => cmd.includes(kw)));
  return matched.length > 0 ? matched : fullSyntax;
}

export default function LabDashboard() {
  const { 
    currentLabId, labData, objectives, resetLab, loadLab, completedLabs,
    showFullSyntax, setShowFullSyntax, revealedQuestions, revealQuestion, dynamicConcepts
  } = useLabStore();
  
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [showHintPanel, setShowHintPanel] = useState(false);

  if (!labData) return null;

  const completedCount = objectives.filter(o => o.completed).length;
  const allDone = completedCount === objectives.length;
  const currentStep = allDone ? -1 : objectives.findIndex(o => !o.completed);

  // Note: We deliberately do NOT hide the hint panel on currentStep change.
  // This allows the hint to "automatically advance" as the user completes objectives.

  const currentHint = currentStep >= 0 && labData.hints ? labData.hints[Math.min(currentStep, labData.hints.length - 1)] : null;
  const currentSyntax = currentStep >= 0 && labData.fullSyntax ? getRelevantSyntax(objectives[currentStep]?.description, labData.fullSyntax) : [];

  return (
    <div className="h-full bg-[#050505] text-gray-300 flex flex-col relative font-sans">

      {/* Lab header / selector trigger */}
      <div
        className="px-5 py-4 border-b border-[#1f1f1f] cursor-pointer hover:bg-[#0a0a0a] transition-colors select-none"
        onClick={() => setSelectorOpen(!selectorOpen)}
      >
        <div className="flex justify-between items-center mb-1.5">
          <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">{labData.category}</span>
          <div className="flex items-center gap-1.5">
            <span className={cn("text-[11px] font-semibold", DIFFICULTY_COLOR[labData.difficulty] || 'text-gray-400')}>
              {DIFFICULTY_LABEL[labData.difficulty] ?? `Level ${labData.difficulty}`}
            </span>
            <ChevronDown size={14} className={cn("text-gray-500 transition-transform duration-200", selectorOpen && 'rotate-180')} />
          </div>
        </div>
        <h2 className="text-base font-semibold text-gray-100 leading-snug truncate">{labData.title}</h2>
        <div className="text-[12px] text-gray-500 mt-1.5 font-medium">
          {completedCount} of {objectives.length} objectives completed
        </div>
      </div>

      {/* Lab selector dropdown */}
      {selectorOpen && (
        <div className="absolute top-[82px] left-0 right-0 z-10 bg-[#0a0a0a] border-b border-[#1f1f1f] shadow-2xl max-h-[60vh] overflow-y-auto">
          {Object.entries(LABS).map(([id, lab]) => {
            const isCompleted = completedLabs?.includes(id);
            const isCurrent = currentLabId === id;
            return (
              <div
                key={id}
                className={cn(
                  "px-5 py-3.5 border-b border-[#1f1f1f] cursor-pointer hover:bg-[#111] transition-colors",
                  isCurrent && 'bg-[#111] border-l-2 border-l-blue-500 pl-[18px]'
                )}
                onClick={() => { loadLab(id); setSelectorOpen(false); }}
              >
                <div className="flex justify-between items-center gap-2">
                  <span className={cn("font-medium text-[13px]", isCurrent ? 'text-gray-200' : 'text-gray-400')}>
                    {lab.title}
                  </span>
                  {isCompleted && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                </div>
                <div className="flex gap-2 text-[11px] text-gray-500 mt-1 font-medium">
                  <span>{lab.category}</span>
                  <span>·</span>
                  <span>{DIFFICULTY_LABEL[lab.difficulty] ?? `Lvl ${lab.difficulty}`}</span>
                  <span>·</span>
                  <span>~{lab.estimatedTime}m</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Lab body */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-7">

        {/* Scenario */}
        <section>
          <h3 className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-2.5">Scenario</h3>
          <p className="text-[13px] text-gray-300 leading-relaxed">
            {labData.scenario || labData.description}
          </p>
        </section>

        {/* Objectives */}
        <section>
          <h3 className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-2.5">Objectives</h3>
          <ul className="space-y-3">
            {objectives.map((obj, i) => (
              <li key={i} className="flex items-start gap-3 text-[13px]">
                {obj.completed ? (
                  <CheckCircle2 className="w-[18px] h-[18px] text-emerald-500 shrink-0" />
                ) : (
                  <Circle className="w-[18px] h-[18px] text-gray-600 shrink-0" />
                )}
                <span className={cn("leading-snug pt-[1px]", obj.completed ? "text-gray-500 line-through" : "text-gray-200")}>
                  {obj.description}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Dynamic Contextual Insights */}
        {dynamicConcepts && dynamicConcepts.length > 0 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
            {/* Live Operational Context */}
            <section>
              <h3 className="text-[11px] font-semibold text-blue-500 uppercase tracking-wide mb-2.5 flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                </span>
                Live Operational Context
              </h3>
              <div className="space-y-3">
                {dynamicConcepts.map((q: any, idx: number) => (
                  <div key={idx} className="bg-blue-500/10 rounded-md border border-blue-500/20 p-4">
                    <p className="text-[13px] text-blue-100 mb-2 font-semibold leading-relaxed">
                      {q.question}
                    </p>
                    <div className="text-[13px] text-blue-200/90 leading-relaxed">
                      {q.answer}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Jarvis Analogy (if exists) */}
            {dynamicConcepts.some((q: any) => q.analogy) && (
              <section>
                <h3 className="text-[11px] font-semibold text-amber-500 uppercase tracking-wide mb-2.5 flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                  </span>
                  JARVIS Analogy
                </h3>
                <div className="space-y-3">
                  {dynamicConcepts.filter((q: any) => q.analogy).map((q: any, idx: number) => (
                    <div key={idx} className="bg-amber-500/10 rounded-md border border-amber-500/20 p-4 relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-3 opacity-10">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-cpu"><rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/></svg>
                      </div>
                      <div className="text-[13px] text-amber-200/90 italic leading-relaxed relative z-10">
                        "{q.analogy}"
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* Adaptive Context-Aware Syntax */}
        {showFullSyntax && currentSyntax.length > 0 && !allDone && (
          <section className="animate-in fade-in duration-300">
            <h3 className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-2.5">Contextual Syntax Reference</h3>
            <div className="bg-[#0a0a0a] rounded-md p-3.5 space-y-1.5 border border-[#1f1f1f]">
              {currentSyntax.map((cmd: string, idx: number) => (
                <code key={idx} className="block text-[12px] font-mono text-gray-300 select-all">
                  {cmd}
                </code>
              ))}
            </div>
          </section>
        )}

        {/* Adaptive Hint */}
        {showHintPanel && currentHint && !allDone && (
          <section className="animate-in fade-in duration-300">
            <h3 className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-2.5">Current Objective Hint</h3>
            <div className="text-[13px] text-gray-300 bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-4 py-3 leading-relaxed flex items-start gap-2">
              <Lightbulb className="w-4 h-4 text-gray-500 shrink-0 mt-0.5" />
              <span>{currentHint}</span>
            </div>
          </section>
        )}

        {/* End of Lab Operational Review */}
        {allDone && labData.conceptQuestions && labData.conceptQuestions.length > 0 && (
          <section className="animate-in fade-in slide-in-from-bottom-4 duration-700 mt-8 pt-6 border-t border-[#1f1f1f]">
            <h3 className="text-[11px] font-bold text-emerald-500 uppercase tracking-widest mb-3">End-of-Lab Operational Review</h3>
            <p className="text-[12px] text-gray-400 mb-4">You have completed all objectives. Review these operational concepts to solidify your understanding.</p>
            <div className="space-y-3">
              {labData.conceptQuestions.map((q: any, idx: number) => {
                const revealed = revealedQuestions.includes(idx);
                return (
                  <div key={idx} className="bg-[#0a0a0a] rounded-md border border-[#1f1f1f] p-4">
                    <p className="text-[13px] text-gray-200 mb-3 font-medium leading-relaxed">
                      {q.question}
                    </p>
                    {revealed ? (
                      <div className="text-[13px] text-gray-400 leading-relaxed pt-3 border-t border-[#1f1f1f]">
                        {q.answer}
                      </div>
                    ) : (
                      <button
                        onClick={() => revealQuestion(idx)}
                        className="text-[12px] text-blue-400 hover:text-blue-300 font-medium transition-colors"
                      >
                        Reveal Answer
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Completion banner */}
        {allDone && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-md px-4 py-4 text-center mt-6">
            <p className="text-[13px] font-semibold text-emerald-400">Module Completed</p>
            <p className="text-[12px] text-emerald-500/70 mt-1">Select the next module from the dropdown.</p>
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="px-5 pb-5 pt-4 border-t border-[#1f1f1f] flex gap-3">
        <button
          onClick={() => setShowHintPanel(!showHintPanel)}
          disabled={allDone || !currentHint}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 hover:bg-[#111] disabled:opacity-40 disabled:cursor-not-allowed px-3 py-2.5 rounded-md transition-colors text-[12px] font-medium border",
            showHintPanel ? "bg-[#111] text-blue-400 border-blue-500/30" : "bg-[#0a0a0a] text-gray-300 border-[#1f1f1f]"
          )}
        >
          <Lightbulb className="w-4 h-4 text-gray-400" />
          Hint
        </button>
        <button
          onClick={() => setShowFullSyntax(!showFullSyntax)}
          disabled={allDone || currentSyntax.length === 0}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 hover:bg-[#111] disabled:opacity-40 disabled:cursor-not-allowed px-3 py-2.5 rounded-md transition-colors text-[12px] font-medium border",
            showFullSyntax ? "bg-[#111] text-blue-400 border-blue-500/30" : "bg-[#0a0a0a] text-gray-300 border-[#1f1f1f]"
          )}
        >
          <Code className="w-4 h-4 text-gray-400" />
          Syntax
        </button>
        <button
          onClick={resetLab}
          className="flex-1 flex items-center justify-center gap-2 bg-[#0a0a0a] hover:bg-[#111] text-gray-300 px-3 py-2.5 rounded-md transition-colors text-[12px] font-medium border border-[#1f1f1f]"
        >
          <RotateCcw className="w-4 h-4 text-gray-400" />
          Reset
        </button>
      </div>
    </div>
  );
}
