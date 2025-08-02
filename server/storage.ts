import { type Feedback, type InsertFeedback, type UpdateFeedback } from "@shared/schema";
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
}

export class MemStorage implements IStorage {
  private users: Map<string, any>;
  private feedbackList: Map<string, Feedback>;

  constructor() {
    this.users = new Map();
    this.feedbackList = new Map();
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
}

export const storage = new MemStorage();
