import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const feedback = pgTable("feedback", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  category: text("category").notNull(),
  message: text("message").notNull(),
  screenshotUrls: text("screenshot_urls").array(),
  mood: text("mood"), // Optional mood emoji for admin insights
  submittedAt: timestamp("submitted_at").defaultNow().notNull(),
});

export const insertFeedbackSchema = createInsertSchema(feedback).omit({
  id: true,
  submittedAt: true,
}).extend({
  category: z.enum(["ideas", "confusion", "issues"], {
    required_error: "Please select a feedback category",
  }),
  message: z.string().min(10, "Feedback must be at least 10 characters long"),
  screenshotUrls: z.array(z.string()).optional(),
  mood: z.string().optional(), // Optional mood emoji
});

export type InsertFeedback = z.infer<typeof insertFeedbackSchema>;
export type Feedback = typeof feedback.$inferSelect;
