# External Deployment Configurations

These files are for deploying outside of Replit (VPS, cloud servers, etc.):

## Files in this directory:
- `../Dockerfile` - Docker containerization
- `../ecosystem.config.js` - PM2 process management  
- `../nginx.conf` - Nginx web server configuration
- `../production.config.js` - General production settings

## Usage:
Only use these if deploying to your own servers or cloud platforms outside of Replit.

## For Replit Deployment:
Use the main `npm run build && npm start` commands with Replit's built-in deployment system instead.