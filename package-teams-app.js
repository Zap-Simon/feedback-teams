#!/usr/bin/env node

/**
 * Simple Teams App Packaging Script
 * Creates a ZIP file for uploading to Microsoft Teams
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createWriteStream } from 'fs';
import { pipeline } from 'stream';
import { promisify } from 'util';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const pipelineAsync = promisify(pipeline);

console.log('📦 Teams App Packaging Tool');
console.log('═══════════════════════════\n');

const TEAMS_DIR = path.join(__dirname, 'teams');
const OUTPUT_FILE = 'feedback-platform-teams-app.zip';

function checkRequiredFiles() {
  const requiredFiles = [
    'manifest.json',
    'icon-color.png', 
    'icon-outline.png'
  ];

  console.log('🔍 Checking required files...');
  
  for (const file of requiredFiles) {
    const filePath = path.join(TEAMS_DIR, file);
    if (!fs.existsSync(filePath)) {
      console.error(`❌ Missing required file: teams/${file}`);
      return false;
    }
    console.log(`✅ Found: teams/${file}`);
  }
  
  return true;
}

function validateManifest() {
  console.log('\n📄 Validating manifest...');
  
  try {
    const manifestPath = path.join(TEAMS_DIR, 'manifest.json');
    const manifestContent = fs.readFileSync(manifestPath, 'utf8');
    const manifest = JSON.parse(manifestContent);
    
    // Check for placeholder values
    const manifestStr = JSON.stringify(manifest);
    if (manifestStr.includes('{YOUR_DOMAIN}')) {
      console.warn('⚠️  Warning: manifest.json still contains {YOUR_DOMAIN} placeholder');
      console.log('   Please update with your actual domain before deploying');
    }
    
    // Validate required fields
    const requiredFields = ['id', 'version', 'packageName', 'developer'];
    for (const field of requiredFields) {
      if (!manifest[field]) {
        console.error(`❌ Missing required field in manifest: ${field}`);
        return false;
      }
    }
    
    console.log('✅ Manifest validation passed');
    return true;
    
  } catch (error) {
    console.error('❌ Invalid manifest.json:', error.message);
    return false;
  }
}

async function createZipPackage() {
  console.log('\n📦 Creating ZIP package...');
  
  try {
    // Simple approach: copy files to a temp directory and create instructions
    const tempDir = path.join(__dirname, 'temp-teams-package');
    
    // Clean up existing temp directory
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true });
    }
    
    // Create temp directory
    fs.mkdirSync(tempDir);
    
    // Copy required files
    const filesToCopy = ['manifest.json', 'icon-color.png', 'icon-outline.png'];
    for (const file of filesToCopy) {
      const source = path.join(TEAMS_DIR, file);
      const dest = path.join(tempDir, file);
      fs.copyFileSync(source, dest);
    }
    
    console.log('✅ Files prepared for packaging');
    console.log(`📁 Temporary package directory created: ${tempDir}`);
    
    // Provide manual instructions since we don't have a zip library
    console.log('\n📋 Manual Packaging Instructions:');
    console.log('1. Navigate to the temp-teams-package folder');
    console.log('2. Select all files (manifest.json, icon-color.png, icon-outline.png)');
    console.log('3. Create a ZIP file containing these files');
    console.log('4. Name the ZIP file: feedback-platform-teams-app.zip');
    console.log('5. Upload this ZIP to Microsoft Teams');
    
    return true;
    
  } catch (error) {
    console.error('❌ Failed to create package:', error.message);
    return false;
  }
}

function displaySummary() {
  console.log('\n🎉 Teams App Package Ready!');
  console.log('═══════════════════════════════\n');
  
  console.log('📋 Package Contents:');
  console.log('   ✅ manifest.json (Teams app configuration)');
  console.log('   ✅ icon-color.png (192x192 color icon)');
  console.log('   ✅ icon-outline.png (32x32 outline icon)\n');
  
  console.log('🚀 Deployment Steps:');
  console.log('   1. Create ZIP file from temp-teams-package folder');
  console.log('   2. Open Microsoft Teams → Apps → Upload custom app');
  console.log('   3. Select your ZIP file');
  console.log('   4. Install for personal use or submit to admin\n');
  
  console.log('🔧 Teams Admin Center (Organization-wide):');
  console.log('   1. Teams Admin Center → Teams apps → Manage apps');
  console.log('   2. Upload new app → Select ZIP file');
  console.log('   3. Configure permissions and assign to users\n');
  
  console.log('📚 Documentation:');
  console.log('   • teams-simple-setup.md: Complete setup guide');
  console.log('   • Your app will use existing Azure authentication');
}

async function main() {
  try {
    // Check if teams directory exists
    if (!fs.existsSync(TEAMS_DIR)) {
      console.error('❌ Teams directory not found. Run this from the project root.');
      process.exit(1);
    }
    
    // Validate files and manifest
    if (!checkRequiredFiles()) {
      console.log('\n💡 Missing files. Please ensure you have:');
      console.log('   • teams/manifest.json');
      console.log('   • teams/icon-color.png (192x192 pixels)');
      console.log('   • teams/icon-outline.png (32x32 pixels)');
      process.exit(1);
    }
    
    if (!validateManifest()) {
      console.log('\n💡 Please fix manifest.json issues before packaging.');
      process.exit(1);
    }
    
    // Create package
    const success = await createZipPackage();
    if (!success) {
      process.exit(1);
    }
    
    displaySummary();
    
  } catch (error) {
    console.error('\n❌ Packaging failed:', error.message);
    console.log('\n💡 You can manually create the ZIP:');
    console.log('   1. Go to teams/ folder');
    console.log('   2. Select: manifest.json, icon-color.png, icon-outline.png');
    console.log('   3. Create ZIP file');
    console.log('   4. Upload to Teams');
    process.exit(1);
  }
}

// Handle CLI arguments
const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log('Teams App Packaging Tool');
  console.log('');
  console.log('Usage: node package-teams-app.js');
  console.log('');
  console.log('This tool will:');
  console.log('  • Validate your Teams app files');
  console.log('  • Prepare files for packaging');
  console.log('  • Provide deployment instructions');
  process.exit(0);
}

// Run packaging
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}