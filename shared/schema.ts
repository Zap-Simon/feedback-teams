import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, integer, json, real, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

export const feedback = pgTable("feedback", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  category: text("category").notNull(),
  message: text("message").notNull(),
  mood: text("mood"), // Optional mood emoji for admin insights
  submittedAt: timestamp("submitted_at").defaultNow().notNull(),
  submitterName: text("submitter_name"), // Optional name for field users
  
  // Admin fields
  title: text("title"), // Admin-assigned title
  adminComment: text("admin_comment"), // Admin notes/comments
  isArchived: boolean("is_archived").default(false), // Archive status
  mergedWithId: varchar("merged_with_id"), // Reference to another feedback if merged
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  
  // Community features
  likesCount: integer("likes_count").default(0).notNull(),
  commentsCount: integer("comments_count").default(0).notNull(),
  
  // Assignment fields
  assignedTo: text("assigned_to"), // Person/user assigned to handle this feedback
  assignedAt: timestamp("assigned_at"), // When assignment was made
  dueDate: timestamp("due_date"), // Expected completion date
  assignmentStatus: text("assignment_status").default("unassigned"), // unassigned, assigned, in_progress, completed
  
  // Keep temporarily for migration - will be removed after data migration
  screenshotUrls: text("screenshot_urls").array(),
});

export const feedbackImages = pgTable("feedback_images", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  feedbackId: varchar("feedback_id").notNull().references(() => feedback.id, { onDelete: "cascade" }),
  imageUrl: text("image_url").notNull(),
  originalFilename: text("original_filename"),
  fileSize: integer("file_size"), // in bytes
  mimeType: text("mime_type"),
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
  sortOrder: integer("sort_order").default(0), // for ordering multiple images
});

export const feedbackLikes = pgTable("feedback_likes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  feedbackId: varchar("feedback_id").notNull().references(() => feedback.id, { onDelete: "cascade" }),
  userIdentifier: text("user_identifier").notNull(), // Could be IP, session, or name
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const feedbackComments = pgTable("feedback_comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  feedbackId: varchar("feedback_id").notNull().references(() => feedback.id, { onDelete: "cascade" }),
  commenterName: text("commenter_name"), // Optional name
  comment: text("comment").notNull(),
  userIdentifier: text("user_identifier").notNull(), // Could be IP, session, or name
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Training data for machine learning shape recognition
export const shapeTraining = pgTable("shape_training", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  points: json("points").$type<number[]>().notNull(), // Drawing coordinates
  actualShape: text("actual_shape").notNull(), // User-specified shape: 'rectangle', 'circle', 'line', 'arrow', 'freehand'
  rotation: real("rotation"), // Rotation angle for rectangles/squares
  aspectRatio: real("aspect_ratio"), // Width/height ratio
  boundingBox: json("bounding_box").$type<{minX: number, maxX: number, minY: number, maxY: number}>().notNull(),
  detectedShape: text("detected_shape"), // What the system initially detected
  strokeWidth: real("stroke_width"), // Drawing thickness
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Session storage table.
// This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: json("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table.
// This table is mandatory for Replit Auth, don't drop it.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const feedbackRelations = relations(feedback, ({ many }) => ({
  likes: many(feedbackLikes),
  comments: many(feedbackComments),
  images: many(feedbackImages),
}));

export const feedbackImagesRelations = relations(feedbackImages, ({ one }) => ({
  feedback: one(feedback, {
    fields: [feedbackImages.feedbackId],
    references: [feedback.id],
  }),
}));

export const feedbackLikesRelations = relations(feedbackLikes, ({ one }) => ({
  feedback: one(feedback, {
    fields: [feedbackLikes.feedbackId],
    references: [feedback.id],
  }),
}));

export const feedbackCommentsRelations = relations(feedbackComments, ({ one }) => ({
  feedback: one(feedback, {
    fields: [feedbackComments.feedbackId],
    references: [feedback.id],
  }),
}));

export const insertFeedbackSchema = createInsertSchema(feedback).omit({
  id: true,
  submittedAt: true,
  title: true,
  adminComment: true,
  isArchived: true,
  mergedWithId: true,
  updatedAt: true,
  likesCount: true,
  commentsCount: true,
}).extend({
  category: z.enum(["ideas", "confusion", "issues"], {
    required_error: "Please select a feedback category",
  }),
  message: z.string().min(4, "Feedback must be at least 4 characters long"),
  mood: z.string().optional(), // Optional mood emoji
  submitterName: z.string().optional(), // Optional name for field users
  // Images will be handled separately through feedbackImages table
  screenshotUrls: z.array(z.string()).optional(), // Keep for backward compatibility during migration
});

export const insertFeedbackImageSchema = createInsertSchema(feedbackImages).omit({
  id: true,
  uploadedAt: true,
});

// Admin update schema for updating feedback
export const updateFeedbackSchema = z.object({
  title: z.string().optional(),
  adminComment: z.string().optional(),
  isArchived: z.boolean().optional(),
  mergedWithId: z.string().optional(),
  assignedTo: z.string().optional(),
  dueDate: z.string().transform((str) => str ? new Date(str) : undefined).optional(),
  assignmentStatus: z.enum(["unassigned", "assigned", "in_progress", "completed"]).optional(),
});

// Like schema
export const insertLikeSchema = createInsertSchema(feedbackLikes).omit({
  id: true,
  createdAt: true,
});

// Comment schema
export const insertCommentSchema = createInsertSchema(feedbackComments).omit({
  id: true,
  createdAt: true,
}).extend({
  comment: z.string().min(1, "Comment cannot be empty"),
  commenterName: z.string().optional(),
});

// Enhanced shape training with custom shapes
export const insertShapeTrainingSchema = createInsertSchema(shapeTraining).omit({
  id: true,
  createdAt: true,
}).extend({
  actualShape: z.string().min(1, "Shape type required"), // Allow any custom shape
});

export type InsertFeedback = z.infer<typeof insertFeedbackSchema>;
export type UpdateFeedback = z.infer<typeof updateFeedbackSchema>;
export type InsertFeedbackImage = z.infer<typeof insertFeedbackImageSchema>;
export type InsertLike = z.infer<typeof insertLikeSchema>;
export type InsertComment = z.infer<typeof insertCommentSchema>;
export type InsertShapeTraining = z.infer<typeof insertShapeTrainingSchema>;
export type Feedback = typeof feedback.$inferSelect;
export type FeedbackImage = typeof feedbackImages.$inferSelect;
export type FeedbackLike = typeof feedbackLikes.$inferSelect;
export type FeedbackComment = typeof feedbackComments.$inferSelect;
export type ShapeTraining = typeof shapeTraining.$inferSelect;

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
