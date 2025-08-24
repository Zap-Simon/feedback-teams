#!/usr/bin/env node

/**
 * Teams Integration Setup Script
 * Automates the setup of Microsoft Teams integration for any web application
 * 
 * Usage: node setup-teams-integration.js [options]
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import readline from 'readline';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration object
let config = {
  appName: '',
  appShortName: '',
  appType: '',
  companyName: '',
  domain: '',
  appId: '',
  packageName: '',
  iconText: 'A',
  primaryColor: '#3B82F6'
};

function createInterface() {
  return readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
}

async function askQuestion(rl, question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer.trim());
    });
  });
}

async function collectUserInput() {
  const rl = createInterface();
  
  console.log('🚀 Microsoft Teams Integration Setup');
  console.log('════════════════════════════════════\n');
  console.log('This wizard will help you configure Teams integration for your app.\n');
  
  try {
    // App details
    config.appName = await askQuestion(rl, '📱 Full app name (e.g., "ACME Calculator - Professional Tool"): ');
    config.appShortName = await askQuestion(rl, '📝 Short app name (max 30 chars, e.g., "ACME Calc"): ');
    config.appType = await askQuestion(rl, '🏷️  App type/category (e.g., "calculator", "productivity tool"): ');
    
    // Company details
    config.companyName = await askQuestion(rl, '🏢 Company/Developer name: ');
    config.domain = await askQuestion(rl, '🌐 Production domain (without https://, e.g., "myapp.com"): ');
    
    // Technical details
    const suggestedAppId = config.appShortName.toLowerCase().replace(/[^a-z0-9]/g, '-') + '-tab';
    const appIdInput = await askQuestion(rl, `🔑 App ID [${suggestedAppId}]: `);
    config.appId = appIdInput || suggestedAppId;
    
    const suggestedPackageName = `com.${config.companyName.toLowerCase().replace(/[^a-z0-9]/g, '')}.${config.appShortName.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
    const packageNameInput = await askQuestion(rl, `📦 Package name [${suggestedPackageName}]: `);
    config.packageName = packageNameInput || suggestedPackageName;
    
    // Icon customization
    const iconTextInput = await askQuestion(rl, `🎨 Icon text/initials [${config.iconText}]: `);
    config.iconText = iconTextInput || config.iconText;
    
    const colorInput = await askQuestion(rl, `🎨 Primary color (hex) [${config.primaryColor}]: `);
    config.primaryColor = colorInput || config.primaryColor;
    
    rl.close();
    
  } catch (error) {
    rl.close();
    throw error;
  }
}

function updateManifest() {
  console.log('\n📄 Updating manifest.json...');
  
  const manifestPath = path.join(__dirname, 'manifest.json');
  let manifest = fs.readFileSync(manifestPath, 'utf8');
  
  // Replace placeholders
  const replacements = {
    '{APP_NAME}': config.appName,
    '{APP_SHORT_NAME}': config.appShortName,
    '{APP_TYPE}': config.appType,
    '{COMPANY_NAME}': config.companyName,
    '{YOUR_DOMAIN}': config.domain,
    '{APP_ID}': config.appId,
    '{PACKAGE_NAME}': config.packageName
  };
  
  for (const [placeholder, value] of Object.entries(replacements)) {
    manifest = manifest.replace(new RegExp(placeholder, 'g'), value);
  }
  
  fs.writeFileSync(manifestPath, manifest);
  console.log('✅ Manifest updated successfully');
}

async function generateIcons() {
  console.log('\n🎨 Generating icons...');
  
  try {
    // Import the icon generation functions
    const { spawn } = await import('child_process');
    
    // Try to generate icons with the configured text and color
    const iconProcess = spawn('node', ['create-icons.cjs'], {
      stdio: 'inherit',
      cwd: __dirname
    });
    
    iconProcess.on('close', (code) => {
      if (code === 0) {
        console.log('✅ Basic icons generated');
        console.log('💡 Consider replacing with professional designs for production');
      } else {
        console.log('⚠️  Icon generation failed - you can create them manually');
      }
    });
    
  } catch (error) {
    console.log('⚠️  Could not auto-generate icons. Create them manually using:');
    console.log('   • node create-icons.cjs');
    console.log('   • python create-simple-icons.py');
    console.log('   • open create-icons.html in browser');
  }
}

function generateServerCode() {
  console.log('\n🔧 Generating server integration code...');
  
  const serverCode = `
// Microsoft Teams Integration Routes
// Add these routes to your Express server

app.get('/teams', (req, res) => {
  res.send(\`
    <!DOCTYPE html>
    <html>
    <head>
      <title>${config.appName} - Teams</title>
      <script src="https://res.cdn.office.net/teams-js/2.0.0/js/MicrosoftTeams.min.js"></script>
      <style>
        body { 
          margin: 0; 
          padding: 0; 
          overflow: hidden; 
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        iframe { 
          width: 100%; 
          height: 100vh; 
          border: none; 
        }
        .header { 
          background: ${config.primaryColor}; 
          color: white; 
          padding: 10px; 
          text-align: center; 
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .dark .header { 
          background: #1f2937; 
        }
        .loading {
          display: flex;
          align-items: center;
          justify-content: center;
          height: 50px;
          color: #666;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h2>${config.appShortName}</h2>
      </div>
      <div class="loading">Loading ${config.appName}...</div>
      <iframe src="/" title="${config.appName}" onload="document.querySelector('.loading').style.display='none'"></iframe>
      
      <script>
        microsoftTeams.app.initialize().then(() => {
          console.log('Teams SDK initialized successfully');
          
          microsoftTeams.app.getContext().then(context => {
            console.log('Teams context:', context);
            
            // Apply theme
            if (context.app.theme === 'dark') {
              document.body.classList.add('dark');
            }
            
            // Update header with user context if available
            if (context.user?.displayName) {
              const header = document.querySelector('.header h2');
              header.textContent = \`${config.appShortName} - Welcome \${context.user.displayName}\`;
            }
          }).catch(error => {
            console.error('Error getting Teams context:', error);
          });
          
        }).catch(error => {
          console.error('Teams SDK initialization failed:', error);
          // Fallback for non-Teams environments
          document.querySelector('.loading').textContent = 'Running in standalone mode';
        });
      </script>
    </body>
    </html>
  \`);
});

// Teams configuration API endpoint
app.get('/api/teams/config', (req, res) => {
  res.json({
    appName: '${config.appName}',
    shortName: '${config.appShortName}',
    version: '1.0.0',
    features: ['responsive', 'theme-aware', 'context-integration'],
    teamsSDK: '2.0.0',
    developer: '${config.companyName}',
    domain: '${config.domain}'
  });
});

// Security middleware for Teams iframe embedding
app.use((req, res, next) => {
  if (req.path === '/teams') {
    res.setHeader('Content-Security-Policy', 
      "frame-ancestors 'self' teams.microsoft.com *.teams.microsoft.com *.office.com *.sharepoint.com"
    );
    res.setHeader('X-Frame-Options', 'ALLOWALL');
  }
  next();
});
`;

  const codeFilePath = path.join(__dirname, 'server-integration.js');
  fs.writeFileSync(codeFilePath, serverCode);
  
  console.log('✅ Server integration code generated');
  console.log(`📁 Saved to: ${codeFilePath}`);
}

function displaySummary() {
  console.log('\n🎉 Teams Integration Setup Complete!');
  console.log('═══════════════════════════════════════\n');
  
  console.log('📋 Configuration Summary:');
  console.log(`   App Name: ${config.appName}`);
  console.log(`   Short Name: ${config.appShortName}`);
  console.log(`   Domain: ${config.domain}`);
  console.log(`   App ID: ${config.appId}`);
  console.log(`   Package: ${config.packageName}\n`);
  
  console.log('📁 Files Generated:');
  console.log('   ✅ manifest.json (configured)');
  console.log('   ✅ server-integration.js (Express routes)');
  console.log('   ✅ icon-color.png (basic)');
  console.log('   ✅ icon-outline.png (basic)\n');
  
  console.log('🔄 Next Steps:');
  console.log('   1. Copy server code to your Express app');
  console.log('   2. Replace placeholder icons with professional designs');
  console.log('   3. Test the /teams route locally');
  console.log('   4. Deploy to production with HTTPS');
  console.log('   5. Run: node package-teams-app.js');
  console.log('   6. Upload ZIP to Microsoft Teams\n');
  
  console.log('🔗 Integration URLs:');
  console.log(`   Teams Tab: https://${config.domain}/teams`);
  console.log(`   Config API: https://${config.domain}/api/teams/config`);
  console.log(`   Main App: https://${config.domain}/\n`);
  
  console.log('🎨 Icon Improvement:');
  console.log('   • Design 192×192 color icon with your branding');
  console.log('   • Create 32×32 monochrome outline icon');
  console.log('   • Use tools: Figma, Canva, Photoshop, or GIMP');
  console.log('   • Ensure proper sizing and transparency\n');
  
  console.log('📚 Documentation:');
  console.log('   • manifest.json: Teams app configuration');
  console.log('   • server-integration.js: Express routes to add');
  console.log('   • README.md: Complete setup instructions');
}

async function main() {
  try {
    await collectUserInput();
    updateManifest();
    await generateIcons();
    generateServerCode();
    displaySummary();
    
  } catch (error) {
    console.error('\n❌ Setup failed:', error.message);
    console.log('\n💡 You can still set up Teams integration manually:');
    console.log('   1. Edit manifest.json with your app details');
    console.log('   2. Create icons using the provided scripts');
    console.log('   3. Add server routes from server-integration.js');
    console.log('   4. Package and deploy');
    process.exit(1);
  }
}

// Handle CLI arguments
const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log('Microsoft Teams Integration Setup');
  console.log('');
  console.log('Usage: node setup-teams-integration.js');
  console.log('');
  console.log('This interactive wizard will:');
  console.log('  • Configure manifest.json with your app details');
  console.log('  • Generate basic icon files');
  console.log('  • Create server integration code');
  console.log('  • Provide deployment instructions');
  process.exit(0);
}

// Run setup
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}