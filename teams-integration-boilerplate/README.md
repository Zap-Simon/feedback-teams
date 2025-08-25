# Microsoft Teams Integration Boilerplate

## Overview
This directory contains a complete boilerplate for integrating any web application as a Microsoft Teams Tab. This template provides all the necessary files and documentation to quickly add Teams integration to your project.

## Boilerplate Structure

```
teams-integration-boilerplate/
├── manifest.json              # Teams app manifest template
├── icon-color.png            # Placeholder 192x192 color icon
├── icon-outline.png          # Placeholder 32x32 outline icon
├── color-icon.svg            # SVG template for color icon
├── outline-icon.svg          # SVG template for outline icon
├── create-icons.js           # Node.js script to create basic icons
├── create-icons.cjs          # CommonJS version for older Node
├── create-icons.html         # Browser-based icon creator
├── create-simple-icons.py    # Python script using PIL
├── package-teams-app.js      # Packaging script for Teams deployment
└── README.md                 # This documentation
```

## Quick Setup Guide

### 1. Copy Files to Your Project
```bash
# Copy all files to your project's teams/ directory
cp -r teams-integration-boilerplate/ your-project/teams/
cd your-project/teams/
```

### 2. Customize the Manifest
Edit `manifest.json` and replace these placeholders:

**Required Changes:**
- `{APP_NAME}` → Your application name
- `{APP_SHORT_NAME}` → Short name (max 30 chars)
- `{YOUR_DOMAIN}` → Your production domain
- `{COMPANY_NAME}` → Your company/developer name
- `{APP_ID}` → Unique app identifier
- `{PACKAGE_NAME}` → Unique package name (reverse domain format)

**Example:**
```json
{
  "id": "my-calculator-tab",
  "packageName": "com.mycompany.calculator",
  "developer": {
    "name": "My Company",
    "websiteUrl": "https://myapp.com"
  },
  "name": {
    "short": "MyCalc",
    "full": "My Calculator - Professional Tool"
  }
}
```

### 3. Create Professional Icons

**Option A: Use Icon Generation Scripts**
```bash
# Using Node.js
node create-icons.js

# Using Python (requires PIL)
python create-simple-icons.py

# Using browser (open in browser)
open create-icons.html
```

**Option B: Design Custom Icons**
- Color icon: 192×192 pixels, full-color PNG with your branding
- Outline icon: 32×32 pixels, monochrome PNG with transparent background

### 4. Add Server Routes
Add these routes to your Express server:

```javascript
// Teams integration route
app.get('/teams', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>${APP_NAME} - Teams</title>
      <script src="https://res.cdn.office.net/teams-js/2.0.0/js/MicrosoftTeams.min.js"></script>
      <style>
        body { margin: 0; padding: 0; overflow: hidden; }
        iframe { width: 100%; height: 100vh; border: none; }
        .header { background: #3B82F6; color: white; padding: 10px; text-align: center; }
        .dark .header { background: #1f2937; }
      </style>
    </head>
    <body>
      <div class="header">
        <h2>${APP_NAME}</h2>
      </div>
      <iframe src="/" title="${APP_NAME}"></iframe>
      
      <script>
        microsoftTeams.app.initialize().then(() => {
          microsoftTeams.app.getContext().then(context => {
            // Apply Teams theme
            if (context.app.theme === 'dark') {
              document.body.classList.add('dark');
            }
          });
        });
      </script>
    </body>
    </html>
  `);
});

// Teams configuration endpoint
app.get('/api/teams/config', (req, res) => {
  res.json({
    appName: '${APP_NAME}',
    version: '1.0.0',
    features: ['calculator', 'responsive', 'theme-aware'],
    teamsSDK: '2.0.0'
  });
});
```

### 5. Package and Deploy

**Create Teams App Package:**
```bash
node package-teams-app.js
```

**Upload to Teams:**
1. Zip all files in the teams/ directory
2. Go to Microsoft Teams → Apps → Upload a custom app
3. Upload the ZIP file
4. Install for your team or personal use

## Customization Options

### Theme Support
The boilerplate includes automatic theme switching:
```css
/* Light theme */
.header { background: #3B82F6; }

/* Dark theme */
.dark .header { background: #1f2937; }
```

### Icon Customization
Replace placeholder icons with your brand:
1. Design professional 192×192 color icon
2. Create 32×32 monochrome outline icon
3. Ensure proper transparency and sizing
4. Save as PNG format

### Manifest Customization
Key fields to update:
- **developer**: Company information
- **name**: App display names
- **description**: App descriptions
- **accentColor**: Brand color (hex)
- **validDomains**: Allowed domains
- **staticTabs**: Tab configuration

## Advanced Features

### User Context Access
```javascript
microsoftTeams.app.getContext().then(context => {
  console.log('User:', context.user.userPrincipalName);
  console.log('Team:', context.team?.displayName);
  console.log('Theme:', context.app.theme);
});
```

### Notifications
```javascript
// Success notification
microsoftTeams.app.notifySuccess();

// Failure notification  
microsoftTeams.app.notifyFailure({
  reason: microsoftTeams.app.FailedReason.Other,
  message: "Calculation failed"
});
```

### Deep Linking
```json
"staticTabs": [{
  "contentUrl": "https://yourapp.com/teams?feature=calculator",
  "websiteUrl": "https://yourapp.com/?utm_source=teams"
}]
```

## Security Configuration

### Content Security Policy
```javascript
app.use((req, res, next) => {
  if (req.path === '/teams') {
    res.setHeader('Content-Security-Policy', 
      "frame-ancestors 'self' teams.microsoft.com *.teams.microsoft.com"
    );
    res.setHeader('X-Frame-Options', 'ALLOWALL');
  }
  next();
});
```

### HTTPS Requirements
Teams requires HTTPS in production:
- Valid SSL certificate
- Secure domain configuration
- Proper CORS headers

## Testing Checklist

### Local Testing
- [ ] `/teams` route loads correctly
- [ ] Teams SDK initializes without errors
- [ ] Theme switching works (light/dark)
- [ ] Main app loads in iframe
- [ ] All features work within Teams context

### Production Testing
- [ ] HTTPS properly configured
- [ ] Icons display correctly in Teams
- [ ] App installs without errors
- [ ] Cross-platform compatibility (Web, Desktop, Mobile)
- [ ] Performance acceptable in Teams environment

## Production Deployment

### Requirements
- HTTPS-enabled domain
- Valid SSL certificate
- Teams-accessible endpoints
- Professional icon files
- Updated manifest with production URLs

### Deployment Steps
1. Update manifest.json with production domain
2. Replace placeholder icons with final designs
3. Deploy application with Teams routes
4. Test `/teams` endpoint accessibility
5. Create and distribute Teams app package
6. Submit to Teams App Store (optional)

## Troubleshooting

### Common Issues

**Icons not displaying**
- Verify PNG files are valid and correctly sized
- Check file names match manifest exactly
- Ensure proper image compression

**App fails to load in Teams**
- Confirm HTTPS is properly configured
- Check Content Security Policy headers
- Verify domain in validDomains list
- Review browser console for errors

**Teams SDK errors**
- Ensure SDK version compatibility
- Check initialization code
- Verify Teams context availability

**Iframe issues**
- Check X-Frame-Options headers
- Verify iframe source URL
- Test main app loading independently

### Debug Mode
Enable debug logging:
```javascript
microsoftTeams.app.initialize().then(() => {
  console.log('Teams SDK initialized');
}).catch(error => {
  console.error('Teams SDK error:', error);
});
```

## Support Resources

- [Microsoft Teams Developer Documentation](https://docs.microsoft.com/en-us/microsoftteams/platform/)
- [Teams App Manifest Reference](https://docs.microsoft.com/en-us/microsoftteams/platform/resources/schema/manifest-schema)
- [Teams JavaScript SDK](https://docs.microsoft.com/en-us/microsoftteams/platform/tabs/how-to/using-teams-client-sdk)
- [Teams App Store Guidelines](https://docs.microsoft.com/en-us/microsoftteams/platform/concepts/deploy-and-publish/appsource/prepare/teams-store-validation-guidelines)

## Version History

### v1.0.0 (Current)
- Complete Teams integration boilerplate
- Multiple icon generation methods
- Comprehensive documentation
- Production-ready packaging script
- Security best practices
- Testing guidelines

---

**Note:** This boilerplate is based on the successful GlazierMate Teams integration and follows Microsoft Teams platform best practices as of 2025.