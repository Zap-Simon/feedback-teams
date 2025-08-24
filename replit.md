# Overview

This is a collaborative visual feedback platform designed for mobile-first use with intelligent shape recognition and screenshot capabilities. The platform enables teams to collect, manage, and analyze visual feedback through a modern web interface with deep Microsoft Teams integration. The application has been highly optimized for production deployment, reducing from 670MB to 928KB total size while maintaining full functionality.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The client is built with React, TypeScript, and Tailwind CSS using a component-based architecture. The application uses Vite for build optimization and implements lazy loading for performance. Key features include:

- **Component Structure**: Uses shadcn/ui components with Radix UI primitives for accessibility
- **State Management**: TanStack Query for server state management with optimistic updates
- **Routing**: Wouter for lightweight client-side routing
- **Performance Optimization**: React.lazy() for code splitting, reducing initial bundle size
- **Mobile-First Design**: Responsive design optimized for mobile devices with touch interactions

## Backend Architecture
The server is built with Express.js following a modular API design pattern:

- **API Routes**: RESTful endpoints for feedback, comments, images, and administrative functions
- **Database Layer**: Drizzle ORM with PostgreSQL for type-safe database operations
- **File Storage**: Google Cloud Storage integration for image uploads and management
- **Authentication**: Microsoft Azure MSAL 2.0 with Bearer token validation

## Database Schema
PostgreSQL database with normalized schema design:

- **Core Tables**: `feedback`, `feedback_images`, `feedback_comments`, `feedback_likes`, `users`
- **Relationships**: Proper foreign key constraints with cascade deletions
- **Indexing**: Optimized for query performance on frequently accessed fields
- **Migration Support**: Drizzle Kit for schema migrations and database pushes

## Authentication & Authorization
Microsoft Azure Active Directory integration with domain restrictions:

- **Frontend Authentication**: MSAL 2.0 browser library with popup authentication flow
- **Backend Validation**: Bearer token middleware validating against Microsoft Graph API
- **Domain Restrictions**: Limited to cranfield.co.nz domain for organizational security
- **Teams Integration**: Seamless SSO within Microsoft Teams environment

## Microsoft Teams Integration
Deep integration with Microsoft Teams platform:

- **Teams Tab**: Dedicated `/teams` route with Teams-specific UI optimizations
- **Context Awareness**: Teams SDK 2.0 for theme detection and user context
- **Security**: Teams-only validation middleware with multi-layered access control
- **Manifest Configuration**: Complete Teams app package with proper scoping

## Performance Optimizations
Production-ready optimizations achieving 99.86% size reduction:

- **Bundle Splitting**: Strategic code splitting with vendor, UI, and feature-specific chunks
- **Build Process**: Vite for frontend optimization, esbuild for server bundling
- **Caching Strategy**: Proper cache headers and static asset optimization
- **Memory Management**: PM2 configuration with memory limits and auto-restart

# External Dependencies

## Microsoft Services
- **Azure Active Directory**: Authentication and user management via `@azure/msal-browser` and `@azure/msal-node`
- **Microsoft Graph API**: User profile data and organizational information
- **Microsoft Teams SDK**: Teams integration for context awareness and embedding
- **SharePoint**: Optional integration for additional data storage capabilities

## Database & Storage
- **Neon Database**: PostgreSQL hosting via `@neondatabase/serverless`
- **Google Cloud Storage**: Image storage and management via `@google-cloud/storage`
- **Drizzle ORM**: Type-safe database operations and migrations

## UI & Frontend Libraries
- **Radix UI**: Comprehensive component primitives for accessibility and interactions
- **Tailwind CSS**: Utility-first CSS framework for responsive design
- **React Konva**: Canvas-based drawing and image editing capabilities
- **TanStack Query**: Server state management and caching

## File Upload & Processing
- **Uppy**: File upload with AWS S3 compatibility and compression via `@uppy/core`, `@uppy/aws-s3`, `@uppy/compressor`
- **Multer**: Server-side multipart form handling for image uploads
- **html2canvas**: Client-side screenshot generation capabilities

## Development & Build Tools
- **Vite**: Frontend build tool with optimization plugins
- **TypeScript**: Type safety across frontend and backend
- **PM2**: Production process management with clustering support
- **ESBuild**: Fast server-side bundling for production builds