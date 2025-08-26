import type { Express, Response, NextFunction } from "express";
import { Request } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertFeedbackSchema, updateFeedbackSchema, insertCommentSchema, insertShapeTrainingSchema } from "@shared/schema";
import { z } from "zod";
import {
  ObjectStorageService,
  ObjectNotFoundError,
} from "./objectStorage";
import { authenticateToken } from "./auth/auth-middleware";
import { setupTeamsAuth, initializeTeamsSSO, validateTeamsContext } from "./teams-sso";
import multer from "multer";

// Extend Request type to include file property
interface RequestWithFile extends Request {
  file?: Express.Multer.File;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Teams integration uses existing Azure authentication - no additional SSO setup needed
  console.log('Teams integration ready - using existing Azure authentication');
  // Azure Auth routes
  app.get('/api/auth/user', authenticateToken, async (req: any, res: Response) => {
    try {
      // Return user info from Azure authentication
      res.json({
        id: req.user.id,
        name: req.user.displayName || req.user.name,
        email: req.user.mail || req.user.userPrincipalName,
        jobTitle: req.user.jobTitle,
        department: req.user.department
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Teams-only validation middleware - more permissive for production
  const validateTeamsOnly = (req: Request, res: Response, next: NextFunction) => {
    const userAgent = req.get('User-Agent') || '';
    const referer = req.get('Referer') || '';
    const origin = req.get('Origin') || '';
    const xFrameOptions = req.get('X-Frame-Options') || '';
    const secFetchSite = req.get('Sec-Fetch-Site') || '';
    const secFetchMode = req.get('Sec-Fetch-Mode') || '';
    
    // Development environment detection
    const isDevelopment = process.env.NODE_ENV === 'development' || 
                         req.get('host')?.includes('localhost') ||
                         req.get('host')?.includes('replit');
    
    console.log('Teams validation debug:', {
      userAgent: userAgent.substring(0, 100),
      referer,
      origin,
      secFetchSite,
      secFetchMode,
      host: req.get('host'),
      query: req.query,
      isDevelopment
    });
    
    // Check for genuine Teams environment indicators
    const isGenuineTeams = 
      // Teams user agent patterns
      (userAgent.includes('Teams/') && userAgent.includes('Microsoft')) ||
      // Teams iframe context
      (referer.includes('teams.microsoft.com') || referer.includes('teams.live.com')) ||
      // Teams origin validation
      (origin.includes('teams.microsoft.com') || origin.includes('teams.live.com')) ||
      // Teams-specific headers
      (secFetchSite === 'cross-origin' && secFetchMode === 'navigate' && userAgent.includes('Edge')) ||
      // More permissive Teams detection
      (userAgent.includes('Edge') && userAgent.includes('Microsoft')) ||
      (userAgent.includes('Chrome') && referer.includes('teams.microsoft.com'));

    // Additional security: check for iframe embedding from Teams
    const isEmbeddedInTeams = 
      req.get('Sec-Fetch-Dest') === 'iframe' ||
      req.get('Sec-Fetch-Mode') === 'navigate' ||
      xFrameOptions.includes('teams.microsoft.com');

    // Production domain with Teams parameter - allow for deployed app
    const isProductionTeamsAccess = 
      req.get('host')?.includes('glaziermate.tech') && req.query.teams === 'true';

    // Allow access if any of these conditions are met
    const shouldAllow = isDevelopment || isGenuineTeams || isEmbeddedInTeams || isProductionTeamsAccess;

    if (shouldAllow) {
      console.log('Teams access granted:', {
        reason: isDevelopment ? 'development' : 
               isGenuineTeams ? 'genuine-teams' :
               isEmbeddedInTeams ? 'embedded-teams' :
               isProductionTeamsAccess ? 'production-teams' : 'unknown'
      });
      return next();
    }

    console.log('Teams access denied:', {
      isGenuineTeams,
      isEmbeddedInTeams,
      isProductionTeamsAccess,
      isDevelopment
    });

    // Production security: reject if no valid context
    return res.status(403).json({
      success: false,
      error: 'Access denied. This resource is only available within Microsoft Teams.',
      code: 'TEAMS_ONLY_ACCESS'
    });
  };

  // Teams-specific middleware combining Teams validation with auth bypass
  const teamsSubmissionsAuth = (req: Request, res: Response, next: NextFunction) => {
    // First validate Teams context for Teams URLs
    if (req.query.teams === 'true' || req.path.includes('teams=true')) {
      return validateTeamsOnly(req, res, next);
    }
    
    // For non-Teams access, require standard authentication
    return authenticateToken(req, res, next);
  };

  // Get all feedback (protected by Teams or Azure auth)
  app.get("/api/feedback", teamsSubmissionsAuth, async (req: Request, res: Response) => {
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

  // Get feedback stats (protected by Teams or Azure auth)
  app.get("/api/feedback/stats", teamsSubmissionsAuth, async (req: Request, res: Response) => {
    try {
      const stats = await storage.getFeedbackStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch feedback stats" });
    }
  });

  // Create new feedback
  app.post("/api/feedback", async (req: Request, res: Response) => {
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

  // Community routes
  app.post("/api/feedback/:id/like", async (req: any, res: Response) => {
    try {
      const { id } = req.params;
      const userIdentifier = req.ip || req.session?.id || "anonymous";
      
      const result = await storage.toggleLike(id, userIdentifier);
      res.json(result);
    } catch (error) {
      console.error("Error toggling like:", error);
      res.status(500).json({ message: "Failed to toggle like" });
    }
  });

  app.post("/api/feedback/:id/comments", async (req: any, res: Response) => {
    try {
      const { id } = req.params;
      const validatedData = insertCommentSchema.parse({
        ...req.body,
        feedbackId: id,
        userIdentifier: req.ip || req.session?.id || "anonymous",
      });
      
      const comment = await storage.addComment(id, validatedData);
      res.status(201).json(comment);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ 
          message: "Validation error",
          errors: error.errors 
        });
      } else {
        console.error("Error adding comment:", error);
        res.status(500).json({ message: "Failed to add comment" });
      }
    }
  });

  app.get("/api/feedback/:id/comments", async (req: any, res: Response) => {
    try {
      const { id } = req.params;
      const comments = await storage.getComments(id);
      res.json(comments);
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).json({ message: "Failed to fetch comments" });
    }
  });

  // Screenshot upload endpoints
  app.get("/objects/:objectPath(*)", async (req: Request, res: Response) => {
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

  app.post("/api/objects/upload", async (req: Request, res: Response) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error('Error getting upload URL:', error);
      res.status(500).json({ error: 'Failed to get upload URL' });
    }
  });

  // Direct file upload endpoint  
  const upload = multer({ storage: multer.memoryStorage() });
  
  app.post("/api/upload", upload.single('file'), async (req: RequestWithFile, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file provided' });
      }
      
      const objectStorageService = new ObjectStorageService();
      const fileExtension = req.file.originalname.split('.').pop() || 'png';
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExtension}`;
      
      // Upload file to object storage using uploadObjectEntityFile method
      const objectFile = await objectStorageService.uploadObjectEntityFile(fileName, req.file.buffer);
      const fileUrl = `/objects/${objectFile.path}`;
      
      console.log('File uploaded successfully:', fileUrl);
      res.json({ url: fileUrl, path: objectFile.path });
    } catch (error) {
      console.error('Upload endpoint error:', error);
      res.status(500).json({ error: 'Failed to upload file to storage' });
    }
  });

  // Admin API routes
  
  // Update feedback (admin only)
  app.patch("/api/feedback/:id", authenticateToken, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const validatedData = updateFeedbackSchema.parse(req.body);
      const feedback = await storage.updateFeedback(id, validatedData);
      
      if (!feedback) {
        return res.status(404).json({ message: "Feedback not found" });
      }
      
      res.json(feedback);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ 
          message: "Validation error",
          errors: error.errors 
        });
      } else {
        res.status(500).json({ message: "Failed to update feedback" });
      }
    }
  });

  // Delete feedback (admin only)
  app.delete("/api/feedback/:id", authenticateToken, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteFeedback(id);
      
      if (!success) {
        return res.status(404).json({ message: "Feedback not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete feedback" });
    }
  });

  // Merge feedback (admin only)
  app.post("/api/feedback/:targetId/merge/:sourceId", authenticateToken, async (req: Request, res: Response) => {
    try {
      const { targetId, sourceId } = req.params;
      const feedback = await storage.mergeFeedback(targetId, sourceId);
      
      if (!feedback) {
        return res.status(404).json({ message: "One or both feedback items not found" });
      }
      
      res.json(feedback);
    } catch (error) {
      res.status(500).json({ message: "Failed to merge feedback" });
    }
  });

  // Assignment API routes (admin only)
  
  // Assign feedback to someone
  app.post("/api/feedback/:id/assign", authenticateToken, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { assignedTo, dueDate } = req.body;
      
      const updateData = {
        assignedTo,
        assignedAt: new Date(),
        dueDate: dueDate ? new Date(dueDate) : undefined,
        assignmentStatus: "assigned" as const
      };
      
      const feedback = await storage.updateFeedback(id, updateData);
      
      if (!feedback) {
        return res.status(404).json({ message: "Feedback not found" });
      }
      
      res.json(feedback);
    } catch (error) {
      console.error("Error assigning feedback:", error);
      res.status(500).json({ message: "Failed to assign feedback" });
    }
  });
  
  // Update assignment status
  app.patch("/api/feedback/:id/assignment", authenticateToken, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { assignmentStatus, dueDate } = req.body;
      
      const updateData: any = {};
      if (assignmentStatus) updateData.assignmentStatus = assignmentStatus;
      if (dueDate) updateData.dueDate = new Date(dueDate);
      
      const feedback = await storage.updateFeedback(id, updateData);
      
      if (!feedback) {
        return res.status(404).json({ message: "Feedback not found" });
      }
      
      res.json(feedback);
    } catch (error) {
      console.error("Error updating assignment:", error);
      res.status(500).json({ message: "Failed to update assignment" });
    }
  });
  
  // Get assigned feedback (filtered by assignee or status)
  app.get("/api/feedback/assigned", authenticateToken, async (req: Request, res: Response) => {
    try {
      const { assignedTo, status } = req.query;
      const feedback = await storage.getAssignedFeedback(assignedTo as string, status as string);
      res.json(feedback);
    } catch (error) {
      console.error("Error fetching assigned feedback:", error);
      res.status(500).json({ message: "Failed to fetch assigned feedback" });
    }
  });
  
  // Get assignment statistics
  app.get("/api/assignments/stats", authenticateToken, async (req: Request, res: Response) => {
    try {
      const stats = await storage.getAssignmentStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching assignment stats:", error);
      res.status(500).json({ message: "Failed to fetch assignment stats" });
    }
  });

  // Handle screenshot URL normalization
  app.post("/api/feedback/normalize-screenshot", async (req: Request, res: Response) => {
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

  // Shape training API routes
  app.post("/api/training/shapes", async (req: Request, res: Response) => {
    try {
      const validatedData = insertShapeTrainingSchema.parse(req.body);
      const training = await storage.createShapeTraining(validatedData);
      res.status(201).json(training);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ 
          message: "Validation error",
          errors: error.errors 
        });
      } else {
        res.status(500).json({ message: "Failed to save training data" });
      }
    }
  });

  app.get("/api/training/shapes", async (req: Request, res: Response) => {
    try {
      const shape = req.query.shape as string;
      const training = shape 
        ? await storage.getShapeTrainingByShape(shape)
        : await storage.getShapeTraining();
      res.json(training);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch training data" });
    }
  });

  // Advanced training analysis endpoints (admin only)
  app.get("/api/training/analysis/patterns", authenticateToken, async (req: Request, res: Response) => {
    try {
      const analysis = await storage.analyzeShapePatterns();
      res.json(analysis);
    } catch (error) {
      res.status(500).json({ message: "Failed to analyze patterns" });
    }
  });

  app.get("/api/training/analysis/accuracy", authenticateToken, async (req: Request, res: Response) => {
    try {
      const accuracy = await storage.getDetectionAccuracy();
      res.json(accuracy);
    } catch (error) {
      res.status(500).json({ message: "Failed to calculate accuracy" });
    }
  });

  app.post("/api/training/retrain", authenticateToken, async (req: Request, res: Response) => {
    try {
      const { shapeType, threshold } = req.body;
      const result = await storage.retrainShapeDetection(shapeType, threshold);
      res.json(result);
    } catch (error) {
      res.status(500).json({ message: "Failed to retrain detection" });
    }
  });

  // Database migration endpoint (admin only)
  app.post("/api/admin/migrate-images", authenticateToken, async (req: Request, res: Response) => {
    try {
      const result = await storage.migrateFeedbackImages();
      res.json({
        message: "Migration completed",
        migrated: result.migrated,
        errors: result.errors
      });
    } catch (error) {
      res.status(500).json({ message: "Migration failed", error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Microsoft Teams Integration Routes
  // Note: /teams route is handled by frontend routing - no server redirect needed

  // Teams configuration API endpoint
  app.get('/api/teams/config', (req: Request, res: Response) => {
    res.json({
      appName: 'Collaborative Visual Feedback Platform',
      shortName: 'Feedback Hub',
      version: '1.0.0',
      features: [
        'visual-feedback-collection',
        'intelligent-shape-recognition', 
        'screenshot-capabilities',
        'azure-authentication',
        'real-time-collaboration',
        'mobile-first-design',
        'responsive',
        'theme-aware',
        'context-integration'
      ],
      teamsSDK: '2.0.0',
      developer: 'Your Company',
      domain: 'your-domain.replit.app',
      authentication: 'azure-msal'
    });
  });

  // Security middleware for Teams iframe embedding (must be before other routes)
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path === '/teams') {
      res.setHeader('Content-Security-Policy', 
        "frame-ancestors 'self' teams.microsoft.com *.teams.microsoft.com *.office.com *.sharepoint.com"
      );
      res.setHeader('X-Frame-Options', 'ALLOWALL');
    }
    next();
  });

  const httpServer = createServer(app);
  return httpServer;
}
