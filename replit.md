# Feedback Collection Platform - Production Ready

## Overview
A mobile-first collaborative feedback collection platform designed for intelligent shape recognition and screenshot capabilities. The platform has been highly optimized for blazing-fast production deployment and includes seamless Microsoft Teams integration as a personal app tab for enhanced team collaboration. Its purpose is to streamline feedback collection, offering a robust and secure solution for enterprise environments. The project aims for broad adoption within organizations requiring efficient visual feedback tools.

## User Preferences
- Focus on production performance and blazing fast speeds
- Optimize for minimal bundle sizes and quick loading
- Maintain all functionality while maximizing efficiency

## System Architecture
The platform is built with a modern technology stack.
- **Frontend**: React, TypeScript, and Tailwind CSS, optimized with lazy loading for performance. It features a Snapchat-style interface with consistent tool sizing and placement, a universal status indicator, and mobile optimizations including dynamic viewport height support and fullscreen API integration. The comment interface is redesigned for always-visible comments with like functionality.
- **Backend**: Express.js with Drizzle ORM and PostgreSQL for robust data management.
- **Authentication**: Microsoft Azure MSAL 2.0 with Bearer token validation, supporting both browser and Microsoft Teams authentication flows.
- **Build & Deployment**: Vite for production optimizations, Docker for containerization, PM2 for process management, and Nginx for static asset caching and compression.
- **Database**: PostgreSQL with a normalized schema, including a separate `feedback_images` table for screenshots, ensuring data integrity and efficient querying.
- **Security**: Comprehensive server-side and frontend security measures, including strict Teams-only validation middleware, TeamsGuard component with multi-layered validation, and access control for sensitive data. Azure authentication ensures secure access to all protected routes.
- **Integration**: Deep integration with Microsoft Teams, providing a dedicated `/teams` route, Teams SDK 2.0 context awareness, and Azure SSO for seamless user experience within Teams.

## External Dependencies
- **Microsoft Azure**: For MSAL 2.0 authentication, including client-side and Node.js libraries (`@azure/msal-browser`, `@azure/msal-node`).
- **PostgreSQL**: As the primary database for persistent storage, managed via Drizzle ORM.
- **Microsoft Teams SDK 2.0**: For integrating the application within the Microsoft Teams environment, enabling features like context awareness and theme support.