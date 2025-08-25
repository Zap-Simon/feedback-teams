# Microsoft Teams 365 Admin Configuration Guide

## Part 1: Azure App Registration for Teams Integration

### Step 1: Create Azure App Registration (if not exists)
1. Go to **Azure Portal** → **Azure Active Directory** → **App registrations**
2. Click **New registration**
3. Configure:
   - **Name**: "Collaborative Feedback Platform - Teams"
   - **Supported account types**: "Accounts in this organizational directory only" 
   - **Redirect URI**: 
     - Type: **Web**
     - URL: `https://your-domain.replit.app/teams`

### Step 2: Configure App Registration
1. **Authentication**:
   - Add redirect URIs:
     - `https://your-domain.replit.app/teams`
     - `https://your-domain.replit.app/auth/callback`
   - Enable **ID tokens** and **Access tokens**

2. **API Permissions**:
   - Microsoft Graph:
     - `User.Read` (Delegated)
     - `Team.ReadBasic.All` (Delegated) 
     - `ChatMessage.Send` (Delegated) - Optional for notifications

3. **Expose an API**:
   - Set Application ID URI: `api://your-domain.replit.app/feedback-platform`
   - Add scope: `access_as_user` with admin and user consent

4. **App roles** (Optional):
   - Create role: `FeedbackUser` for general access
   - Create role: `FeedbackAdmin` for admin features

### Step 3: Get Required Credentials
From your Azure app registration, collect:
- **Application (client) ID**: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`
- **Directory (tenant) ID**: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`
- **Client Secret**: Generate in "Certificates & secrets"

## Part 2: Teams Admin Center Configuration

### Step 1: Upload Custom App
1. Go to **Microsoft Teams Admin Center** → **Teams apps** → **Manage apps**
2. Click **Upload new app**
3. Upload your `feedback-platform-teams-app.zip`

### Step 2: Permission Policy
1. Go to **Teams apps** → **Permission policies**
2. Create or edit policy:
   - **Custom apps**: Allow
   - **Third-party apps**: Allow specific apps
   - Add your app to allowed list

### Step 3: Setup Policy
1. Go to **Teams apps** → **Setup policies**
2. Create policy for your app:
   - **User pinning**: Allow users to pin apps
   - **Installed apps**: Add your custom app
   - **Pinned apps**: Optionally pin for users

## Part 3: Required Environment Variables

Add these to your `.env` file:

```env
# Azure AD Configuration for Teams
AZURE_CLIENT_ID=your-application-client-id
AZURE_TENANT_ID=your-directory-tenant-id
AZURE_CLIENT_SECRET=your-client-secret

# Teams-specific configuration
TEAMS_APP_ID=feedback-platform-tab
TEAMS_APP_PASSWORD=generate-unique-password

# Production domain (update this)
TEAMS_DOMAIN=your-domain.replit.app
```

## Part 4: Update Teams Manifest

Your manifest needs the Azure app registration details:

```json
{
  "webApplicationInfo": {
    "id": "{AZURE_CLIENT_ID}",
    "resource": "api://your-domain.replit.app/feedback-platform"
  }
}
```

## Part 5: Single Sign-On (SSO) Setup

For seamless authentication between your app and Teams:

1. **Azure App Registration**:
   - Application ID URI: `api://your-domain.replit.app/feedback-platform`
   - Add preauthorized client: `1fec8e78-bce4-4aaf-ab1b-5451cc387264` (Teams mobile)
   - Add preauthorized client: `5e3ce6c0-2b1f-4285-8d4b-75ee78787346` (Teams web)

2. **Teams Manifest**:
   ```json
   "webApplicationInfo": {
     "id": "{AZURE_CLIENT_ID}",
     "resource": "api://your-domain.replit.app/feedback-platform"
   }
   ```

## Deployment Checklist

### Before Teams Admin Upload:
- [ ] Azure app registration completed
- [ ] Environment variables configured
- [ ] Manifest updated with Azure client ID
- [ ] HTTPS domain configured
- [ ] Professional icons created

### Teams Admin Center:
- [ ] Custom app uploaded
- [ ] Permission policy configured
- [ ] Setup policy created
- [ ] App assigned to users/groups

### Testing:
- [ ] SSO authentication works
- [ ] Teams context passed correctly
- [ ] All features work in Teams iframe
- [ ] Mobile compatibility verified

## Security Considerations

1. **Token Validation**: Your existing middleware already validates Azure tokens
2. **Domain Restrictions**: CSP headers configured for Teams domains
3. **User Authorization**: Maintain your cranfield.co.nz domain restrictions
4. **API Permissions**: Grant minimum required permissions only

## Troubleshooting

**Common Issues:**
- **SSO fails**: Check Application ID URI and preauthorized clients
- **App won't load**: Verify HTTPS and CSP headers
- **Permission denied**: Check user is in authorized list
- **Manifest invalid**: Validate JSON and required fields