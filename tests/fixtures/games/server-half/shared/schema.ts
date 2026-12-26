import { sql } from "drizzle-orm";
import { pgTable, text, integer, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
export const scores = pgTable("scores", { id: varchar("id").primaryKey().default(sql`gen_random_uuid()`), name: text("name").notNull(), score: integer("score").notNull() });
export const insertScoreSchema = createInsertSchema(scores).omit({ id: true });
export const settings = z.object({ level: z.number().min(1).max(3), name: z.string().optional() });
export type Score = typeof scores.$inferSelect;
export const DIFFICULTY = "hard";
