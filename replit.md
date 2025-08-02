# AroFlo Field Feedback System

## Overview

A mobile-first feedback collection app for AroFlo field glaziers with anonymous submissions and admin dashboard. Built with React frontend and Express backend, featuring AroFlo's branding and advanced screenshot editing capabilities. The system allows glaziers to submit categorized feedback (ideas, confusion, issues) with optional screenshots through a mobile-optimized interface that includes a Snapchat-style fullscreen image editor with intelligent shape recognition and machine learning training capabilities, while administrators can view submissions and statistics through a desktop dashboard.

## Drawing System Technology
- **Core Technology**: Custom HTML5 Canvas implementation with TypeScript
- **Shape Recognition**: Mathematical algorithms for detecting lines, arrows, circles, and rectangles
- **Smart Features**: Automatic line connection, shape cleanup, and intelligent drawing assistance
- **Mobile Optimized**: Touch-friendly interface with fullscreen editing like Snapchat
- **No External Libraries**: Pure canvas-based drawing system with custom shape detection algorithms
- **Rule-Based Improvement**: Statistical analysis system to improve shape detection through user feedback collection
- **Correction Data Storage**: PostgreSQL database stores drawing coordinates, user corrections, and shape metadata  
- **Analytics Dashboard**: Statistical analysis system for pattern recognition, accuracy tracking, and threshold optimization
- **Custom Shape Support**: Dynamic creation of new shape types (triangles, diamonds, stars, hearts, etc.) based on user input
- **Intelligent Rule Updates**: Automated threshold adjustments and rotation pattern learning from accumulated correction data

## Mobile Photo Saving Architecture
- **Web Share API**: Primary method using navigator.share() for iOS 15+ and Android Chrome
- **Download Fallback**: Standard blob download with user instructions for manual photo library save
- **Platform Detection**: iOS vs Android specific messaging and instructions
- **Technical Limitation**: Web apps cannot directly save to camera roll (requires native app permissions)
- **User Experience**: Clear instructions provided for manual save-to-photos process

## User Preferences

Preferred communication style: Simple, everyday language.
Date format: New Zealand format (day/month/year) - e.g., 3/01/2025, 15:30

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Styling**: Tailwind CSS with shadcn/ui component library
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query for server state management
- **Forms**: React Hook Form with Zod validation
- **Build Tool**: Vite for development and production builds

### Backend Architecture
- **Runtime**: Node.js with Express framework
- **Language**: TypeScript with ES modules
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Validation**: Zod schemas for data validation
- **Storage**: Dual storage system - in-memory for development and PostgreSQL for production
- **Session Management**: Built-in session handling with connect-pg-simple

### Data Layer
- **Database**: PostgreSQL with Neon serverless integration
- **Schema**: Centralized schema definitions in shared directory
- **Migrations**: Drizzle Kit for database migrations
- **Models**: 
  - Feedback table with categories (ideas, confusion, issues), messages, optional screenshot URLs, and timestamps
  - Shape training table for machine learning data: drawing coordinates, actual vs detected shapes, rotation angles, aspect ratios

### API Design
- **REST Endpoints**: 
  - GET `/api/feedback` - Retrieve all feedback with optional category filtering
  - GET `/api/feedback/stats` - Get aggregated statistics
  - POST `/api/feedback` - Submit new feedback
  - POST `/api/training/shapes` - Submit shape correction data to improve detection rules
  - GET `/api/training/shapes` - Retrieve correction data with optional shape filtering
- **Error Handling**: Centralized error middleware with structured error responses
- **Validation**: Request validation using Zod schemas before database operations

### Development Setup
- **Hot Reload**: Vite dev server with HMR for frontend
- **TypeScript**: Strict type checking across frontend, backend, and shared code
- **Path Aliases**: Configured for clean imports (@/, @shared/, @assets/)
- **Environment**: Development/production environment detection

## External Dependencies

### Database & Infrastructure
- **Neon Database**: Serverless PostgreSQL hosting
- **Drizzle ORM**: Type-safe database operations with PostgreSQL adapter

### UI & Styling
- **Radix UI**: Headless component primitives for accessibility
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide React**: Icon library
- **shadcn/ui**: Pre-built component system

### Development Tools
- **Vite**: Build tool and dev server
- **TypeScript**: Type safety and development experience
- **ESBuild**: Production bundling for backend
- **PostCSS**: CSS processing pipeline

### Form & Data Management
- **React Hook Form**: Form state management
- **Zod**: Runtime type validation
- **TanStack Query**: Server state synchronization
- **date-fns**: Date manipulation utilities

### Replit Integration
- **Replit Plugins**: Cartographer for development mapping and runtime error overlay
- **Development Banner**: Replit branding for external access