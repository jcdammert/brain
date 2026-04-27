import type { Size } from "./utils";

export type ClientThought = {
  id: string;
  text: string;
  note: string;
  x: number;
  y: number;
  color: string;
  size: Size;
  parentId: string | null;
  files: ClientFile[];
  todos: ClientTodo[];
};

export type ClientFile = {
  id: string;
  name: string;
  url: string;
};

export type ClientTodo = {
  id: string;
  text: string;
  done: boolean;
};
