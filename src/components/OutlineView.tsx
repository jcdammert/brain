"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { ClientThought } from "@/lib/types";

type Props = {
  thoughts: Record<string, ClientThought>;
  onJumpTo: (id: string) => void;
};

export function OutlineView({ thoughts, onJumpTo }: Props) {
  const all = Object.values(thoughts);
  const roots = all.filter((t) => t.parentId === null);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(roots.map((r) => r.id)));

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const renderNode = (t: ClientThought, depth = 0) => {
    const children = all.filter((x) => x.parentId === t.id);
    const isOpen = expanded.has(t.id);
    return (
      <div key={t.id}>
        <div
          className="flex cursor-default items-center gap-2.5 rounded-lg px-3 py-2.5"
          style={{ paddingLeft: 16 + depth * 28 }}
        >
          {children.length > 0 ? (
            <button
              onClick={() => toggle(t.id)}
              className="flex h-[22px] w-[22px] cursor-pointer items-center justify-center rounded text-[#888]"
            >
              {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
          ) : (
            <div className="w-[22px]" />
          )}
          <div className="h-3 w-3 flex-shrink-0 rounded-full" style={{ background: t.color }} />
          <span
            onClick={() => onJumpTo(t.id)}
            className="flex-1 cursor-pointer pr-2 font-serif text-[17px] font-medium"
          >
            {t.text}
          </span>
          <div className="font-mono text-[11px] text-[#999]">
            {children.length > 0 && <span>{children.length} sub</span>}
            {t.files.length > 0 && <span>{children.length > 0 ? " · " : ""}{t.files.length} 📎</span>}
          </div>
        </div>
        {t.note && isOpen && (
          <div
            className="pb-2 pr-4 text-xs italic leading-relaxed text-[#888]"
            style={{ paddingLeft: 16 + depth * 28 + 50 }}
          >
            {t.note}
          </div>
        )}
        {isOpen && children.map((c) => renderNode(c, depth + 1))}
      </div>
    );
  };

  return (
    <div className="absolute inset-0 overflow-y-auto bg-[radial-gradient(ellipse_at_top,#faf7f2_0%,#ede5d3_100%)] pt-20">
      <div className="mx-auto mb-8 mt-5 max-w-[720px] px-8">
        <h1 className="font-serif text-[38px] font-light tracking-tight">everything in your brain</h1>
        <p className="mt-2 font-mono text-[13px] text-[#888]">
          flat view of every thought and sub-thought — click anything to jump back to the canvas
        </p>
      </div>
      <div className="mx-auto mb-20 max-w-[720px] rounded-2xl border border-[#e5dfd3] bg-white px-4 py-5">
        {roots.length === 0 && (
          <div className="px-4 py-8 text-center font-mono text-[13px] text-[#888]">
            nothing yet. switch to canvas mode and double-click anywhere to start.
          </div>
        )}
        {roots.map((r) => renderNode(r))}
      </div>
    </div>
  );
}
