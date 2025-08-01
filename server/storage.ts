import { type Feedback, type InsertFeedback } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<any | undefined>;
  getUserByUsername(username: string): Promise<any | undefined>;
  createUser(user: any): Promise<any>;
  
  // Feedback methods
  getFeedback(): Promise<Feedback[]>;
  getFeedbackByCategory(category: string): Promise<Feedback[]>;
  createFeedback(feedback: InsertFeedback): Promise<Feedback>;
  getFeedbackStats(): Promise<{
    total: number;
    ideas: number;
    confusion: number;
    issues: number;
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
    };
    this.feedbackList.set(id, feedback);
    return feedback;
  }

  async getFeedbackStats(): Promise<{
    total: number;
    ideas: number;
    confusion: number;
    issues: number;
  }> {
    const allFeedback = await this.getFeedback();
    return {
      total: allFeedback.length,
      ideas: allFeedback.filter(f => f.category === "ideas").length,
      confusion: allFeedback.filter(f => f.category === "confusion").length,
      issues: allFeedback.filter(f => f.category === "issues").length,
    };
  }
}

export const storage = new MemStorage();
