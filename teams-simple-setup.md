# Simple Teams Integration Setup (No Azure App Registration Required)

## Overview
Your feedback platform already has Azure authentication working. This simple setup lets you add it to Teams without creating a separate Azure app registration.

## How It Works
- Your existing Azure authentication handles user login
- Teams provides user context and theme information
- Users authenticate directly with your app (same as they do now)
- No additional Azure configuration needed

## Setup Steps

### Step 1: Update Your Domain
1. Edit `teams/manifest.json`
2. Replace `{YOUR_DOMAIN}` with your actual Replit domain
3. Example: Change `https://{YOUR_DOMAIN}` to `https://your-app.replit.app`

### Step 2: Create Teams App Package
1. Navigate to the `teams/` folder
2. Create a ZIP file containing:
   - `manifest.json`
   - `icon-color.png` 
   - `icon-outline.png`
3. Name it something like `feedback-platform-teams.zip`

### Step 3: Upload to Teams
**Option A: Personal Installation**
1. Open Microsoft Teams
2. Go to **Apps** → **Upload a custom app**
3. Select your ZIP file
4. Click **Add** to install for personal use

**Option B: Organization-wide (Teams Admin)**
1. Go to **Teams Admin Center**
2. Navigate to **Teams apps** → **Manage apps**
3. Click **Upload new app**
4. Select your ZIP file
5. Configure permissions and assign to users

### Step 4: Test Your App
1. Open Teams
2. Find your app in the left sidebar or apps list
3. Click to open - it will load your feedback platform
4. Users will authenticate using your existing Azure login

## What Users Will Experience
1. Click your app in Teams
2. See your feedback platform embedded in Teams
3. Login with existing Azure credentials (simon@cranfield.co.nz, etc.)
4. Use all features normally within Teams interface
5. Automatic theme switching (light/dark) based on Teams

## Advantages of This Approach
- **No additional Azure setup** required
- **Uses your existing authentication** system
- **Maintains your domain restrictions** (cranfield.co.nz users only)
- **Quick deployment** - ready in minutes
- **Full functionality** - all your app features work in Teams

## Files You Need
- `teams/manifest.json` (update domain)
- `teams/icon-color.png` (192x192 pixels)
- `teams/icon-outline.png` (32x32 pixels)

## Troubleshooting
- **App won't load**: Check that your domain supports HTTPS
- **Authentication issues**: Users authenticate normally with your existing system
- **Icons not showing**: Ensure PNG files are valid and correct size
- **Theme not switching**: Check browser console for Teams SDK messages

## Next Steps
1. Update the domain in manifest.json
2. Create the ZIP package
3. Upload to Teams
4. Test with your team

This simple approach gets your feedback platform into Teams quickly while using your existing authentication system!