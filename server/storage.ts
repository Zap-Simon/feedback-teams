import { type Feedback, type InsertFeedback, type UpdateFeedback, type InsertComment, type FeedbackComment, type InsertShapeTraining, type ShapeTraining } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<any | undefined>;
  getUserByUsername(username: string): Promise<any | undefined>;
  createUser(user: any): Promise<any>;
  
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
  
  // Community methods
  toggleLike(feedbackId: string, userIdentifier: string): Promise<{ liked: boolean; count: number }>;
  addComment(feedbackId: string, comment: InsertComment): Promise<FeedbackComment>;
  getComments(feedbackId: string): Promise<FeedbackComment[]>;
  
  // Shape training methods
  createShapeTraining(training: InsertShapeTraining): Promise<ShapeTraining>;
  getShapeTraining(): Promise<ShapeTraining[]>;
  getShapeTrainingByShape(shape: string): Promise<ShapeTraining[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, any>;
  private feedbackList: Map<string, Feedback>;
  private likes: Map<string, Set<string>>; // feedbackId -> Set of userIdentifiers
  private comments: Map<string, FeedbackComment[]>; // feedbackId -> comments
  private shapeTrainingData: Map<string, ShapeTraining>; // Training data storage

  constructor() {
    this.users = new Map();
    this.feedbackList = new Map();
    this.likes = new Map();
    this.comments = new Map();
    this.shapeTrainingData = new Map();
  }

  async getUser(id: string): Promise<any | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<any | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: any): Promise<any> {
    const id = randomUUID();
    const user: any = { ...insertUser, id };
    this.users.set(id, user);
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
}

export const storage = new MemStorage();
