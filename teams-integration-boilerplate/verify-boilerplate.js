#!/usr/bin/env node

/**
 * Teams Integration Boilerplate Verification Script
 * Ensures all files are present and properly configured
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const REQUIRED_FILES = [
  'README.md',
  'GETTING-STARTED.md',
  'manifest.json',
  'icon-color.png',
  'icon-outline.png',
  'package-teams-app.js',
  'setup-teams-integration.js'
];

const OPTIONAL_FILES = [
  'create-icons.js',
  'create-icons.cjs',
  'create-icons.html',
  'create-simple-icons.py',
  'color-icon.svg',
  'outline-icon.svg'
];

function checkFileExists(filename) {
  const filepath = path.join(__dirname, filename);
  return fs.existsSync(filepath);
}

function getFileSize(filename) {
  try {
    const filepath = path.join(__dirname, filename);
    const stats = fs.statSync(filepath);
    return stats.size;
  } catch {
    return 0;
  }
}

function validateManifest() {
  try {
    const manifestPath = path.join(__dirname, 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    
    const issues = [];
    const placeholders = [];
    
    // Check for required fields
    const requiredFields = ['id', 'name', 'developer', 'icons', 'staticTabs'];
    for (const field of requiredFields) {
      if (!manifest[field]) {
        issues.push(`Missing required field: ${field}`);
      }
    }
    
    // Check for placeholders
    const manifestStr = JSON.stringify(manifest);
    const placeholderPattern = /{[^}]+}/g;
    const foundPlaceholders = manifestStr.match(placeholderPattern);
    
    if (foundPlaceholders) {
      placeholders.push(...foundPlaceholders);
    }
    
    return { valid: issues.length === 0, issues, placeholders };
    
  } catch (error) {
    return { valid: false, issues: [`JSON parse error: ${error.message}`], placeholders: [] };
  }
}

function displayResults() {
  console.log('🔍 Teams Integration Boilerplate Verification');
  console.log('═══════════════════════════════════════════\n');
  
  // Check required files
  console.log('📁 Required Files:');
  let allRequiredPresent = true;
  
  for (const file of REQUIRED_FILES) {
    const exists = checkFileExists(file);
    const size = getFileSize(file);
    const status = exists ? '✅' : '❌';
    
    console.log(`   ${status} ${file}${exists ? ` (${size} bytes)` : ' - MISSING'}`);
    
    if (!exists) allRequiredPresent = false;
  }
  
  // Check optional files
  console.log('\n🔧 Optional Files:');
  for (const file of OPTIONAL_FILES) {
    const exists = checkFileExists(file);
    const size = getFileSize(file);
    const status = exists ? '✅' : '⚪';
    
    console.log(`   ${status} ${file}${exists ? ` (${size} bytes)` : ' - Not present'}`);
  }
  
  // Validate manifest
  console.log('\n📄 Manifest Validation:');
  const manifestResult = validateManifest();
  
  if (manifestResult.valid && manifestResult.placeholders.length === 0) {
    console.log('   ✅ manifest.json is fully configured');
  } else if (manifestResult.valid && manifestResult.placeholders.length > 0) {
    console.log('   ⚠️  manifest.json has placeholders to replace:');
    manifestResult.placeholders.forEach(placeholder => {
      console.log(`      • ${placeholder}`);
    });
  } else {
    console.log('   ❌ manifest.json has issues:');
    manifestResult.issues.forEach(issue => {
      console.log(`      • ${issue}`);
    });
  }
  
  // Check icon files
  console.log('\n🎨 Icon File Analysis:');
  const colorIconSize = getFileSize('icon-color.png');
  const outlineIconSize = getFileSize('icon-outline.png');
  
  if (colorIconSize > 0) {
    console.log(`   ✅ icon-color.png (${colorIconSize} bytes)`);
    if (colorIconSize < 1000) {
      console.log('      ⚠️  File is very small - likely a placeholder');
    }
  } else {
    console.log('   ❌ icon-color.png missing');
  }
  
  if (outlineIconSize > 0) {
    console.log(`   ✅ icon-outline.png (${outlineIconSize} bytes)`);
    if (outlineIconSize < 500) {
      console.log('      ⚠️  File is very small - likely a placeholder');
    }
  } else {
    console.log('   ❌ icon-outline.png missing');
  }
  
  // Overall status
  console.log('\n📊 Overall Status:');
  
  if (allRequiredPresent && manifestResult.valid) {
    if (manifestResult.placeholders.length === 0) {
      console.log('   🎉 Boilerplate is complete and ready to package!');
      console.log('   📦 Run: node package-teams-app.js');
    } else {
      console.log('   ⚠️  Boilerplate is functional but needs customization');
      console.log('   🔧 Run: node setup-teams-integration.js');
    }
  } else {
    console.log('   ❌ Boilerplate has issues that need fixing');
    
    if (!allRequiredPresent) {
      console.log('   📝 Create missing files first');
    }
    
    if (!manifestResult.valid) {
      console.log('   📄 Fix manifest.json issues');
    }
  }
  
  // Next steps
  console.log('\n🚀 Quick Start Options:');
  console.log('   • Interactive setup: node setup-teams-integration.js');
  console.log('   • Generate icons: node create-icons.cjs');
  console.log('   • Create package: node package-teams-app.js');
  console.log('   • View docs: cat README.md');
  console.log('   • Quick guide: cat GETTING-STARTED.md');
  
  console.log('\n📚 Documentation:');
  console.log('   • Complete guide: README.md');
  console.log('   • Quick start: GETTING-STARTED.md');
  console.log('   • Microsoft Teams: https://docs.microsoft.com/en-us/microsoftteams/platform/');
}

function main() {
  displayResults();
}

// Run verification
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}