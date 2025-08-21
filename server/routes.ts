import type { Express } from "express";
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

export async function registerRoutes(app: Express): Promise<Server> {
  // Initialize Teams SSO if Azure credentials are available
  if (process.env.AZURE_CLIENT_ID && process.env.AZURE_CLIENT_SECRET && process.env.AZURE_TENANT_ID) {
    const teamsConfig = {
      clientId: process.env.AZURE_CLIENT_ID,
      clientSecret: process.env.AZURE_CLIENT_SECRET,
      tenantId: process.env.AZURE_TENANT_ID,
      applicationIdUri: process.env.AZURE_APPLICATION_ID_URI || `api://${process.env.TEAMS_DOMAIN}/feedback-platform`
    };
    
    initializeTeamsSSO(teamsConfig);
    setupTeamsAuth(app);
    console.log('Teams SSO initialized successfully');
  } else {
    console.log('Teams SSO not initialized - missing Azure credentials');
  }
  // Azure Auth routes
  app.get('/api/auth/user', authenticateToken, async (req: any, res) => {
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

  // Community routes
  app.post("/api/feedback/:id/like", async (req: any, res) => {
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

  app.post("/api/feedback/:id/comments", async (req: any, res) => {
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

  app.get("/api/feedback/:id/comments", async (req: any, res) => {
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

  // Admin API routes
  
  // Update feedback (admin only)
  app.patch("/api/feedback/:id", authenticateToken, async (req, res) => {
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
  app.delete("/api/feedback/:id", authenticateToken, async (req, res) => {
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
  app.post("/api/feedback/:targetId/merge/:sourceId", authenticateToken, async (req, res) => {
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

  // Shape training API routes
  app.post("/api/training/shapes", async (req, res) => {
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

  app.get("/api/training/shapes", async (req, res) => {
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
  app.get("/api/training/analysis/patterns", authenticateToken, async (req, res) => {
    try {
      const analysis = await storage.analyzeShapePatterns();
      res.json(analysis);
    } catch (error) {
      res.status(500).json({ message: "Failed to analyze patterns" });
    }
  });

  app.get("/api/training/analysis/accuracy", authenticateToken, async (req, res) => {
    try {
      const accuracy = await storage.getDetectionAccuracy();
      res.json(accuracy);
    } catch (error) {
      res.status(500).json({ message: "Failed to calculate accuracy" });
    }
  });

  app.post("/api/training/retrain", authenticateToken, async (req, res) => {
    try {
      const { shapeType, threshold } = req.body;
      const result = await storage.updateDetectionRules(shapeType, threshold);
      res.json(result);
    } catch (error) {
      res.status(500).json({ message: "Failed to update detection rules" });
    }
  });

  // Microsoft Teams Integration Routes
  // Teams Tab Route - serves Teams-optimized interface
  app.get('/teams', (req, res) => {
    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Collaborative Visual Feedback Platform - Teams</title>
        <script src="https://res.cdn.office.net/teams-js/2.0.0/js/MicrosoftTeams.min.js"></script>
        <style>
          body { 
            margin: 0; 
            padding: 0; 
            overflow: hidden; 
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          }
          iframe { 
            width: 100%; 
            height: 100vh; 
            border: none; 
          }
          .header { 
            background: #3B82F6; 
            color: white; 
            padding: 10px; 
            text-align: center; 
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          }
          .dark .header { 
            background: #1f2937; 
          }
          .loading {
            display: flex;
            align-items: center;
            justify-content: center;
            height: 50px;
            color: #666;
            font-size: 14px;
          }
          @media (max-width: 768px) {
            .header { padding: 8px; }
            .header h2 { margin: 0; font-size: 16px; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>Feedback Hub</h2>
        </div>
        <div class="loading">Loading Collaborative Visual Feedback Platform...</div>
        <iframe src="/" title="Feedback Platform" onload="document.querySelector('.loading').style.display='none'"></iframe>
        
        <script>
          microsoftTeams.app.initialize().then(() => {
            console.log('Teams SDK initialized successfully');
            
            microsoftTeams.app.getContext().then(context => {
              console.log('Teams context:', context);
              
              // Apply Teams theme
              if (context.app.theme === 'dark') {
                document.body.classList.add('dark');
              }
              
              // Update header with user context if available
              if (context.user?.displayName) {
                const header = document.querySelector('.header h2');
                header.textContent = \`Feedback Hub - Welcome \${context.user.displayName}\`;
              }
              
              // Pass Teams context to iframe
              const iframe = document.querySelector('iframe');
              iframe.onload = () => {
                try {
                  iframe.contentWindow.postMessage({
                    type: 'TEAMS_CONTEXT',
                    context: context
                  }, window.location.origin);
                } catch (e) {
                  console.log('Could not pass context to iframe:', e);
                }
              };
              
            }).catch(error => {
              console.error('Error getting Teams context:', error);
            });
            
          }).catch(error => {
            console.error('Teams SDK initialization failed:', error);
            // Fallback for non-Teams environments
            document.querySelector('.loading').textContent = 'Running in standalone mode';
          });
        </script>
      </body>
      </html>
    `);
  });

  // Teams configuration API endpoint
  app.get('/api/teams/config', (req, res) => {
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
  app.use((req, res, next) => {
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
