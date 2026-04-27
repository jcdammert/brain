"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Brain,
  LayoutGrid,
  Link as LinkIcon,
  Locate,
  Maximize2,
  Plus,
  Search,
  Trash2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { UserButton } from "@clerk/nextjs";
import type { ClientThought } from "@/lib/types";
import { PALETTE, SIZES, getContrast, type Size } from "@/lib/utils";
import { useThoughts } from "@/lib/useThoughts";
import { DetailPanel } from "./DetailPanel";
import { OutlineView } from "./OutlineView";

const RADIUS = 240;

type View = { x: number; y: number; zoom: number };
type Drag = { id: string; offsetX: number; offsetY: number } | null;
type Pan = { startX: number; startY: number; viewX: number; viewY: number } | null;

function layoutChildren<T extends { id: string }>(children: T[]): (T & { x: number; y: number })[] {
  return children.map((c, i) => {
    const angle = (i / children.length) * Math.PI * 2 - Math.PI / 2;
    return { ...c, x: Math.cos(angle) * RADIUS, y: Math.sin(angle) * RADIUS };
  });
}

export function BrainCanvas() {
  const api = useThoughts();
  const { thoughts, loaded } = api;

  const [view, setView] = useState<View>({ x: 0, y: 0, zoom: 1 });
  const [dragging, setDragging] = useState<Drag>(null);
  const [panning, setPanning] = useState<Pan>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [linking, setLinking] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [mode, setMode] = useState<"canvas" | "outline">("canvas");
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const canvasRef = useRef<HTMLDivElement>(null);

  const allThoughts = useMemo(() => Object.values(thoughts), [thoughts]);
  const focusedThought = focusedId ? thoughts[focusedId] ?? null : null;
  const visibleThoughts = useMemo(() => {
    if (focusedId) return layoutChildren(allThoughts.filter((t) => t.parentId === focusedId));
    return allThoughts.filter((t) => t.parentId === null).map((t) => ({ ...t }));
  }, [allThoughts, focusedId]);

  const editingThought = editing ? thoughts[editing] ?? null : null;

  const path = useMemo(() => {
    const out: ClientThought[] = [];
    let walker: ClientThought | null = focusedThought;
    while (walker) {
      out.unshift(walker);
      walker = walker.parentId ? thoughts[walker.parentId] ?? null : null;
    }
    return out;
  }, [focusedThought, thoughts]);

  const screenToWorld = useCallback(
    (sx: number, sy: number) => {
      if (!canvasRef.current) return { x: 0, y: 0 };
      const rect = canvasRef.current.getBoundingClientRect();
      return {
        x: (sx - rect.left - rect.width / 2 - view.x) / view.zoom,
        y: (sy - rect.top - rect.height / 2 - view.y) / view.zoom,
      };
    },
    [view],
  );

  const enterThought = useCallback((id: string) => {
    setFocusedId(id);
    setSelected(null);
    setView({ x: 0, y: 0, zoom: 1 });
  }, []);

  const exitFocus = useCallback(() => {
    if (!focusedThought) return;
    const parent = focusedThought.parentId;
    setFocusedId(parent ?? null);
    setSelected(null);
    setView({ x: 0, y: 0, zoom: 1 });
  }, [focusedThought]);

  const recenter = useCallback(() => setView({ x: 0, y: 0, zoom: 1 }), []);

  const addThoughtAt = useCallback(
    async (worldX: number, worldY: number, parentId: string | null) => {
      const id = await api.createThought({
        text: "new thought",
        x: parentId ? 0 : worldX,
        y: parentId ? 0 : worldY,
        color: PALETTE[Math.floor(Math.random() * 8)],
        size: "sm",
        parentId,
      });
      if (id) {
        setSelected(id);
        setTimeout(() => setEditing(id), 50);
      }
    },
    [api],
  );

  // Pan + drag global handlers
  useEffect(() => {
    if (!panning && !dragging) return;
    const onMove = (e: MouseEvent) => {
      if (panning) {
        setView((v) => ({
          ...v,
          x: panning.viewX + (e.clientX - panning.startX),
          y: panning.viewY + (e.clientY - panning.startY),
        }));
      }
      if (dragging && !focusedId) {
        const w = screenToWorld(e.clientX, e.clientY);
        api.updateThought(dragging.id, { x: w.x - dragging.offsetX, y: w.y - dragging.offsetY });
      }
    };
    const onUp = () => {
      setDragging(null);
      setPanning(null);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [panning, dragging, focusedId, api, screenToWorld]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const inField =
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement;
      if (e.code === "Space" && !inField) {
        setSpaceHeld(true);
        e.preventDefault();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "0") {
        e.preventDefault();
        recenter();
      }
      if (e.key === "Escape") {
        if (searchOpen) setSearchOpen(false);
        else if (editing) setEditing(null);
        else if (linking) setLinking(null);
        else if (focusedId) exitFocus();
      }
      if (!inField && e.key === "/") {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (!inField && (e.key === "n" || e.key === "N")) {
        e.preventDefault();
        const w = screenToWorld(window.innerWidth / 2, window.innerHeight / 2);
        addThoughtAt(w.x, w.y, focusedId);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") setSpaceHeld(false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [recenter, exitFocus, focusedId, addThoughtAt, screenToWorld, editing, linking, searchOpen]);

  const onCanvasMouseDown = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target !== canvasRef.current && !target.classList?.contains("brain-bg")) return;
    setSelected(null);
    setLinking(null);
    setPanning({ startX: e.clientX, startY: e.clientY, viewX: view.x, viewY: view.y });
  };

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 0.92 : 1.08;
    const newZoom = Math.max(0.2, Math.min(2.5, view.zoom * factor));
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const cx = e.clientX - rect.left - rect.width / 2;
    const cy = e.clientY - rect.top - rect.height / 2;
    const dx = (cx - view.x) * (newZoom / view.zoom - 1);
    const dy = (cy - view.y) * (newZoom / view.zoom - 1);
    setView({ x: view.x - dx, y: view.y - dy, zoom: newZoom });
  };

  const onBubbleMouseDown = (e: React.MouseEvent, t: ClientThought) => {
    e.stopPropagation();
    if (linking) {
      if (linking !== t.id) api.updateThought(linking, { parentId: t.id });
      setLinking(null);
      return;
    }
    setSelected(t.id);
    if (!focusedId) {
      const w = screenToWorld(e.clientX, e.clientY);
      setDragging({ id: t.id, offsetX: w.x - t.x, offsetY: w.y - t.y });
    }
  };

  const clickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onBubbleClick = (e: React.MouseEvent, t: ClientThought) => {
    e.stopPropagation();
    if (e.detail !== 1 || dragging) return;
    if (clickTimer.current) clearTimeout(clickTimer.current);
    clickTimer.current = setTimeout(() => {
      const childCount = allThoughts.filter((x) => x.parentId === t.id).length;
      if (childCount > 0 || focusedId !== t.id) enterThought(t.id);
    }, 220);
  };

  const onCanvasDoubleClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target !== canvasRef.current && !target.classList?.contains("brain-bg")) return;
    if (clickTimer.current) clearTimeout(clickTimer.current);
    const w = screenToWorld(e.clientX, e.clientY);
    addThoughtAt(w.x, w.y, focusedId);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#faf7f2] text-[#1a1a1a]">
      {/* Header */}
      <div className="pointer-events-none absolute top-4 left-5 right-5 z-10 flex items-center justify-between gap-3">
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-[#e5dfd3] bg-white/90 px-4 py-2.5 backdrop-blur-md">
          <Brain size={20} strokeWidth={1.5} />
          <span className="font-serif text-[18px] font-medium tracking-[0.18em]">BRAIN</span>
        </div>
        <div className="pointer-events-auto flex gap-1 rounded-full border border-[#e5dfd3] bg-white/90 p-1 backdrop-blur-md">
          <button
            onClick={() => setMode("canvas")}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] ${
              mode === "canvas" ? "bg-[#1a1a1a] text-white" : "bg-transparent text-[#888]"
            }`}
          >
            <Brain size={13} /> canvas
          </button>
          <button
            onClick={() => setMode("outline")}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] ${
              mode === "outline" ? "bg-[#1a1a1a] text-white" : "bg-transparent text-[#888]"
            }`}
          >
            <LayoutGrid size={13} /> outline
          </button>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          {mode === "canvas" && (
            <div className="hidden flex-col items-end gap-1 rounded-xl border border-[#e5dfd3] bg-white/70 px-3.5 py-2 text-[11px] text-[#888] backdrop-blur-md md:flex">
              <span><kbd>/</kbd> search · <kbd>n</kbd> new · <kbd>esc</kbd> back</span>
              <span><kbd>double-click</kbd> empty → new thought</span>
            </div>
          )}
          <div className="flex items-center rounded-full border border-[#e5dfd3] bg-white/90 px-2 py-1 backdrop-blur-md">
            <UserButton />
          </div>
        </div>
      </div>

      {!loaded && (
        <div className="absolute inset-0 z-50 grid place-items-center font-mono text-sm text-[#888]">
          loading…
        </div>
      )}

      {mode === "canvas" && (
        <>
          {focusedId && (
            <div className="absolute left-5 top-[76px] z-[9] flex items-center gap-1.5 rounded-xl border border-[#e5dfd3] bg-white/85 px-3 py-2 backdrop-blur-md">
              <button
                onClick={() => {
                  setFocusedId(null);
                  setView({ x: 0, y: 0, zoom: 1 });
                }}
                className="flex items-center gap-1 rounded px-2.5 py-1 text-[12px]"
              >
                <ArrowLeft size={13} /> brain
              </button>
              {path.map((p, i) => (
                <React.Fragment key={p.id}>
                  <span className="text-[12px] text-[#bbb]">/</span>
                  {i === path.length - 1 ? (
                    <span
                      className="rounded px-3 py-1 text-[12px] font-medium"
                      style={{ background: p.color, color: getContrast(p.color) }}
                    >
                      {p.text}
                    </span>
                  ) : (
                    <button
                      onClick={() => {
                        setFocusedId(p.id);
                        setView({ x: 0, y: 0, zoom: 1 });
                      }}
                      className="rounded px-2.5 py-1 text-[12px]"
                    >
                      {p.text}
                    </button>
                  )}
                </React.Fragment>
              ))}
            </div>
          )}

          <div
            ref={canvasRef}
            className="brain-bg absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_center,#faf7f2_0%,#ede5d3_100%)]"
            style={{ cursor: spaceHeld ? "grab" : panning ? "grabbing" : "grab" }}
            onMouseDown={onCanvasMouseDown}
            onDoubleClick={onCanvasDoubleClick}
            onWheel={onWheel}
          >
            <div
              className="brain-bg pointer-events-none absolute inset-0"
              style={{
                backgroundImage: "radial-gradient(circle, #c8bfa8 1px, transparent 1px)",
                backgroundPosition: `${view.x}px ${view.y}px`,
                backgroundSize: `${24 * view.zoom}px ${24 * view.zoom}px`,
              }}
            />

            <div
              className="brain-bg pointer-events-none absolute"
              style={{
                left: "50%",
                top: "50%",
                transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
                transformOrigin: "0 0",
                transition: dragging || panning ? "none" : "transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
              }}
            >
              {focusedThought && (
                <div
                  className="pointer-events-none absolute font-serif font-medium leading-snug"
                  style={{
                    left: -SIZES[focusedThought.size as Size].w / 2,
                    top: -SIZES[focusedThought.size as Size].minH / 2,
                    width: SIZES[focusedThought.size as Size].w,
                    minHeight: SIZES[focusedThought.size as Size].minH,
                    padding: SIZES[focusedThought.size as Size].pad,
                    fontSize: SIZES[focusedThought.size as Size].fs,
                    background: focusedThought.color,
                    color: getContrast(focusedThought.color),
                    borderRadius: 22,
                    opacity: 0.4,
                    boxShadow: `0 20px 60px ${focusedThought.color}55`,
                  }}
                >
                  {focusedThought.text}
                </div>
              )}

              {focusedId && focusedThought && (
                <svg className="pointer-events-none absolute left-0 top-0 overflow-visible">
                  {visibleThoughts.map((c) => (
                    <line
                      key={c.id}
                      x1={0}
                      y1={0}
                      x2={c.x}
                      y2={c.y}
                      stroke={focusedThought.color}
                      strokeWidth="2"
                      strokeOpacity="0.25"
                      strokeDasharray="4 4"
                    />
                  ))}
                </svg>
              )}

              <AnimatePresence>
                {visibleThoughts.map((t) => {
                  const sz = SIZES[t.size as Size];
                  const isSelected = selected === t.id;
                  const isLinkSource = linking === t.id;
                  const childCount = allThoughts.filter((x) => x.parentId === t.id).length;
                  return (
                    <motion.div
                      key={t.id}
                      layout
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.6 }}
                      transition={{ type: "spring", stiffness: 220, damping: 26 }}
                      onMouseDown={(e) => onBubbleMouseDown(e, t)}
                      onClick={(e) => onBubbleClick(e, t)}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        if (clickTimer.current) clearTimeout(clickTimer.current);
                        setEditing(t.id);
                      }}
                      className="thought-bubble pointer-events-auto absolute"
                      style={{
                        left: t.x - sz.w / 2,
                        top: t.y - sz.minH / 2,
                        width: sz.w,
                        minHeight: sz.minH,
                        padding: sz.pad,
                        fontSize: sz.fs,
                        background: t.color,
                        color: getContrast(t.color),
                        borderRadius: 22,
                        cursor: dragging?.id === t.id ? "grabbing" : "pointer",
                        boxShadow: isSelected
                          ? `0 0 0 3px ${t.color}, 0 0 0 5px #fff, 0 20px 50px rgba(0,0,0,0.25)`
                          : `0 10px 30px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.2)`,
                        outline: isLinkSource ? "2px dashed #1a1a1a" : "none",
                        outlineOffset: 4,
                      }}
                    >
                      <div
                        className="break-words font-serif font-medium leading-snug"
                        style={{ fontFamily: "var(--font-fraunces), serif" }}
                      >
                        {t.text}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2 font-mono text-[10px] opacity-85">
                        {childCount > 0 && <span>↳ {childCount}</span>}
                        {t.files.length > 0 && <span>📎 {t.files.length}</span>}
                        {t.todos.length > 0 && <span>☑ {t.todos.filter((x) => !x.done).length}/{t.todos.length}</span>}
                        {t.note && <span>···</span>}
                      </div>

                      {isSelected && (
                        <div
                          className="pointer-events-auto absolute -right-3.5 -top-3.5 flex gap-1"
                          onMouseDown={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditing(t.id);
                            }}
                            title="Open details"
                            className="flex h-[26px] w-[26px] items-center justify-center rounded-full border-2 border-white bg-[#1a1a1a] text-white shadow-md"
                          >
                            <Maximize2 size={11} />
                          </button>
                          {!focusedId && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setLinking(t.id);
                              }}
                              title="Link to parent"
                              className="flex h-[26px] w-[26px] items-center justify-center rounded-full border-2 border-white bg-[#1a1a1a] text-white shadow-md"
                            >
                              <LinkIcon size={11} />
                            </button>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              api.deleteThought(t.id);
                              setSelected(null);
                            }}
                            title="Delete"
                            className="flex h-[26px] w-[26px] items-center justify-center rounded-full border-2 border-white bg-[#1a1a1a] text-white shadow-md"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {focusedId && visibleThoughts.length === 0 && (
                <div className="pointer-events-none absolute left-[-120px] top-[100px] w-[240px] text-center text-[13px] text-[#888]">
                  no sub-thoughts yet — double-click anywhere to add one
                </div>
              )}

              {!focusedId && allThoughts.length === 0 && loaded && (
                <div className="pointer-events-none absolute left-[-180px] top-[-30px] w-[360px] text-center font-mono text-[13px] text-[#888]">
                  empty brain. double-click anywhere or press <kbd>n</kbd> to start.
                </div>
              )}
            </div>

            {/* View controls */}
            <div className="absolute bottom-6 left-5 z-10 flex flex-col gap-1 rounded-xl border border-[#e5dfd3] bg-white/90 p-1.5 backdrop-blur-md">
              <button
                onClick={() => setView((v) => ({ ...v, zoom: Math.min(2.5, v.zoom * 1.2) }))}
                title="Zoom in"
                className="flex h-8 w-8 items-center justify-center rounded-lg"
              >
                <ZoomIn size={14} />
              </button>
              <button
                onClick={() => setView((v) => ({ ...v, zoom: Math.max(0.2, v.zoom * 0.83) }))}
                title="Zoom out"
                className="flex h-8 w-8 items-center justify-center rounded-lg"
              >
                <ZoomOut size={14} />
              </button>
              <button
                onClick={recenter}
                title="Recenter (cmd+0)"
                className="flex h-8 w-8 items-center justify-center rounded-lg"
              >
                <Locate size={14} />
              </button>
              <div className="py-1 text-center font-mono text-[9px] text-[#999]">
                {Math.round(view.zoom * 100)}%
              </div>
            </div>

            <button
              onClick={() => setSearchOpen(true)}
              className="absolute bottom-6 left-[78px] z-10 flex h-10 items-center gap-2 rounded-full border border-[#e5dfd3] bg-white/90 px-4 backdrop-blur-md"
              title="Search (/)"
            >
              <Search size={14} /> <span className="text-[12px] text-[#888]">search</span>
            </button>

            <button
              onClick={() => {
                const w = screenToWorld(window.innerWidth / 2, window.innerHeight / 2);
                addThoughtAt(w.x, w.y, focusedId);
              }}
              className="absolute bottom-6 right-5 z-10 flex items-center gap-2 rounded-full bg-[#1a1a1a] px-5 py-3 text-sm font-medium text-white shadow-[0_12px_30px_rgba(0,0,0,0.25)]"
            >
              <Plus size={20} />
              <span>{focusedId ? "sub-thought" : "thought"}</span>
            </button>

            {linking && (
              <div className="absolute left-1/2 top-20 z-10 -translate-x-1/2 rounded-full bg-[#1a1a1a] px-4 py-2.5 text-[13px] text-white shadow-[0_12px_30px_rgba(0,0,0,0.25)]">
                click another bubble to make this its child ·{" "}
                <button
                  onClick={() => setLinking(null)}
                  className="ml-1 rounded-full border border-white/30 bg-transparent px-2.5 py-0.5 text-xs text-white"
                >
                  cancel
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {mode === "outline" && (
        <OutlineView
          thoughts={thoughts}
          onJumpTo={(id) => {
            const t = thoughts[id];
            setMode("canvas");
            setFocusedId(t?.parentId ?? null);
            setTimeout(() => setEditing(id), 100);
          }}
        />
      )}

      {editingThought && (
        <DetailPanel
          thought={editingThought}
          onClose={() => setEditing(null)}
          onUpdate={(patch) => api.updateThought(editingThought.id, patch)}
          onDelete={() => {
            api.deleteThought(editingThought.id);
            setEditing(null);
          }}
          onAddFile={(name, url) => api.addFile(editingThought.id, name, url)}
          onDeleteFile={(fid) => api.deleteFile(editingThought.id, fid)}
          onAddTodo={(text) => api.addTodo(editingThought.id, text)}
          onUpdateTodo={(tid, patch) => api.updateTodo(editingThought.id, tid, patch)}
          onDeleteTodo={(tid) => api.deleteTodo(editingThought.id, tid)}
        />
      )}

      {searchOpen && (
        <SearchOverlay
          thoughts={allThoughts}
          q={searchQ}
          setQ={setSearchQ}
          onClose={() => setSearchOpen(false)}
          onPick={(t) => {
            setSearchOpen(false);
            setMode("canvas");
            setFocusedId(t.parentId ?? null);
            setTimeout(() => setEditing(t.id), 100);
          }}
        />
      )}
    </div>
  );
}

function SearchOverlay({
  thoughts,
  q,
  setQ,
  onClose,
  onPick,
}: {
  thoughts: ClientThought[];
  q: string;
  setQ: (v: string) => void;
  onClose: () => void;
  onPick: (t: ClientThought) => void;
}) {
  const results = q.trim()
    ? thoughts
        .filter(
          (t) =>
            t.text.toLowerCase().includes(q.toLowerCase()) ||
            t.note.toLowerCase().includes(q.toLowerCase()),
        )
        .slice(0, 30)
    : thoughts.slice(0, 30);
  return (
    <div className="fixed inset-0 z-[110] grid place-items-start bg-black/30 backdrop-blur-sm pt-[15vh]" onClick={onClose}>
      <div
        className="mx-auto w-[560px] max-w-[92vw] overflow-hidden rounded-2xl border border-[#e5dfd3] bg-white shadow-[0_30px_80px_rgba(0,0,0,0.3)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#f0ebe2] px-5 py-4">
          <Search size={16} />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="search thoughts and notes..."
            className="flex-1 bg-transparent text-[15px]"
          />
          <kbd>esc</kbd>
        </div>
        <div className="max-h-[50vh] overflow-y-auto">
          {results.length === 0 && (
            <div className="px-5 py-8 text-center font-mono text-[13px] text-[#888]">no results</div>
          )}
          {results.map((t) => (
            <button
              key={t.id}
              onClick={() => onPick(t)}
              className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-[#faf7f2]"
            >
              <div className="h-3 w-3 flex-shrink-0 rounded-full" style={{ background: t.color }} />
              <div className="flex-1 overflow-hidden">
                <div className="truncate font-serif text-[15px] font-medium">{t.text}</div>
                {t.note && <div className="truncate font-mono text-[11px] text-[#888]">{t.note}</div>}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
