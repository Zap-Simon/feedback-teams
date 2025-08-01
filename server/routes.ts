import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertFeedbackSchema } from "@shared/schema";
import { z } from "zod";
import {
  ObjectStorageService,
  ObjectNotFoundError,
} from "./objectStorage";

export async function registerRoutes(app: Express): Promise<Server> {
  // Get all feedback
  app.get("/api/feedback", async (req, res) => {
    try {
      const category = req.query.category as string;
      const feedback = category 
        ? await storage.getFeedbackByCategory(category)
        : await storage.getFeedback();
      res.json(feedback);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch feedback" });
    }
  });

  // Get feedback stats
  app.get("/api/feedback/stats", async (req, res) => {
    try {
      const stats = await storage.getFeedbackStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch feedback stats" });
    }
  });

  // Create new feedback
  app.post("/api/feedback", async (req, res) => {
    try {
      const validatedData = insertFeedbackSchema.parse(req.body);
      const feedback = await storage.createFeedback(validatedData);
      res.status(201).json(feedback);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ 
          message: "Validation error",
          errors: error.errors 
        });
      } else {
        res.status(500).json({ message: "Failed to create feedback" });
      }
    }
  });

  // Screenshot upload endpoints
  app.get("/objects/:objectPath(*)", async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(
        req.path,
      );
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error checking object access:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  app.post("/api/objects/upload", async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error('Error getting upload URL:', error);
      res.status(500).json({ error: 'Failed to get upload URL' });
    }
  });

  // Handle screenshot URL normalization
  app.post("/api/feedback/normalize-screenshot", async (req, res) => {
    try {
      const { screenshotUrl } = req.body;
      if (!screenshotUrl) {
        return res.json({ normalizedUrl: null });
      }
      
      const objectStorageService = new ObjectStorageService();
      const normalizedUrl = objectStorageService.normalizeObjectEntityPath(screenshotUrl);
      res.json({ normalizedUrl });
    } catch (error) {
      console.error('Error normalizing screenshot URL:', error);
      res.status(500).json({ error: 'Failed to normalize URL' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
