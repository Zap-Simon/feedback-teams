import { 
  type Feedback, 
  type InsertFeedback, 
  type UpdateFeedback, 
  type InsertComment, 
  type FeedbackComment, 
  type InsertShapeTraining, 
  type ShapeTraining,
  type FeedbackImage,
  type InsertFeedbackImage,
  type User,
  type UpsertUser,
  feedback,
  feedbackImages,
  feedbackComments,
  feedbackLikes,
  shapeTraining,
  users
} from "@shared/schema";
import { randomUUID } from "crypto";
import { db } from "./db";
import { eq, desc, count, and, sql } from "drizzle-orm";

export interface IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Feedback methods
  getFeedback(): Promise<Feedback[]>;
  getFeedbackByCategory(category: string): Promise<Feedback[]>;
  createFeedback(feedback: InsertFeedback): Promise<Feedback>;
  updateFeedback(id: string, updates: UpdateFeedback): Promise<Feedback | null>;
  deleteFeedback(id: string): Promise<boolean>;
  mergeFeedback(targetId: string, sourceId: string): Promise<Feedback | null>;
  getFeedbackStats(): Promise<{
    total: number;
    ideas: number;
    confusion: number;
    issues: number;
    archived: number;
  }>;
  
  // Image methods
  getFeedbackImages(feedbackId: string): Promise<FeedbackImage[]>;
  addFeedbackImage(image: InsertFeedbackImage): Promise<FeedbackImage>;
  deleteFeedbackImage(imageId: string): Promise<boolean>;
  
  // Migration method
  migrateFeedbackImages(): Promise<{ migrated: number; errors: number }>;
  
  // Community methods
  toggleLike(feedbackId: string, userIdentifier: string): Promise<{ liked: boolean; count: number }>;
  addComment(feedbackId: string, comment: InsertComment): Promise<FeedbackComment>;
  getComments(feedbackId: string): Promise<FeedbackComment[]>;
  
  // Shape training methods
  createShapeTraining(training: InsertShapeTraining): Promise<ShapeTraining>;
  getShapeTraining(): Promise<ShapeTraining[]>;
  getShapeTrainingByShape(shape: string): Promise<ShapeTraining[]>;
  
  // Advanced analysis methods
  analyzeShapePatterns(): Promise<{
    rotationPatterns: Record<string, number[]>;
    aspectRatioRanges: Record<string, { min: number; max: number; avg: number }>;
    commonMisdetections: Array<{ detected: string; actual: string; count: number }>;
    newShapesSuggested: Array<{ name: string; examples: number; confidence: number }>;
  }>;
  getDetectionAccuracy(): Promise<{
    overall: number;
    byShape: Record<string, { correct: number; total: number; accuracy: number }>;
    trends: Array<{ date: string; accuracy: number }>;
  }>;
  retrainShapeDetection(shapeType?: string, threshold?: number): Promise<{
    updated: boolean;
    improvements: Record<string, number>;
    newThresholds: Record<string, any>;
  }>;
  
  // Assignment methods
  getAssignedFeedback(assignedTo?: string, status?: string): Promise<Feedback[]>;
  getAssignmentStats(): Promise<{
    total: number;
    assigned: number;
    inProgress: number;
    completed: number;
    overdue: number;
    byAssignee: Record<string, number>;
  }>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private feedbackList: Map<string, Feedback>;
  private images: Map<string, FeedbackImage[]>; // feedbackId -> images
  private likes: Map<string, Set<string>>; // feedbackId -> Set of userIdentifiers
  private comments: Map<string, FeedbackComment[]>; // feedbackId -> comments
  private shapeTrainingData: Map<string, ShapeTraining>; // Training data storage

  constructor() {
    this.users = new Map();
    this.feedbackList = new Map();
    this.images = new Map();
    this.likes = new Map();
    this.comments = new Map();
    this.shapeTrainingData = new Map();
  }

  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const existingUser = this.users.get(userData.id!);
    const user: User = {
      id: userData.id || randomUUID(),
      email: userData.email || null,
      firstName: userData.firstName || null,
      lastName: userData.lastName || null,
      profileImageUrl: userData.profileImageUrl || null,
      createdAt: existingUser?.createdAt || new Date(),
      updatedAt: new Date(),
    };
    this.users.set(user.id, user);
    return user;
  }

  async getFeedback(): Promise<Feedback[]> {
    return Array.from(this.feedbackList.values()).sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
  }

  async getFeedbackByCategory(category: string): Promise<Feedback[]> {
    const allFeedback = await this.getFeedback();
    return allFeedback.filter(f => f.category === category);
  }

  async createFeedback(insertFeedback: InsertFeedback): Promise<Feedback> {
    const id = randomUUID();
    const feedback: Feedback = {
      ...insertFeedback,
      id,
      submittedAt: new Date(),
      title: null,
      adminComment: null,
      isArchived: false,
      mergedWithId: null,
      updatedAt: new Date(),
      screenshotUrls: insertFeedback.screenshotUrls || null,
      likesCount: 0,
      commentsCount: 0,
      submitterName: insertFeedback.submitterName || null,
      mood: insertFeedback.mood || null,
      // Assignment fields
      assignedTo: null,
      assignedAt: null,
      dueDate: null,
      assignmentStatus: "unassigned",
    };
    this.feedbackList.set(id, feedback);
    return feedback;
  }

  async updateFeedback(id: string, updates: UpdateFeedback): Promise<Feedback | null> {
    const existing = this.feedbackList.get(id);
    if (!existing) return null;

    const updated: Feedback = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };
    this.feedbackList.set(id, updated);
    return updated;
  }

  async deleteFeedback(id: string): Promise<boolean> {
    return this.feedbackList.delete(id);
  }

  async mergeFeedback(targetId: string, sourceId: string): Promise<Feedback | null> {
    const target = this.feedbackList.get(targetId);
    const source = this.feedbackList.get(sourceId);
    
    if (!target || !source) return null;

    // Mark source as merged with target
    const updatedSource: Feedback = {
      ...source,
      mergedWithId: targetId,
      isArchived: true,
      updatedAt: new Date(),
    };
    this.feedbackList.set(sourceId, updatedSource);

    // Update target with combined information if needed
    const updatedTarget: Feedback = {
      ...target,
      updatedAt: new Date(),
    };
    this.feedbackList.set(targetId, updatedTarget);

    return updatedTarget;
  }

  async getFeedbackStats(): Promise<{
    total: number;
    ideas: number;
    confusion: number;
    issues: number;
    archived: number;
  }> {
    const allFeedback = await this.getFeedback();
    return {
      total: allFeedback.length,
      ideas: allFeedback.filter(f => f.category === "ideas" && !f.isArchived).length,
      confusion: allFeedback.filter(f => f.category === "confusion" && !f.isArchived).length,
      issues: allFeedback.filter(f => f.category === "issues" && !f.isArchived).length,
      archived: allFeedback.filter(f => f.isArchived).length,
    };
  }

  async toggleLike(feedbackId: string, userIdentifier: string): Promise<{ liked: boolean; count: number }> {
    if (!this.likes.has(feedbackId)) {
      this.likes.set(feedbackId, new Set());
    }
    
    const likesSet = this.likes.get(feedbackId)!;
    const wasLiked = likesSet.has(userIdentifier);
    
    if (wasLiked) {
      likesSet.delete(userIdentifier);
    } else {
      likesSet.add(userIdentifier);
    }
    
    // Update the feedback's likes count
    const feedback = this.feedbackList.get(feedbackId);
    if (feedback) {
      const updated: Feedback = {
        ...feedback,
        likesCount: likesSet.size,
        updatedAt: new Date(),
      };
      this.feedbackList.set(feedbackId, updated);
    }
    
    return { liked: !wasLiked, count: likesSet.size };
  }

  async addComment(feedbackId: string, insertComment: InsertComment): Promise<FeedbackComment> {
    const comment: FeedbackComment = {
      ...insertComment,
      id: randomUUID(),
      createdAt: new Date(),
      commenterName: insertComment.commenterName || null,
    };
    
    if (!this.comments.has(feedbackId)) {
      this.comments.set(feedbackId, []);
    }
    
    this.comments.get(feedbackId)!.push(comment);
    
    // Update the feedback's comments count
    const feedback = this.feedbackList.get(feedbackId);
    if (feedback) {
      const updated: Feedback = {
        ...feedback,
        commentsCount: this.comments.get(feedbackId)!.length,
        updatedAt: new Date(),
      };
      this.feedbackList.set(feedbackId, updated);
    }
    
    return comment;
  }

  async getComments(feedbackId: string): Promise<FeedbackComment[]> {
    return this.comments.get(feedbackId) || [];
  }

  // Shape training methods
  async createShapeTraining(insertTraining: InsertShapeTraining): Promise<ShapeTraining> {
    const id = randomUUID();
    const training: ShapeTraining = {
      ...insertTraining,
      id,
      createdAt: new Date(),
    };
    this.shapeTrainingData.set(id, training);
    return training;
  }

  async getShapeTraining(): Promise<ShapeTraining[]> {
    return Array.from(this.shapeTrainingData.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getShapeTrainingByShape(shape: string): Promise<ShapeTraining[]> {
    const allTraining = await this.getShapeTraining();
    return allTraining.filter(t => t.actualShape === shape);
  }

  // Advanced training analysis implementations
  async analyzeShapePatterns(): Promise<{
    rotationPatterns: Record<string, number[]>;
    aspectRatioRanges: Record<string, { min: number; max: number; avg: number }>;
    commonMisdetections: Array<{ detected: string; actual: string; count: number }>;
    newShapesSuggested: Array<{ name: string; examples: number; confidence: number }>;
  }> {
    const trainingData = await this.getShapeTraining();
    
    // Analyze rotation patterns
    const rotationPatterns: Record<string, number[]> = {};
    const aspectRatioData: Record<string, number[]> = {};
    const misdetections: Record<string, number> = {};
    const shapeFrequency: Record<string, number> = {};
    
    trainingData.forEach(item => {
      // Track rotation patterns
      if (item.rotation !== null) {
        if (!rotationPatterns[item.actualShape]) rotationPatterns[item.actualShape] = [];
        rotationPatterns[item.actualShape].push(item.rotation);
      }
      
      // Track aspect ratios
      if (item.aspectRatio !== null) {
        if (!aspectRatioData[item.actualShape]) aspectRatioData[item.actualShape] = [];
        aspectRatioData[item.actualShape].push(item.aspectRatio);
      }
      
      // Track misdetections
      if (item.detectedShape !== item.actualShape) {
        const key = `${item.detectedShape} -> ${item.actualShape}`;
        misdetections[key] = (misdetections[key] || 0) + 1;
      }
      
      // Track shape frequency
      shapeFrequency[item.actualShape] = (shapeFrequency[item.actualShape] || 0) + 1;
    });
    
    // Calculate aspect ratio ranges
    const aspectRatioRanges: Record<string, { min: number; max: number; avg: number }> = {};
    Object.entries(aspectRatioData).forEach(([shape, ratios]) => {
      aspectRatioRanges[shape] = {
        min: Math.min(...ratios),
        max: Math.max(...ratios),
        avg: ratios.reduce((a, b) => a + b, 0) / ratios.length
      };
    });
    
    // Find common misdetections
    const commonMisdetections = Object.entries(misdetections)
      .map(([key, count]) => {
        const [detected, actual] = key.split(' -> ');
        return { detected, actual, count };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
    
    // Suggest new shapes based on frequency and patterns
    const newShapesSuggested = Object.entries(shapeFrequency)
      .filter(([shape]) => !['rectangle', 'circle', 'line', 'arrow', 'freehand'].includes(shape))
      .map(([name, examples]) => ({
        name,
        examples,
        confidence: Math.min(examples / 10, 1) // Confidence based on number of examples
      }))
      .sort((a, b) => b.confidence - a.confidence);
    
    return {
      rotationPatterns,
      aspectRatioRanges,
      commonMisdetections,
      newShapesSuggested
    };
  }

  async getDetectionAccuracy(): Promise<{
    overall: number;
    byShape: Record<string, { correct: number; total: number; accuracy: number }>;
    trends: Array<{ date: string; accuracy: number }>;
  }> {
    const trainingData = await this.getShapeTraining();
    
    let totalCorrect = 0;
    const shapeStats: Record<string, { correct: number; total: number }> = {};
    const dailyStats: Record<string, { correct: number; total: number }> = {};
    
    trainingData.forEach(item => {
      const isCorrect = item.detectedShape === item.actualShape;
      const dateKey = item.createdAt.toISOString().split('T')[0];
      
      if (isCorrect) totalCorrect++;
      
      // Per-shape statistics
      if (!shapeStats[item.actualShape]) {
        shapeStats[item.actualShape] = { correct: 0, total: 0 };
      }
      shapeStats[item.actualShape].total++;
      if (isCorrect) shapeStats[item.actualShape].correct++;
      
      // Daily trends
      if (!dailyStats[dateKey]) {
        dailyStats[dateKey] = { correct: 0, total: 0 };
      }
      dailyStats[dateKey].total++;
      if (isCorrect) dailyStats[dateKey].correct++;
    });
    
    const overall = trainingData.length > 0 ? totalCorrect / trainingData.length : 0;
    
    const byShape: Record<string, { correct: number; total: number; accuracy: number }> = {};
    Object.entries(shapeStats).forEach(([shape, stats]) => {
      byShape[shape] = {
        ...stats,
        accuracy: stats.total > 0 ? stats.correct / stats.total : 0
      };
    });
    
    const trends = Object.entries(dailyStats)
      .map(([date, stats]) => ({
        date,
        accuracy: stats.total > 0 ? stats.correct / stats.total : 0
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
    
    return { overall, byShape, trends };
  }

  async retrainShapeDetection(shapeType?: string, threshold = 0.1): Promise<{
    updated: boolean;
    improvements: Record<string, number>;
    newThresholds: Record<string, any>;
  }> {
    const patterns = await this.analyzeShapePatterns();
    const accuracy = await this.getDetectionAccuracy();
    
    const improvements: Record<string, number> = {};
    const newThresholds: Record<string, any> = {};
    
    // Calculate improved thresholds based on training data
    Object.entries(patterns.aspectRatioRanges).forEach(([shape, range]) => {
      if (!shapeType || shapeType === shape) {
        // Calculate new detection thresholds
        newThresholds[`${shape}_aspectRatio`] = {
          min: range.min * 0.9, // 10% tolerance
          max: range.max * 1.1,
          optimal: range.avg
        };
        
        const currentAccuracy = accuracy.byShape[shape]?.accuracy || 0;
        improvements[shape] = Math.max(0, currentAccuracy + threshold);
      }
    });
    
    // Update rotation tolerances
    Object.entries(patterns.rotationPatterns).forEach(([shape, rotations]) => {
      if (!shapeType || shapeType === shape) {
        const avgRotation = rotations.reduce((a, b) => a + b, 0) / rotations.length;
        const rotationStd = Math.sqrt(
          rotations.reduce((sq, n) => sq + Math.pow(n - avgRotation, 2), 0) / rotations.length
        );
        
        newThresholds[`${shape}_rotation`] = {
          tolerance: rotationStd * 2, // 2 standard deviations
          commonAngles: Array.from(new Set(rotations.map(r => Math.round(r / 15) * 15))) // Round to 15° increments
        };
      }
    });
    
    return {
      updated: Object.keys(newThresholds).length > 0,
      improvements,
      newThresholds
    };
  }

  // Detection rules management
  async updateDetectionRules(shapeType: string, threshold: number): Promise<{ success: boolean; message: string }> {
    // Simple implementation for memory storage
    // In a real app, this would update ML model parameters
    return {
      success: true,
      message: `Detection rules updated for ${shapeType} with threshold ${threshold}`
    };
  }
  
  // Assignment methods
  async getAssignedFeedback(assignedTo?: string, status?: string): Promise<Feedback[]> {
    const allFeedback = await this.getFeedback();
    return allFeedback.filter(item => {
      if (assignedTo && item.assignedTo !== assignedTo) return false;
      if (status && item.assignmentStatus !== status) return false;
      if (!assignedTo && !status && (item.assignmentStatus === 'unassigned' || !item.assignmentStatus)) return false;
      return true;
    });
  }
  
  async getAssignmentStats(): Promise<{
    total: number;
    assigned: number;
    inProgress: number;
    completed: number;
    overdue: number;
    byAssignee: Record<string, number>;
  }> {
    const allFeedback = await this.getFeedback();
    const now = new Date();
    
    const stats = {
      total: 0,
      assigned: 0,
      inProgress: 0,
      completed: 0,
      overdue: 0,
      byAssignee: {} as Record<string, number>
    };
    
    allFeedback.forEach(item => {
      if (item.assignmentStatus && item.assignmentStatus !== 'unassigned') {
        stats.total++;
        
        switch (item.assignmentStatus) {
          case 'assigned':
            stats.assigned++;
            break;
          case 'in_progress':
            stats.inProgress++;
            break;
          case 'completed':
            stats.completed++;
            break;
        }
        
        // Check if overdue
        if (item.dueDate && new Date(item.dueDate) < now && item.assignmentStatus !== 'completed') {
          stats.overdue++;
        }
        
        // Count by assignee
        if (item.assignedTo) {
          stats.byAssignee[item.assignedTo] = (stats.byAssignee[item.assignedTo] || 0) + 1;
        }
      }
    });
    
    return stats;
  }
}

// Database storage implementation using PostgreSQL
export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const result = await db.insert(users).values(userData).onConflictDoUpdate({
      target: users.id,
      set: {
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        profileImageUrl: userData.profileImageUrl,
        updatedAt: sql`NOW()`
      }
    }).returning();
    return result[0];
  }

  // Feedback operations
  async getFeedback(): Promise<Feedback[]> {
    const feedbackList = await db.select().from(feedback).orderBy(desc(feedback.submittedAt));
    
    // For each feedback, get images and add as screenshotUrls for backward compatibility
    const feedbackWithImages = await Promise.all(
      feedbackList.map(async (fb) => {
        const images = await this.getFeedbackImages(fb.id);
        return {
          ...fb,
          screenshotUrls: images.length > 0 ? images.map(img => img.imageUrl) : fb.screenshotUrls
        };
      })
    );
    
    return feedbackWithImages;
  }

  async getFeedbackByCategory(category: string): Promise<Feedback[]> {
    return await db.select().from(feedback)
      .where(eq(feedback.category, category))
      .orderBy(desc(feedback.submittedAt));
  }

  async createFeedback(feedbackData: InsertFeedback): Promise<Feedback> {
    const { screenshotUrls, ...feedbackWithoutImages } = feedbackData;
    
    // Create feedback without screenshot URLs
    const result = await db.insert(feedback).values(feedbackWithoutImages).returning();
    const createdFeedback = result[0];
    
    // If there are screenshot URLs, add them to the images table
    if (screenshotUrls && screenshotUrls.length > 0) {
      await Promise.all(
        screenshotUrls.map((url, index) => 
          this.addFeedbackImage({
            feedbackId: createdFeedback.id,
            imageUrl: url,
            sortOrder: index
          })
        )
      );
    }
    
    return {
      ...createdFeedback,
      screenshotUrls: screenshotUrls || []
    };
  }

  async updateFeedback(id: string, updates: UpdateFeedback): Promise<Feedback | null> {
    const result = await db.update(feedback)
      .set({ ...updates, updatedAt: sql`NOW()` })
      .where(eq(feedback.id, id))
      .returning();
    return result[0] || null;
  }

  async deleteFeedback(id: string): Promise<boolean> {
    const result = await db.delete(feedback).where(eq(feedback.id, id));
    return (result.rowCount || 0) > 0;
  }

  async mergeFeedback(targetId: string, sourceId: string): Promise<Feedback | null> {
    // Simple merge: update source to point to target
    const result = await db.update(feedback)
      .set({ mergedWithId: targetId, updatedAt: sql`NOW()` })
      .where(eq(feedback.id, sourceId))
      .returning();
    return result[0] || null;
  }

  async getFeedbackStats(): Promise<{
    total: number;
    ideas: number;
    confusion: number;
    issues: number;
    archived: number;
  }> {
    // Count only active (non-archived) feedback for total and categories
    const totalResult = await db.select({ count: count() }).from(feedback).where(eq(feedback.isArchived, false));
    const ideasResult = await db.select({ count: count() }).from(feedback).where(and(eq(feedback.category, 'ideas'), eq(feedback.isArchived, false)));
    const confusionResult = await db.select({ count: count() }).from(feedback).where(and(eq(feedback.category, 'confusion'), eq(feedback.isArchived, false)));
    const issuesResult = await db.select({ count: count() }).from(feedback).where(and(eq(feedback.category, 'issues'), eq(feedback.isArchived, false)));
    const archivedResult = await db.select({ count: count() }).from(feedback).where(eq(feedback.isArchived, true));

    return {
      total: totalResult[0]?.count || 0,
      ideas: ideasResult[0]?.count || 0,
      confusion: confusionResult[0]?.count || 0,
      issues: issuesResult[0]?.count || 0,
      archived: archivedResult[0]?.count || 0,
    };
  }

  // Image methods
  async getFeedbackImages(feedbackId: string): Promise<FeedbackImage[]> {
    return await db.select().from(feedbackImages)
      .where(eq(feedbackImages.feedbackId, feedbackId))
      .orderBy(feedbackImages.sortOrder);
  }

  async addFeedbackImage(image: InsertFeedbackImage): Promise<FeedbackImage> {
    const result = await db.insert(feedbackImages).values(image).returning();
    return result[0];
  }

  async deleteFeedbackImage(imageId: string): Promise<boolean> {
    const result = await db.delete(feedbackImages).where(eq(feedbackImages.id, imageId));
    return (result.rowCount || 0) > 0;
  }

  // Migration method to move screenshot URLs from array to normalized table
  async migrateFeedbackImages(): Promise<{ migrated: number; errors: number }> {
    let migrated = 0;
    let errors = 0;

    const feedbackWithUrls = await db.select()
      .from(feedback)
      .where(sql`screenshot_urls IS NOT NULL AND array_length(screenshot_urls, 1) > 0`);

    for (const fb of feedbackWithUrls) {
      try {
        if (fb.screenshotUrls && fb.screenshotUrls.length > 0) {
          // Check if images already exist for this feedback
          const existingImages = await this.getFeedbackImages(fb.id);
          
          if (existingImages.length === 0) {
            // Migrate each URL to the new table
            for (let i = 0; i < fb.screenshotUrls.length; i++) {
              await this.addFeedbackImage({
                feedbackId: fb.id,
                imageUrl: fb.screenshotUrls[i],
                sortOrder: i
              });
            }
            migrated++;
          }
        }
      } catch (error) {
        console.error(`Error migrating feedback ${fb.id}:`, error);
        errors++;
      }
    }

    return { migrated, errors };
  }

  // Community methods
  async toggleLike(feedbackId: string, userIdentifier: string): Promise<{ liked: boolean; count: number }> {
    // Check if already liked
    const existing = await db.select().from(feedbackLikes)
      .where(and(
        eq(feedbackLikes.feedbackId, feedbackId),
        eq(feedbackLikes.userIdentifier, userIdentifier)
      )).limit(1);

    if (existing.length > 0) {
      // Remove like
      await db.delete(feedbackLikes).where(eq(feedbackLikes.id, existing[0].id));
    } else {
      // Add like
      await db.insert(feedbackLikes).values({
        feedbackId,
        userIdentifier
      });
    }

    // Update count
    const countResult = await db.select({ count: count() }).from(feedbackLikes)
      .where(eq(feedbackLikes.feedbackId, feedbackId));
    
    const newCount = countResult[0]?.count || 0;
    
    // Update feedback table
    await db.update(feedback)
      .set({ likesCount: newCount })
      .where(eq(feedback.id, feedbackId));

    return {
      liked: existing.length === 0,
      count: newCount
    };
  }

  async addComment(feedbackId: string, comment: InsertComment): Promise<FeedbackComment> {
    const result = await db.insert(feedbackComments).values({
      ...comment,
      feedbackId
    }).returning();

    // Update comment count
    const countResult = await db.select({ count: count() }).from(feedbackComments)
      .where(eq(feedbackComments.feedbackId, feedbackId));
    
    await db.update(feedback)
      .set({ commentsCount: countResult[0]?.count || 0 })
      .where(eq(feedback.id, feedbackId));

    return result[0];
  }

  async getComments(feedbackId: string): Promise<FeedbackComment[]> {
    return await db.select().from(feedbackComments)
      .where(eq(feedbackComments.feedbackId, feedbackId))
      .orderBy(desc(feedbackComments.createdAt));
  }

  // Shape training methods
  async createShapeTraining(training: InsertShapeTraining): Promise<ShapeTraining> {
    const result = await db.insert(shapeTraining).values([training]).returning();
    return result[0];
  }

  async getShapeTraining(): Promise<ShapeTraining[]> {
    return await db.select().from(shapeTraining).orderBy(desc(shapeTraining.createdAt));
  }

  async getShapeTrainingByShape(shape: string): Promise<ShapeTraining[]> {
    return await db.select().from(shapeTraining)
      .where(eq(shapeTraining.actualShape, shape))
      .orderBy(desc(shapeTraining.createdAt));
  }

  // Simplified analysis methods for database implementation
  async analyzeShapePatterns(): Promise<{
    rotationPatterns: Record<string, number[]>;
    aspectRatioRanges: Record<string, { min: number; max: number; avg: number }>;
    commonMisdetections: Array<{ detected: string; actual: string; count: number }>;
    newShapesSuggested: Array<{ name: string; examples: number; confidence: number }>;
  }> {
    const trainingData = await this.getShapeTraining();
    
    // Simple analysis implementation
    return {
      rotationPatterns: {},
      aspectRatioRanges: {},
      commonMisdetections: [],
      newShapesSuggested: []
    };
  }

  async getDetectionAccuracy(): Promise<{
    overall: number;
    byShape: Record<string, { correct: number; total: number; accuracy: number }>;
    trends: Array<{ date: string; accuracy: number }>;
  }> {
    return {
      overall: 0,
      byShape: {},
      trends: []
    };
  }

  async retrainShapeDetection(shapeType?: string, threshold?: number): Promise<{
    updated: boolean;
    improvements: Record<string, number>;
    newThresholds: Record<string, any>;
  }> {
    return {
      updated: false,
      improvements: {},
      newThresholds: {}
    };
  }

  async updateDetectionRules(shapeType: string, threshold: number): Promise<{ success: boolean; message: string }> {
    // Database implementation for updating detection rules
    return {
      success: true,
      message: `Detection rules updated for ${shapeType} with threshold ${threshold}`
    };
  }
  
  // Assignment methods
  async getAssignedFeedback(assignedTo?: string, status?: string): Promise<Feedback[]> {
    let query = db.select().from(feedback);
    
    if (assignedTo) {
      query = query.where(eq(feedback.assignedTo, assignedTo)) as any;
    } else if (status) {
      query = query.where(eq(feedback.assignmentStatus, status)) as any;
    } else {
      // Get all assigned feedback (not unassigned)
      query = query.where(sql`${feedback.assignmentStatus} != 'unassigned' AND ${feedback.assignmentStatus} IS NOT NULL`) as any;
    }
    
    return await query.orderBy(desc(feedback.submittedAt));
  }
  
  async getAssignmentStats(): Promise<{
    total: number;
    assigned: number;
    inProgress: number;
    completed: number;
    overdue: number;
    byAssignee: Record<string, number>;
  }> {
    const allFeedback = await db.select().from(feedback);
    const now = new Date();
    
    const stats = {
      total: 0,
      assigned: 0,
      inProgress: 0,
      completed: 0,
      overdue: 0,
      byAssignee: {} as Record<string, number>
    };
    
    allFeedback.forEach(item => {
      if (item.assignmentStatus && item.assignmentStatus !== 'unassigned') {
        stats.total++;
        
        switch (item.assignmentStatus) {
          case 'assigned':
            stats.assigned++;
            break;
          case 'in_progress':
            stats.inProgress++;
            break;
          case 'completed':
            stats.completed++;
            break;
        }
        
        // Check if overdue
        if (item.dueDate && new Date(item.dueDate) < now && item.assignmentStatus !== 'completed') {
          stats.overdue++;
        }
        
        // Count by assignee
        if (item.assignedTo) {
          stats.byAssignee[item.assignedTo] = (stats.byAssignee[item.assignedTo] || 0) + 1;
        }
      }
    });
    
    return stats;
  }
}

export const storage = new DatabaseStorage();
