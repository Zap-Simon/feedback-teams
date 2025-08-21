# Getting Started with Teams Integration Boilerplate

## Quick Start (5 minutes)

### 1. Interactive Setup
```bash
node setup-teams-integration.js
```
This wizard will guide you through configuration and generate all necessary files.

### 2. Manual Setup
If you prefer manual configuration:

1. **Edit manifest.json**
   - Replace all `{PLACEHOLDER}` values with your app details
   - Update domain, app name, company info

2. **Create Icons**
   ```bash
   # Choose one method:
   node create-icons.cjs           # Node.js (basic)
   python create-simple-icons.py   # Python + PIL (better quality)
   open create-icons.html          # Browser-based (interactive)
   ```

3. **Add Server Routes**
   - Copy code from `server-integration.js` to your Express app
   - Add `/teams` route and `/api/teams/config` endpoint

4. **Package for Teams**
   ```bash
   node package-teams-app.js
   ```

5. **Deploy to Teams**
   - Upload generated ZIP file to Microsoft Teams
   - Install in your team or personal apps

## File Overview

| File | Purpose | Required |
|------|---------|----------|
| `manifest.json` | Teams app configuration | ✅ Yes |
| `icon-color.png` | 192×192 color icon | ✅ Yes |
| `icon-outline.png` | 32×32 outline icon | ✅ Yes |
| `README.md` | Complete documentation | 📖 Reference |
| `setup-teams-integration.js` | Interactive setup wizard | 🔧 Setup |
| `package-teams-app.js` | ZIP packaging script | 📦 Deploy |
| `create-icons.*` | Icon generation tools | 🎨 Tools |
| `server-integration.js` | Express route examples | 💻 Code |

## Customization Checklist

### Required Changes
- [ ] Replace `{APP_NAME}` in manifest.json
- [ ] Replace `{YOUR_DOMAIN}` with production domain
- [ ] Replace `{COMPANY_NAME}` with your company
- [ ] Create proper icon files (192×192 and 32×32)
- [ ] Add server routes to your Express app

### Optional Improvements
- [ ] Design professional icons with your branding
- [ ] Customize theme colors in server route
- [ ] Add Teams-specific features (notifications, context)
- [ ] Configure additional permissions if needed
- [ ] Add deep linking support

## Server Integration

Add these routes to your Express application:

```javascript
// 1. Teams Tab Route
app.get('/teams', (req, res) => {
  // Serves Teams-optimized interface
  // Auto-detects Teams theme and user context
});

// 2. Configuration API
app.get('/api/teams/config', (req, res) => {
  // Returns app metadata for Teams
});

// 3. Security Headers
app.use((req, res, next) => {
  if (req.path === '/teams') {
    // Allow Teams iframe embedding
    res.setHeader('X-Frame-Options', 'ALLOWALL');
  }
  next();
});
```

## Testing

### Local Testing
1. Start your server: `npm run dev`
2. Visit: `http://localhost:5000/teams`
3. Verify Teams SDK loads without errors
4. Test both light and dark themes

### Teams Testing
1. Create ZIP package: `node package-teams-app.js`
2. Upload to Teams: Apps → Upload a custom app
3. Install and test all functionality
4. Verify cross-platform compatibility

## Deployment Requirements

### Production Checklist
- [ ] HTTPS enabled (required by Teams)
- [ ] Valid SSL certificate
- [ ] `/teams` endpoint accessible
- [ ] Professional icon files
- [ ] Updated manifest with production domain
- [ ] Tested in Teams environment

### Common Issues

**Icons not showing**
- Verify PNG files are valid and correctly sized
- Check file names match manifest exactly
- Ensure proper image format and transparency

**App won't load in Teams**
- Confirm HTTPS is working
- Check Content Security Policy headers
- Verify domain in validDomains list
- Review browser console for errors

**Teams SDK errors**
- Ensure SDK URL is accessible
- Check initialization code
- Verify Teams context availability

## Next Steps

1. **Complete Setup**
   - Run the setup wizard or configure manually
   - Test locally before deploying

2. **Professional Icons**
   - Design branded 192×192 color icon
   - Create clean 32×32 monochrome icon
   - Use proper design tools (Figma, Canva, etc.)

3. **Deploy to Production**
   - Configure HTTPS domain
   - Update manifest with production URLs
   - Test thoroughly in Teams environment

4. **Optional Enhancements**
   - Add Teams notifications
   - Implement user context features
   - Support deep linking
   - Add Teams-specific analytics

## Support

- **Documentation**: See `README.md` for complete details
- **Microsoft Teams**: [Developer Documentation](https://docs.microsoft.com/en-us/microsoftteams/platform/)
- **Icon Design**: Use tools like Figma, Canva, or Adobe Creative Suite
- **Troubleshooting**: Check browser console and Teams developer tools

---

**Ready to integrate?** Start with `node setup-teams-integration.js` and follow the wizard!