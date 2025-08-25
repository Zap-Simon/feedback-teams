#!/usr/bin/env node

/**
 * Microsoft Teams App Packaging Script - Universal Boilerplate
 * Creates a ZIP file for Teams app deployment
 * 
 * Usage: node package-teams-app.js [app-name]
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createWriteStream } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Get app name from command line or use default
const appName = process.argv[2] || 'my-teams-app';

// Files required for Teams app package
const REQUIRED_FILES = [
  'manifest.json',
  'icon-color.png',
  'icon-outline.png'
];

// Optional files to include
const OPTIONAL_FILES = [
  'README.md'
];

function validateFiles() {
  console.log('🔍 Validating Teams app files...');
  
  const missingFiles = [];
  const validFiles = [];
  
  for (const file of REQUIRED_FILES) {
    const filePath = path.join(__dirname, file);
    if (fs.existsSync(filePath)) {
      validFiles.push(file);
      console.log(`✅ ${file} - Found`);
    } else {
      missingFiles.push(file);
      console.log(`❌ ${file} - Missing`);
    }
  }
  
  return { missingFiles, validFiles };
}

function validateManifest() {
  console.log('\n🔍 Validating manifest.json...');
  
  try {
    const manifestPath = path.join(__dirname, 'manifest.json');
    if (!fs.existsSync(manifestPath)) {
      console.log('❌ manifest.json not found');
      return false;
    }
    
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    
    // Check required fields
    const requiredFields = [
      'manifestVersion',
      'version',
      'id',
      'developer',
      'icons',
      'name',
      'description',
      'staticTabs'
    ];
    
    let valid = true;
    const missingFields = [];
    const placeholderFields = [];
    
    for (const field of requiredFields) {
      if (!manifest[field]) {
        console.log(`❌ Missing required field: ${field}`);
        missingFields.push(field);
        valid = false;
      } else {
        console.log(`✅ ${field} - Present`);
      }
    }
    
    // Check for placeholder values that need to be replaced
    const manifestStr = JSON.stringify(manifest);
    const placeholders = [
      '{APP_ID}',
      '{PACKAGE_NAME}',
      '{COMPANY_NAME}',
      '{YOUR_DOMAIN}',
      '{APP_SHORT_NAME}',
      '{APP_NAME}',
      '{APP_TYPE}'
    ];
    
    for (const placeholder of placeholders) {
      if (manifestStr.includes(placeholder)) {
        console.log(`⚠️  Placeholder found: ${placeholder} - needs replacement`);
        placeholderFields.push(placeholder);
      }
    }
    
    // Validate URLs
    if (manifest.staticTabs && manifest.staticTabs[0]) {
      const contentUrl = manifest.staticTabs[0].contentUrl;
      if (contentUrl.includes('{YOUR_DOMAIN}')) {
        console.log('⚠️  Warning: contentUrl contains placeholder - update for production');
      } else if (contentUrl.includes('localhost')) {
        console.log('⚠️  Warning: Using localhost URL - update for production');
      }
    }
    
    if (placeholderFields.length > 0) {
      console.log('\n📝 Placeholders that need to be replaced:');
      placeholderFields.forEach(placeholder => {
        console.log(`   ${placeholder}`);
      });
    }
    
    return valid && placeholderFields.length === 0;
    
  } catch (error) {
    console.log(`❌ Error parsing manifest.json: ${error.message}`);
    return false;
  }
}

function validateIcons() {
  console.log('\n🔍 Validating icon files...');
  
  const colorIconPath = path.join(__dirname, 'icon-color.png');
  const outlineIconPath = path.join(__dirname, 'icon-outline.png');
  
  let valid = true;
  
  if (fs.existsSync(colorIconPath)) {
    const colorStats = fs.statSync(colorIconPath);
    console.log(`✅ icon-color.png - ${colorStats.size} bytes`);
    
    if (colorStats.size < 1000) {
      console.log('⚠️  Warning: icon-color.png is very small - may be placeholder');
    }
  } else {
    console.log('❌ icon-color.png not found');
    valid = false;
  }
  
  if (fs.existsSync(outlineIconPath)) {
    const outlineStats = fs.statSync(outlineIconPath);
    console.log(`✅ icon-outline.png - ${outlineStats.size} bytes`);
    
    if (outlineStats.size < 500) {
      console.log('⚠️  Warning: icon-outline.png is very small - may be placeholder');
    }
  } else {
    console.log('❌ icon-outline.png not found');
    valid = false;
  }
  
  return valid;
}

async function createZipPackage() {
  console.log('\n📦 Creating Teams app package...');
  
  // Simple ZIP creation without external dependencies
  const archiver = await import('archiver').catch(() => null);
  
  if (!archiver) {
    console.log('📝 Manual ZIP creation required:');
    console.log(`1. Create a new ZIP file named "${appName}-teams-app.zip"`);
    console.log('2. Add these files to the ZIP:');
    
    for (const file of REQUIRED_FILES) {
      if (fs.existsSync(path.join(__dirname, file))) {
        console.log(`   - ${file}`);
      }
    }
    
    console.log('\n3. Upload the ZIP file to Microsoft Teams');
    console.log('   → Teams → Apps → Upload a custom app');
    return;
  }
  
  const outputPath = path.join(__dirname, '..', `${appName}-teams-app.zip`);
  const output = createWriteStream(outputPath);
  const archive = archiver.default('zip', { zlib: { level: 9 } });
  
  output.on('close', () => {
    console.log(`✅ Package created: ${outputPath}`);
    console.log(`📦 Package size: ${archive.pointer()} bytes`);
    console.log('\n🚀 Next steps:');
    console.log(`1. Upload ${appName}-teams-app.zip to Microsoft Teams`);
    console.log('2. Teams → Apps → Upload a custom app');
    console.log('3. Install the app for your team or personal use');
  });
  
  archive.on('error', (err) => {
    console.error('❌ Error creating package:', err);
  });
  
  archive.pipe(output);
  
  // Add required files
  for (const file of REQUIRED_FILES) {
    const filePath = path.join(__dirname, file);
    if (fs.existsSync(filePath)) {
      archive.file(filePath, { name: file });
    }
  }
  
  await archive.finalize();
}

function displaySummary() {
  console.log('\n📋 Teams Integration Summary:');
  console.log('════════════════════════════════════════');
  console.log('🌐 Teams Tab URL: https://your-domain.com/teams');
  console.log('🔧 API Config: https://your-domain.com/api/teams/config');
  console.log('📱 Main App: https://your-domain.com/');
  console.log('');
  console.log('🔄 Teams SDK Features:');
  console.log('  ✅ Theme switching (light/dark)');
  console.log('  ✅ User context access');
  console.log('  ✅ Proper initialization');
  console.log('  ✅ Error handling');
  console.log('');
  console.log('⚙️  Server Integration Required:');
  console.log('  📝 Add Express route: /teams');
  console.log('  📝 Add API endpoint: /api/teams/config');
  console.log('  📝 Configure security headers');
  console.log('  📝 Allow iframe embedding');
  console.log('');
  console.log('🎨 Customization Checklist:');
  console.log('  📝 Replace placeholder icons');
  console.log('  📝 Update manifest.json placeholders');
  console.log('  📝 Configure production domain');
  console.log('  📝 Test Teams SDK integration');
}

function showManifestTemplate() {
  console.log('\n📄 Manifest.json Template Placeholders:');
  console.log('═══════════════════════════════════════');
  console.log('Replace these placeholders with your app details:');
  console.log('');
  console.log('{APP_ID}           → Unique identifier (e.g., "my-calculator-tab")');
  console.log('{PACKAGE_NAME}     → Reverse domain format (e.g., "com.mycompany.calculator")');
  console.log('{COMPANY_NAME}     → Your company/developer name');
  console.log('{YOUR_DOMAIN}      → Your production domain (without https://)');
  console.log('{APP_SHORT_NAME}   → Short display name (max 30 chars)');
  console.log('{APP_NAME}         → Full application name');
  console.log('{APP_TYPE}         → Application type (e.g., "calculator", "tool", "app")');
  console.log('');
  console.log('Example replacements:');
  console.log('  {APP_ID} → "expense-tracker-tab"');
  console.log('  {PACKAGE_NAME} → "com.acmecorp.expenses"');
  console.log('  {COMPANY_NAME} → "ACME Corporation"');
  console.log('  {YOUR_DOMAIN} → "myapp.com"');
  console.log('  {APP_SHORT_NAME} → "ExpenseTracker"');
  console.log('  {APP_NAME} → "ACME Expense Tracker - Professional Tool"');
  console.log('  {APP_TYPE} → "expense tracking tool"');
}

async function main() {
  console.log('🚀 Teams App Packager - Universal Boilerplate');
  console.log('═══════════════════════════════════════════════\n');
  
  // Show template information first
  showManifestTemplate();
  
  // Validate files
  const { missingFiles, validFiles } = validateFiles();
  
  if (missingFiles.length > 0) {
    console.log('\n❌ Cannot create package - missing required files');
    console.log('Run one of the icon creation scripts first:');
    console.log('  node create-icons.js');
    console.log('  python create-simple-icons.py');
    console.log('  open create-icons.html in browser');
    process.exit(1);
  }
  
  // Validate manifest
  const manifestValid = validateManifest();
  if (!manifestValid) {
    console.log('\n❌ Cannot create package - manifest needs updates');
    console.log('Please replace placeholders in manifest.json with your app details');
    process.exit(1);
  }
  
  // Validate icons
  if (!validateIcons()) {
    console.log('\n⚠️  Icon validation failed - package may not display correctly');
    console.log('Consider creating proper icons for production use');
  }
  
  // Create package
  await createZipPackage();
  
  // Display summary
  displaySummary();
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export { validateFiles, validateManifest, validateIcons, createZipPackage };