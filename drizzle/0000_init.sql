CREATE TABLE "thought_files" (
	"id" text PRIMARY KEY NOT NULL,
	"thought_id" text NOT NULL,
	"name" text NOT NULL,
	"url" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "thought_todos" (
	"id" text PRIMARY KEY NOT NULL,
	"thought_id" text NOT NULL,
	"text" text NOT NULL,
	"done" boolean DEFAULT false NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "thoughts" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"text" text DEFAULT 'new thought' NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"x" real DEFAULT 0 NOT NULL,
	"y" real DEFAULT 0 NOT NULL,
	"color" text DEFAULT '#7BB89A' NOT NULL,
	"size" text DEFAULT 'sm' NOT NULL,
	"parent_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "thought_files" ADD CONSTRAINT "thought_files_thought_id_thoughts_id_fk" FOREIGN KEY ("thought_id") REFERENCES "public"."thoughts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "thought_todos" ADD CONSTRAINT "thought_todos_thought_id_thoughts_id_fk" FOREIGN KEY ("thought_id") REFERENCES "public"."thoughts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "files_thought_idx" ON "thought_files" USING btree ("thought_id");--> statement-breakpoint
CREATE INDEX "todos_thought_idx" ON "thought_todos" USING btree ("thought_id");--> statement-breakpoint
CREATE INDEX "thoughts_user_idx" ON "thoughts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "thoughts_parent_idx" ON "thoughts" USING btree ("parent_id");