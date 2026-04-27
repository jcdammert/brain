"use client";

import { useEffect, useState } from "react";
import { FileText, Link as LinkIcon, Plus, Trash2, X, Check, Square } from "lucide-react";
import type { ClientThought } from "@/lib/types";
import { PALETTE, detectLinkKind } from "@/lib/utils";

type Props = {
  thought: ClientThought;
  onClose: () => void;
  onUpdate: (patch: Partial<ClientThought>) => void;
  onDelete: () => void;
  onAddFile: (name: string, url: string) => void;
  onDeleteFile: (fileId: string) => void;
  onAddTodo: (text: string) => void;
  onUpdateTodo: (todoId: string, patch: { text?: string; done?: boolean }) => void;
  onDeleteTodo: (todoId: string) => void;
};

export function DetailPanel(p: Props) {
  const { thought } = p;
  const [text, setText] = useState(thought.text);
  const [note, setNote] = useState(thought.note);
  const [newFileName, setNewFileName] = useState("");
  const [newFileUrl, setNewFileUrl] = useState("");
  const [newTodo, setNewTodo] = useState("");

  useEffect(() => {
    setText(thought.text);
    setNote(thought.note);
  }, [thought.id]);

  const saveText = () => {
    if (text.trim() && text !== thought.text) p.onUpdate({ text: text.trim() });
  };
  const saveNote = () => {
    if (note !== thought.note) p.onUpdate({ note });
  };
  const addFile = () => {
    if (!newFileUrl.trim()) return;
    p.onAddFile(newFileName.trim(), newFileUrl.trim());
    setNewFileName("");
    setNewFileUrl("");
  };
  const addTodo = () => {
    if (!newTodo.trim()) return;
    p.onAddTodo(newTodo.trim());
    setNewTodo("");
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex justify-end bg-[rgba(20,18,14,0.4)] backdrop-blur-md"
      onClick={p.onClose}
    >
      <div
        className="relative h-screen w-[400px] max-w-full overflow-y-auto bg-[#faf7f2] p-7 shadow-[-20px_0_60px_rgba(0,0,0,0.2)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute left-0 top-0 bottom-0 w-1" style={{ background: thought.color }} />

        <div className="mb-3.5 flex items-center justify-between">
          <div className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#999]">thought</div>
          <button onClick={p.onClose} className="flex rounded-lg border border-[#e5dfd3] bg-transparent p-1.5">
            <X size={14} />
          </button>
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={saveText}
          rows={2}
          className="mb-2 w-full resize-none border-0 border-b border-[#e5dfd3] bg-transparent pb-3 font-serif text-2xl font-medium leading-snug text-[#1a1a1a]"
        />

        <SectionLabel>color</SectionLabel>
        <div className="flex flex-wrap gap-1.5">
          {PALETTE.map((c) => (
            <button
              key={c}
              onClick={() => p.onUpdate({ color: c })}
              className="h-[26px] w-[26px] cursor-pointer rounded-full border-2 transition-transform"
              style={{
                background: c,
                borderColor: thought.color === c ? "#1a1a1a" : "transparent",
                transform: thought.color === c ? "scale(1.15)" : undefined,
              }}
            />
          ))}
        </div>

        <SectionLabel>size</SectionLabel>
        <div className="flex gap-1.5">
          {(["sm", "md", "lg"] as const).map((s) => (
            <button
              key={s}
              onClick={() => p.onUpdate({ size: s })}
              className={`flex-1 cursor-pointer rounded-lg border p-2 font-mono text-[11px] ${
                thought.size === s
                  ? "border-[#1a1a1a] bg-[#1a1a1a] text-white"
                  : "border-[#e5dfd3] bg-white text-[#888]"
              }`}
            >
              {s.toUpperCase()}
            </button>
          ))}
        </div>

        <SectionLabel>note</SectionLabel>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={saveNote}
          placeholder="any context, reminder, or detail..."
          rows={3}
          className="w-full resize-y rounded-[10px] border border-[#e5dfd3] bg-white px-3 py-2.5 text-[13px] leading-relaxed text-[#1a1a1a]"
        />

        <SectionLabel>
          <Check size={12} /> todos ({thought.todos.length})
        </SectionLabel>
        <div className="mb-2 flex flex-col gap-1">
          {thought.todos.map((t) => (
            <div key={t.id} className="flex items-center gap-2 py-1 text-[13px]">
              <button
                onClick={() => p.onUpdateTodo(t.id, { done: !t.done })}
                className="flex h-5 w-5 items-center justify-center text-[#888]"
              >
                {t.done ? <Check size={14} /> : <Square size={14} />}
              </button>
              <span className={`flex-1 ${t.done ? "text-[#aaa] line-through" : ""}`}>{t.text}</span>
              <button onClick={() => p.onDeleteTodo(t.id)} className="flex p-1 text-[#bbb]">
                <X size={11} />
              </button>
            </div>
          ))}
        </div>
        <div className="mb-2 flex gap-1.5">
          <input
            value={newTodo}
            onChange={(e) => setNewTodo(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addTodo()}
            placeholder="add a todo..."
            className="flex-1 rounded-lg border border-[#e5dfd3] bg-white px-3 py-2 text-[13px]"
          />
          <button
            onClick={addTodo}
            className="flex items-center rounded-lg bg-[#1a1a1a] px-3.5 text-white"
          >
            <Plus size={14} />
          </button>
        </div>

        <SectionLabel>
          <FileText size={12} /> links ({thought.files.length})
        </SectionLabel>
        <div className="mb-2 flex flex-col gap-1">
          {thought.files.map((f) => (
            <div key={f.id} className="flex items-center gap-2 border-b border-[#f0ebe2] py-1.5 text-[13px]">
              <LinkIcon size={11} />
              <a
                href={f.url}
                target="_blank"
                rel="noreferrer"
                className="flex-1 border-b border-dotted border-[#aaa] text-[#1a1a1a] no-underline"
              >
                {f.name}
              </a>
              <span className="font-mono text-[10px] text-[#bbb]">{detectLinkKind(f.url)}</span>
              <button onClick={() => p.onDeleteFile(f.id)} className="flex p-1 text-[#bbb]">
                <X size={11} />
              </button>
            </div>
          ))}
        </div>
        <input
          value={newFileName}
          onChange={(e) => setNewFileName(e.target.value)}
          placeholder="link name (optional)"
          className="mb-1.5 w-full rounded-lg border border-[#e5dfd3] bg-white px-3 py-2 text-[13px]"
        />
        <div className="mb-1.5 flex gap-1.5">
          <input
            value={newFileUrl}
            onChange={(e) => setNewFileUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addFile()}
            placeholder="paste any URL — Drive, Notion, etc"
            className="flex-1 rounded-lg border border-[#e5dfd3] bg-white px-3 py-2 text-[13px]"
          />
          <button
            onClick={addFile}
            className="flex items-center rounded-lg bg-[#1a1a1a] px-3.5 text-white"
          >
            <Plus size={14} />
          </button>
        </div>

        <button
          onClick={() => {
            if (confirm("Delete this thought and everything inside it?")) p.onDelete();
          }}
          className="mt-8 flex items-center gap-1.5 rounded-lg border border-[#e5dfd3] bg-transparent px-3.5 py-2 text-xs text-[#999]"
        >
          <Trash2 size={12} /> delete thought
        </button>
      </div>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-5 mb-2.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#888]">
      {children}
    </div>
  );
}
