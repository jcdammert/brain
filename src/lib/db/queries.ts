import { db } from "./index";
import { thoughts, thoughtFiles, thoughtTodos } from "./schema";
import { and, eq } from "drizzle-orm";
import type { ClientThought } from "@/lib/types";
import type { Size } from "@/lib/utils";

export async function getAllThoughts(userId: string): Promise<ClientThought[]> {
  const rows = await db.query.thoughts.findMany({
    where: eq(thoughts.userId, userId),
    with: { files: true, todos: true },
  });
  return rows.map((r) => ({
    id: r.id,
    text: r.text,
    note: r.note,
    x: r.x,
    y: r.y,
    color: r.color,
    size: r.size as Size,
    parentId: r.parentId,
    files: r.files.map((f) => ({ id: f.id, name: f.name, url: f.url })),
    todos: r.todos.map((t) => ({ id: t.id, text: t.text, done: t.done })),
  }));
}

export async function createThought(userId: string, input: Partial<ClientThought>) {
  const [row] = await db
    .insert(thoughts)
    .values({
      userId,
      text: input.text ?? "new thought",
      note: input.note ?? "",
      x: input.x ?? 0,
      y: input.y ?? 0,
      color: input.color ?? "#7BB89A",
      size: input.size ?? "sm",
      parentId: input.parentId ?? null,
    })
    .returning();
  return row;
}

export async function updateThought(userId: string, id: string, patch: Partial<ClientThought>) {
  const allowed: Record<string, unknown> = {};
  if (patch.text !== undefined) allowed.text = patch.text;
  if (patch.note !== undefined) allowed.note = patch.note;
  if (patch.x !== undefined) allowed.x = patch.x;
  if (patch.y !== undefined) allowed.y = patch.y;
  if (patch.color !== undefined) allowed.color = patch.color;
  if (patch.size !== undefined) allowed.size = patch.size;
  if (patch.parentId !== undefined) allowed.parentId = patch.parentId;
  allowed.updatedAt = new Date();

  await db
    .update(thoughts)
    .set(allowed)
    .where(and(eq(thoughts.id, id), eq(thoughts.userId, userId)));
}

export async function deleteThought(userId: string, id: string) {
  // Cascade is handled at the file/todo level. For child thoughts, we
  // delete them recursively in app code so we keep the userId check.
  const children = await db.query.thoughts.findMany({
    where: and(eq(thoughts.parentId, id), eq(thoughts.userId, userId)),
    columns: { id: true },
  });
  for (const c of children) await deleteThought(userId, c.id);
  await db.delete(thoughts).where(and(eq(thoughts.id, id), eq(thoughts.userId, userId)));
}

export async function addFile(userId: string, thoughtId: string, name: string, url: string) {
  const [parent] = await db
    .select({ id: thoughts.id })
    .from(thoughts)
    .where(and(eq(thoughts.id, thoughtId), eq(thoughts.userId, userId)))
    .limit(1);
  if (!parent) return null;
  const [row] = await db
    .insert(thoughtFiles)
    .values({ thoughtId, name, url })
    .returning();
  return row;
}

export async function deleteFile(userId: string, thoughtId: string, fileId: string) {
  const [parent] = await db
    .select({ id: thoughts.id })
    .from(thoughts)
    .where(and(eq(thoughts.id, thoughtId), eq(thoughts.userId, userId)))
    .limit(1);
  if (!parent) return;
  await db
    .delete(thoughtFiles)
    .where(and(eq(thoughtFiles.id, fileId), eq(thoughtFiles.thoughtId, thoughtId)));
}

export async function addTodo(userId: string, thoughtId: string, text: string) {
  const [parent] = await db
    .select({ id: thoughts.id })
    .from(thoughts)
    .where(and(eq(thoughts.id, thoughtId), eq(thoughts.userId, userId)))
    .limit(1);
  if (!parent) return null;
  const [row] = await db.insert(thoughtTodos).values({ thoughtId, text }).returning();
  return row;
}

export async function updateTodo(userId: string, thoughtId: string, todoId: string, patch: { text?: string; done?: boolean }) {
  const [parent] = await db
    .select({ id: thoughts.id })
    .from(thoughts)
    .where(and(eq(thoughts.id, thoughtId), eq(thoughts.userId, userId)))
    .limit(1);
  if (!parent) return;
  await db
    .update(thoughtTodos)
    .set(patch)
    .where(and(eq(thoughtTodos.id, todoId), eq(thoughtTodos.thoughtId, thoughtId)));
}

export async function deleteTodo(userId: string, thoughtId: string, todoId: string) {
  const [parent] = await db
    .select({ id: thoughts.id })
    .from(thoughts)
    .where(and(eq(thoughts.id, thoughtId), eq(thoughts.userId, userId)))
    .limit(1);
  if (!parent) return;
  await db
    .delete(thoughtTodos)
    .where(and(eq(thoughtTodos.id, todoId), eq(thoughtTodos.thoughtId, thoughtId)));
}
