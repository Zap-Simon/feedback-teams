import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Teams route security middleware (allow health checks to pass through)
const teamsAuthMiddleware = (req: Request, res: Response, next: NextFunction) => {
  // Allow health check endpoints to bypass authentication
  if (req.path === '/health' || req.path === '/api/health') {
    return next();
  }
  
  // Allow Teams access through iframe embedding
  const userAgent = req.get('User-Agent') || '';
  const referer = req.get('Referer') || '';
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  // Check if request is from Teams context
  const isTeamsContext = 
    userAgent.includes('Teams') || 
    userAgent.includes('Microsoft') ||
    referer.includes('teams.microsoft.com') ||
    referer.includes('teams.live.com') ||
    req.query.teams === 'true' ||
    isDevelopment; // Allow all access in development mode

  // Only apply restrictions in production for Teams-specific routes
  if (req.path === '/' && req.query.teams === 'true' && !isDevelopment) {
    if (!isTeamsContext) {
      return res.status(403).json({ 
        error: 'Access denied. This URL is only accessible from Microsoft Teams.',
        code: 'TEAMS_ONLY_ACCESS'
      });
    }
  }
  
  next();
};

// Health check endpoints (must be before other middleware to work in both dev and production)
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

app.get('/api/health', (req, res) => {
  res.status(200).json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// Apply Teams authentication middleware
app.use(teamsAuthMiddleware);

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();
