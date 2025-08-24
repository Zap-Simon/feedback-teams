#!/usr/bin/env node

/**
 * Teams Manifest Configuration Script
 * Updates the Teams manifest with your actual Azure credentials and domain
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import readline from 'readline';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TEAMS_MANIFEST_PATH = path.join(__dirname, 'teams/manifest.json');

console.log('🔧 Teams Manifest Configuration');
console.log('═══════════════════════════════════════\n');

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

async function collectConfiguration() {
  const rl = createInterface();
  const config = {};
  
  try {
    console.log('Please provide your Azure App Registration details:\n');
    
    config.azureClientId = await askQuestion(rl, '🔑 Azure Client ID (Application ID): ');
    config.azureTenantId = await askQuestion(rl, '🏢 Azure Tenant ID (Directory ID): ');
    config.domain = await askQuestion(rl, '🌐 Your Replit domain (e.g., your-app.replit.app): ');
    
    const companyName = await askQuestion(rl, '🏢 Company name [Your Company]: ');
    config.companyName = companyName || 'Your Company';
    
    rl.close();
    return config;
    
  } catch (error) {
    rl.close();
    throw error;
  }
}

function updateManifest(config) {
  console.log('\n📄 Updating Teams manifest...');
  
  if (!fs.existsSync(TEAMS_MANIFEST_PATH)) {
    console.error(`❌ Manifest not found at: ${TEAMS_MANIFEST_PATH}`);
    process.exit(1);
  }
  
  let manifest = fs.readFileSync(TEAMS_MANIFEST_PATH, 'utf8');
  
  // Replace placeholders with actual values
  const replacements = {
    '{AZURE_CLIENT_ID}': config.azureClientId,
    '{YOUR_DOMAIN}': config.domain,
    'your-domain.replit.app': config.domain,
    '"Your Company"': `"${config.companyName}"`
  };
  
  for (const [placeholder, value] of Object.entries(replacements)) {
    manifest = manifest.replace(new RegExp(placeholder, 'g'), value);
  }
  
  fs.writeFileSync(TEAMS_MANIFEST_PATH, manifest);
  console.log('✅ Manifest updated successfully');
}

function generateEnvFile(config) {
  console.log('\n📝 Generating environment configuration...');
  
  const envContent = `# Teams Azure Configuration
# Add these to your .env file

AZURE_CLIENT_ID=${config.azureClientId}
AZURE_TENANT_ID=${config.azureTenantId}
AZURE_CLIENT_SECRET=your-client-secret-here
TEAMS_DOMAIN=${config.domain}
AZURE_APPLICATION_ID_URI=api://${config.domain}/feedback-platform

# Copy the above values to your .env file and add your client secret
`;

  fs.writeFileSync('.env.teams.generated', envContent);
  console.log('✅ Environment file created: .env.teams.generated');
}

function displaySummary(config) {
  console.log('\n🎉 Teams Configuration Complete!');
  console.log('═══════════════════════════════════════\n');
  
  console.log('📋 Configuration Summary:');
  console.log(`   Azure Client ID: ${config.azureClientId}`);
  console.log(`   Azure Tenant ID: ${config.azureTenantId}`);
  console.log(`   Domain: ${config.domain}`);
  console.log(`   Company: ${config.companyName}\n`);
  
  console.log('📁 Files Updated:');
  console.log('   ✅ teams/manifest.json (configured with Azure details)');
  console.log('   ✅ .env.teams.generated (environment variables)\n');
  
  console.log('🔄 Next Steps:');
  console.log('   1. Copy contents of .env.teams.generated to your .env file');
  console.log('   2. Add your Azure Client Secret to the .env file');
  console.log('   3. Configure Azure App Registration:');
  console.log(`      - Application ID URI: api://${config.domain}/feedback-platform`);
  console.log(`      - Redirect URI: https://${config.domain}/teams`);
  console.log('   4. Create Teams app package with: node package-teams-app.js');
  console.log('   5. Upload to Teams Admin Center\n');
  
  console.log('🔧 Azure App Registration Setup:');
  console.log('   • Go to Azure Portal → App registrations');
  console.log(`   • Select your app (${config.azureClientId})`);
  console.log('   • Authentication → Add redirect URI:');
  console.log(`     https://${config.domain}/teams`);
  console.log('   • Expose an API → Set Application ID URI:');
  console.log(`     api://${config.domain}/feedback-platform`);
  console.log('   • API Permissions → Add Microsoft Graph:');
  console.log('     User.Read, Team.ReadBasic.All\n');
  
  console.log('📚 Documentation:');
  console.log('   • teams-365-admin-setup.md: Complete setup guide');
  console.log('   • create-teams-package.md: Packaging instructions');
}

async function main() {
  try {
    const config = await collectConfiguration();
    updateManifest(config);
    generateEnvFile(config);
    displaySummary(config);
    
  } catch (error) {
    console.error('\n❌ Configuration failed:', error.message);
    console.log('\n💡 You can still configure manually:');
    console.log('   1. Edit teams/manifest.json with your Azure details');
    console.log('   2. Update your .env file with Azure credentials');
    console.log('   3. Follow teams-365-admin-setup.md guide');
    process.exit(1);
  }
}

// Handle CLI arguments
const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log('Teams Manifest Configuration Tool');
  console.log('');
  console.log('Usage: node configure-teams-manifest.js');
  console.log('');
  console.log('This tool will:');
  console.log('  • Update teams/manifest.json with your Azure app details');
  console.log('  • Generate environment variables configuration');
  console.log('  • Provide next steps for Azure setup');
  process.exit(0);
}

// Run configuration
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}