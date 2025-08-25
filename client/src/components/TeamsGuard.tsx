import { useEffect, useState } from 'react';
import { Shield, AlertTriangle } from 'lucide-react';

interface TeamsGuardProps {
  children: React.ReactNode;
  allowBrowserAccess?: boolean;
}

export function TeamsGuard({ children, allowBrowserAccess = false }: TeamsGuardProps) {
  const [isValidTeamsContext, setIsValidTeamsContext] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const validateTeamsContext = async () => {
      try {
        // Check if we're in Teams by examining URL parameters and environment
        const urlParams = new URLSearchParams(window.location.search);
        const isTeamsUrl = urlParams.get('teams') === 'true';
        
        if (!isTeamsUrl) {
          setIsValidTeamsContext(allowBrowserAccess);
          setIsLoading(false);
          return;
        }

        // Multiple validation checks for genuine Teams environment
        const validationChecks = {
          // Check if running in iframe (Teams apps run in iframes)
          inIframe: window.self !== window.top,
          
          // Check for Teams-specific window properties
          hasTeamsSDK: !!(window as any).microsoftTeams,
          
          // Check user agent for Teams indicators - more permissive for mobile
          teamsUserAgent: /Teams|Microsoft|Mobile|Android|iPhone|iPad/i.test(navigator.userAgent),
          
          // Check for Teams-specific referrer
          teamsReferrer: document.referrer.includes('teams.microsoft.com') || 
                        document.referrer.includes('teams.live.com') ||
                        document.referrer.includes('teams.office.com'),
          
          // Check if parent origin is Teams
          parentOrigin: document.referrer.startsWith('https://teams.microsoft.com') ||
                       document.referrer.startsWith('https://teams.live.com') ||
                       document.referrer.startsWith('https://teams.office.com'),
          
          // For Teams URLs with proper parameter, be more permissive
          hasTeamsParam: isTeamsUrl,
          
          // Mobile-specific checks
          isMobileTeams: /Mobile|Android|iPhone|iPad/i.test(navigator.userAgent) && isTeamsUrl
        };

        // Development vs Production validation
        const isDevelopment = process.env.NODE_ENV === 'development' || 
                             window.location.hostname === 'localhost' ||
                             window.location.hostname.includes('replit');

        const passedChecks = Object.values(validationChecks).filter(Boolean).length;
        
        // Very permissive validation - Teams app should work without strict auth
        // If teams=true parameter or Teams user agent, be very permissive
        const isMobile = /Mobile|Android|iPhone|iPad/i.test(navigator.userAgent);
        const hasTeamsUserAgent = /Teams|Microsoft|Edge/i.test(navigator.userAgent);
        const requiredChecks = (isDevelopment || isTeamsUrl || hasTeamsUserAgent) ? 1 : 2;
        const isValid = passedChecks >= requiredChecks;

        console.log('Teams validation:', {
          environment: isDevelopment ? 'development' : 'production',
          checks: validationChecks,
          passed: passedChecks,
          required: requiredChecks,
          valid: isValid
        });
        
        // For Teams access, be very permissive
        // Teams app should not have strict auth requirements
        const finalValid = isValid || 
                          (isTeamsUrl && passedChecks >= 1) ||
                          (hasTeamsUserAgent && passedChecks >= 1) ||
                          isDevelopment;
        
        if (!finalValid && !isDevelopment) {
          console.warn('Potential unauthorized access attempt to Teams-only resource');
        }

        setIsValidTeamsContext(finalValid);
      } catch (error) {
        console.error('Teams validation error:', error);
        setIsValidTeamsContext(false);
      } finally {
        setIsLoading(false);
      }
    };

    validateTeamsContext();
  }, [allowBrowserAccess]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-sm text-gray-600">Validating Teams context...</p>
        </div>
      </div>
    );
  }

  if (!isValidTeamsContext) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md mx-auto text-center space-y-6 p-8">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto">
            <Shield className="w-8 h-8 text-red-600" />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-xl font-semibold text-gray-900">Access Restricted</h1>
            <p className="text-gray-600">
              This resource is only available within Microsoft Teams. 
              Please access it through the Teams application.
            </p>
          </div>
          
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5 text-yellow-600" />
              <div className="text-sm text-yellow-800">
                <strong>Security Notice:</strong> Direct browser access is not permitted for data protection.
              </div>
            </div>
          </div>
          
          <div className="text-xs text-gray-500">
            If you're seeing this message within Teams, please contact support.
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}