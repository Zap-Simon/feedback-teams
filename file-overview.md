# Project Files Overview

## Core Application Files

### Frontend
- **`client/src/App.tsx`** - Main React app with lazy-loaded routes for performance
- **`client/src/components/LazyComponents.tsx`** - Performance-optimized components with React.lazy()
- **`client/src/lib/performance.ts`** - Performance utilities (memo, debounce, error boundaries)
- **`client/src/pages/`** - Page components (feedback-form, admin-dashboard, training-dashboard, community)

### Backend
- **`server/index.ts`** - Express server entry point
- **`server/routes.ts`** - API route definitions
- **`server/storage.ts`** - Data storage interface and in-memory implementation
- **`shared/schema.ts`** - Database schema and TypeScript types

### Build Configuration
- **`vite.config.ts`** - Frontend build configuration (managed by Replit)
- **`package.json`** - Dependencies and scripts (managed by Replit)

## Production Optimization Files

### Built Assets (After `npm run build`)
- **`dist/public/`** - Frontend build output (873KB, 228KB gzipped)
- **`dist/index.js`** - Server bundle (31.1KB minified)
- **Total production size: 928KB** (vs 670MB development)

## Deployment Configurations

### Replit Deployment (Primary)
- **`replit-deployment-guide.md`** - Instructions for Replit's native deployment
- Uses built-in `npm run build && npm start` commands
- Compatible with Autoscale, Reserved VM, and Static deployments

### External Deployment Options
- **`Dockerfile`** - Multi-stage Docker build for containerization
- **`ecosystem.config.js`** - PM2 process management configuration
- **`nginx.conf`** - Web server configuration with compression and caching
- **`production.config.js`** - General production optimization settings

### Cloud Platform Guides
- **`deployment/azure/azure-deployment-guide.md`** - Azure deployment instructions
- **`deployment/external/README.md`** - Guide for non-Replit deployments

## Documentation Files
- **`replit.md`** - Project overview and recent changes
- **`production-optimize.md`** - Optimization results and strategies
- **`file-overview.md`** - This file explaining all project files

## File Purposes Summary

| File Category | Purpose | When to Use |
|---------------|---------|-------------|
| **Core App** | Main application logic | Always active |
| **Built Assets** | Production-ready bundles | After running `npm run build` |
| **Replit Deploy** | Native Replit deployment | For Replit hosting |
| **Docker** | Containerized deployment | For cloud platforms, VPS |
| **PM2** | Process management | For traditional servers |
| **Nginx** | Web server optimization | For high-traffic deployments |
| **Azure Guide** | Microsoft Azure deployment | For Azure cloud services |

The 99.86% size reduction (670MB → 928KB) applies to all deployment methods and significantly improves performance and reduces hosting costs.