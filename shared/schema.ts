import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const feedback = pgTable("feedback", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  category: text("category").notNull(),
  message: text("message").notNull(),
  screenshotUrls: text("screenshot_urls").array(),
  mood: text("mood"), // Optional mood emoji for admin insights
  submittedAt: timestamp("submitted_at").defaultNow().notNull(),
  
  // Admin fields
  title: text("title"), // Admin-assigned title
  adminComment: text("admin_comment"), // Admin notes/comments
  isArchived: boolean("is_archived").default(false), // Archive status
  mergedWithId: varchar("merged_with_id"), // Reference to another feedback if merged
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertFeedbackSchema = createInsertSchema(feedback).omit({
  id: true,
  submittedAt: true,
  title: true,
  adminComment: true,
  isArchived: true,
  mergedWithId: true,
  updatedAt: true,
}).extend({
  category: z.enum(["ideas", "confusion", "issues"], {
    required_error: "Please select a feedback category",
  }),
  message: z.string().min(10, "Feedback must be at least 10 characters long"),
  screenshotUrls: z.array(z.string()).optional(),
  mood: z.string().optional(), // Optional mood emoji
});

// Admin update schema for updating feedback
export const updateFeedbackSchema = z.object({
  title: z.string().optional(),
  adminComment: z.string().optional(),
  isArchived: z.boolean().optional(),
  mergedWithId: z.string().optional(),
});

export type InsertFeedback = z.infer<typeof insertFeedbackSchema>;
export type UpdateFeedback = z.infer<typeof updateFeedbackSchema>;
export type Feedback = typeof feedback.$inferSelect;
