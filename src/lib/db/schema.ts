import { pgTable, text, integer, timestamp, boolean, real, index } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createId } from "@/lib/id";

export const thoughts = pgTable(
  "thoughts",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    userId: text("user_id").notNull(),
    text: text("text").notNull().default("new thought"),
    note: text("note").notNull().default(""),
    x: real("x").notNull().default(0),
    y: real("y").notNull().default(0),
    color: text("color").notNull().default("#7BB89A"),
    size: text("size", { enum: ["sm", "md", "lg"] }).notNull().default("sm"),
    parentId: text("parent_id"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("thoughts_user_idx").on(t.userId),
    index("thoughts_parent_idx").on(t.parentId),
  ],
);

export const thoughtFiles = pgTable(
  "thought_files",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    thoughtId: text("thought_id")
      .notNull()
      .references(() => thoughts.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    url: text("url").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("files_thought_idx").on(t.thoughtId)],
);

export const thoughtTodos = pgTable(
  "thought_todos",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    thoughtId: text("thought_id")
      .notNull()
      .references(() => thoughts.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    done: boolean("done").notNull().default(false),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("todos_thought_idx").on(t.thoughtId)],
);

export const thoughtsRelations = relations(thoughts, ({ many, one }) => ({
  files: many(thoughtFiles),
  todos: many(thoughtTodos),
  parent: one(thoughts, { fields: [thoughts.parentId], references: [thoughts.id], relationName: "children" }),
  children: many(thoughts, { relationName: "children" }),
}));

export const thoughtFilesRelations = relations(thoughtFiles, ({ one }) => ({
  thought: one(thoughts, { fields: [thoughtFiles.thoughtId], references: [thoughts.id] }),
}));

export const thoughtTodosRelations = relations(thoughtTodos, ({ one }) => ({
  thought: one(thoughts, { fields: [thoughtTodos.thoughtId], references: [thoughts.id] }),
}));

export type Thought = typeof thoughts.$inferSelect;
export type NewThought = typeof thoughts.$inferInsert;
export type ThoughtFile = typeof thoughtFiles.$inferSelect;
export type ThoughtTodo = typeof thoughtTodos.$inferSelect;
