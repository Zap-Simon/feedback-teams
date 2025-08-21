import type { Express, Request, Response } from 'express';
import { ConfidentialClientApplication } from '@azure/msal-node';

// Teams SSO Configuration
interface TeamsSSoConfig {
  clientId: string;
  clientSecret: string;
  tenantId: string;
  applicationIdUri: string;
}

// Initialize MSAL for Teams SSO
let msalInstance: ConfidentialClientApplication | null = null;

export function initializeTeamsSSO(config: TeamsSSoConfig) {
  const clientConfig = {
    auth: {
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      authority: `https://login.microsoftonline.com/${config.tenantId}`,
    },
  };
  
  msalInstance = new ConfidentialClientApplication(clientConfig);
  return msalInstance;
}

// Teams authentication routes
export function setupTeamsAuth(app: Express) {
  // Teams SSO token exchange endpoint
  app.post('/api/teams/auth/token', async (req: Request, res: Response) => {
    try {
      const { token } = req.body;
      
      if (!token) {
        return res.status(400).json({ error: 'Token is required' });
      }

      if (!msalInstance) {
        return res.status(500).json({ error: 'MSAL not initialized' });
      }

      try {
        // Exchange Teams token for access token using on-behalf-of flow
        const response = await msalInstance.acquireTokenOnBehalfOf({
          oboAssertion: token,
          scopes: ['https://graph.microsoft.com/User.Read'],
        });
        
        if (!response || !response.accessToken) {
          return res.status(401).json({ error: 'Token exchange failed' });
        }
        
        // Validate user authorization (reuse existing logic)
        const userResponse = await fetch('https://graph.microsoft.com/v1.0/me', {
          headers: {
            'Authorization': `Bearer ${response.accessToken}`,
            'Content-Type': 'application/json'
          }
        });

        if (!userResponse.ok) {
          return res.status(401).json({ error: 'Invalid token' });
        }

        const userInfo = await userResponse.json();
        const userEmail = userInfo.mail || userInfo.userPrincipalName || '';
        
        // Check authorization (same logic as auth middleware)
        const authorizedUsers = [
          'simon@cranfield.co.nz',
          'hoani@cranfield.co.nz', 
          'james@cranfield.co.nz',
          'debra@cranfield.co.nz',
          'teresa@cranfield.co.nz'
        ];
        
        if (!authorizedUsers.includes(userEmail.toLowerCase())) {
          return res.status(403).json({ 
            error: 'Access denied. Only authorized users can access admin features.',
            authorized: false
          });
        }

        res.json({
          accessToken: response.accessToken,
          user: userInfo,
          authorized: true
        });

      } catch (error) {
        console.error('Token exchange failed:', error);
        res.status(401).json({ error: 'Token exchange failed' });
      }

    } catch (error) {
      console.error('Teams SSO error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Teams user info endpoint
  app.get('/api/teams/user', async (req: Request, res: Response) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'No authorization header' });
      }

      const accessToken = authHeader.substring(7);
      
      const response = await fetch('https://graph.microsoft.com/v1.0/me', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        return res.status(401).json({ error: 'Invalid token' });
      }

      const userInfo = await response.json();
      res.json(userInfo);

    } catch (error) {
      console.error('User info error:', error);
      res.status(500).json({ error: 'Failed to get user info' });
    }
  });
}

// Utility function to validate Teams context
export function validateTeamsContext(req: Request): boolean {
  const referer = req.get('Referer') || '';
  const userAgent = req.get('User-Agent') || '';
  
  // Check if request is coming from Teams
  return referer.includes('teams.microsoft.com') || 
         userAgent.includes('Teams/') ||
         referer.includes('office.com');
}