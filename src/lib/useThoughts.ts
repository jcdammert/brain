"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ClientThought } from "./types";

type State = Record<string, ClientThought>;

export function useThoughts() {
  const [thoughts, setThoughts] = useState<State>({});
  const [loaded, setLoaded] = useState(false);
  const pendingPatches = useRef<Map<string, Partial<ClientThought>>>(new Map());
  const flushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetch("/api/thoughts")
      .then((r) => r.json())
      .then((data: { thoughts: ClientThought[] }) => {
        const map: State = {};
        for (const t of data.thoughts) map[t.id] = t;
        setThoughts(map);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, []);

  const flush = useCallback(() => {
    const patches = pendingPatches.current;
    pendingPatches.current = new Map();
    flushTimer.current = null;
    for (const [id, patch] of patches) {
      fetch(`/api/thoughts/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patch),
      }).catch(() => {});
    }
  }, []);

  const scheduleFlush = useCallback(() => {
    if (flushTimer.current) clearTimeout(flushTimer.current);
    flushTimer.current = setTimeout(flush, 400);
  }, [flush]);

  // Flush pending patches on unmount / page hide.
  useEffect(() => {
    const onHide = () => {
      if (flushTimer.current) {
        clearTimeout(flushTimer.current);
        flush();
      }
    };
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, [flush]);

  const updateThought = useCallback(
    (id: string, patch: Partial<ClientThought>) => {
      setThoughts((s) => {
        const cur = s[id];
        if (!cur) return s;
        return { ...s, [id]: { ...cur, ...patch } };
      });
      const prev = pendingPatches.current.get(id) ?? {};
      pendingPatches.current.set(id, { ...prev, ...patch });
      scheduleFlush();
    },
    [scheduleFlush],
  );

  const createThought = useCallback(
    async (input: Partial<ClientThought>): Promise<string | null> => {
      const res = await fetch("/api/thoughts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) return null;
      const { thought } = await res.json();
      const t: ClientThought = {
        id: thought.id,
        text: thought.text,
        note: thought.note,
        x: thought.x,
        y: thought.y,
        color: thought.color,
        size: thought.size,
        parentId: thought.parentId,
        files: [],
        todos: [],
      };
      setThoughts((s) => ({ ...s, [t.id]: t }));
      return t.id;
    },
    [],
  );

  const deleteThought = useCallback((id: string) => {
    setThoughts((s) => {
      const next = { ...s };
      const collect = (bid: string) => {
        if (!next[bid]) return;
        Object.values(next)
          .filter((x) => x.parentId === bid)
          .forEach((c) => collect(c.id));
        delete next[bid];
      };
      collect(id);
      return next;
    });
    fetch(`/api/thoughts/${id}`, { method: "DELETE" }).catch(() => {});
  }, []);

  const addFile = useCallback(async (thoughtId: string, name: string, url: string) => {
    const res = await fetch(`/api/thoughts/${thoughtId}/files`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, url }),
    });
    if (!res.ok) return;
    const { file } = await res.json();
    setThoughts((s) => {
      const cur = s[thoughtId];
      if (!cur) return s;
      return { ...s, [thoughtId]: { ...cur, files: [...cur.files, { id: file.id, name: file.name, url: file.url }] } };
    });
  }, []);

  const deleteFile = useCallback((thoughtId: string, fileId: string) => {
    setThoughts((s) => {
      const cur = s[thoughtId];
      if (!cur) return s;
      return { ...s, [thoughtId]: { ...cur, files: cur.files.filter((f) => f.id !== fileId) } };
    });
    fetch(`/api/thoughts/${thoughtId}/files/${fileId}`, { method: "DELETE" }).catch(() => {});
  }, []);

  const addTodo = useCallback(async (thoughtId: string, text: string) => {
    const res = await fetch(`/api/thoughts/${thoughtId}/todos`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) return;
    const { todo } = await res.json();
    setThoughts((s) => {
      const cur = s[thoughtId];
      if (!cur) return s;
      return { ...s, [thoughtId]: { ...cur, todos: [...cur.todos, { id: todo.id, text: todo.text, done: todo.done }] } };
    });
  }, []);

  const updateTodo = useCallback((thoughtId: string, todoId: string, patch: { text?: string; done?: boolean }) => {
    setThoughts((s) => {
      const cur = s[thoughtId];
      if (!cur) return s;
      return {
        ...s,
        [thoughtId]: { ...cur, todos: cur.todos.map((t) => (t.id === todoId ? { ...t, ...patch } : t)) },
      };
    });
    fetch(`/api/thoughts/${thoughtId}/todos/${todoId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(patch),
    }).catch(() => {});
  }, []);

  const deleteTodo = useCallback((thoughtId: string, todoId: string) => {
    setThoughts((s) => {
      const cur = s[thoughtId];
      if (!cur) return s;
      return { ...s, [thoughtId]: { ...cur, todos: cur.todos.filter((t) => t.id !== todoId) } };
    });
    fetch(`/api/thoughts/${thoughtId}/todos/${todoId}`, { method: "DELETE" }).catch(() => {});
  }, []);

  return {
    thoughts,
    loaded,
    updateThought,
    createThought,
    deleteThought,
    addFile,
    deleteFile,
    addTodo,
    updateTodo,
    deleteTodo,
  };
}
