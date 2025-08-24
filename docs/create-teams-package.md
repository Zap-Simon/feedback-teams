# Microsoft Teams App Package Creation Guide

## Quick Package Creation (Manual)

Since automated ZIP creation requires system dependencies, here's the simple manual approach:

### Option 1: Using File Explorer/Finder
1. Navigate to the `teams/` directory
2. Select these 3 files:
   - `manifest.json`
   - `icon-color.png` 
   - `icon-outline.png`
3. Right-click → "Compress" or "Send to → Compressed folder"
4. Rename the ZIP file to `feedback-platform-teams-app.zip`

### Option 2: Using Replit Interface
1. In Replit, navigate to the `teams/` folder
2. Select all 3 files (manifest.json, icon-color.png, icon-outline.png)
3. Download them individually or use the file manager to create an archive

### Option 3: Command Line (if available)
```bash
cd teams
tar -czf ../feedback-platform-teams-app.tar.gz manifest.json icon-color.png icon-outline.png
# Teams also accepts .tar.gz files
```

## Files Ready for Packaging
✅ **teams/manifest.json** - Configured Teams app manifest
✅ **teams/icon-color.png** - 192x192 color icon (basic placeholder)
✅ **teams/icon-outline.png** - 32x32 outline icon (basic placeholder)

## Teams Integration Ready!

### Local Testing URLs
- **Teams Tab**: http://localhost:5000/teams
- **Config API**: http://localhost:5000/api/teams/config
- **Main App**: http://localhost:5000/

### Production Setup
1. **Update Domain**: Replace `your-domain.replit.app` in `teams/manifest.json` with your actual Replit domain
2. **Professional Icons**: Replace placeholder icons with branded designs
3. **Deploy**: Ensure your app is deployed and accessible via HTTPS

### Installing in Microsoft Teams
1. Open Microsoft Teams
2. Go to **Apps** in the left sidebar
3. Click **Upload a custom app**
4. Upload your ZIP/archive file
5. Click **Add** to install for personal use

### Features Included
- Full iframe integration with your feedback platform
- Teams SDK integration for context awareness
- Theme support (light/dark mode)
- Security headers configured for Teams embedding
- User context integration
- Mobile-responsive design

The Teams integration is now complete and ready for deployment!