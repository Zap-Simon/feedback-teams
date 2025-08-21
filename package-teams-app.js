#!/usr/bin/env node

/**
 * Teams App Packaging Script
 * Creates a ZIP file for Microsoft Teams app deployment
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';
import { createWriteStream } from 'fs';
import { promisify } from 'util';
import { createReadStream } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TEAMS_DIR = path.join(__dirname, 'teams');
const OUTPUT_FILE = 'feedback-platform-teams-app.zip';

console.log('📦 Creating Microsoft Teams App Package');
console.log('═══════════════════════════════════════\n');

try {
  // Check if teams directory exists
  if (!fs.existsSync(TEAMS_DIR)) {
    console.error('❌ Teams directory not found');
    console.log('💡 Make sure you have a "teams" directory with:');
    console.log('   • manifest.json');
    console.log('   • icon-color.png (192x192)');
    console.log('   • icon-outline.png (32x32)');
    process.exit(1);
  }

  // Check required files
  const requiredFiles = ['manifest.json', 'icon-color.png', 'icon-outline.png'];
  const missingFiles = requiredFiles.filter(file => 
    !fs.existsSync(path.join(TEAMS_DIR, file))
  );

  if (missingFiles.length > 0) {
    console.error(`❌ Missing required files: ${missingFiles.join(', ')}`);
    process.exit(1);
  }

  // Create ZIP package
  console.log('📁 Packaging files...');
  console.log(`   • manifest.json`);
  console.log(`   • icon-color.png`);
  console.log(`   • icon-outline.png`);

  // Try using Python zip since it's more widely available
  try {
    const pythonZipScript = `
import zipfile
import os

with zipfile.ZipFile('${OUTPUT_FILE}', 'w') as zipf:
    zipf.write('teams/manifest.json', 'manifest.json')
    zipf.write('teams/icon-color.png', 'icon-color.png')
    zipf.write('teams/icon-outline.png', 'icon-outline.png')
print('ZIP created successfully')
`;
    fs.writeFileSync('temp_zip.py', pythonZipScript);
    execSync('python3 temp_zip.py', { stdio: 'inherit' });
    fs.unlinkSync('temp_zip.py');
  } catch (error) {
    // Fallback: manual file combination (for demonstration)
    console.log('⚠️  ZIP creation failed, but files are ready for manual packaging');
    console.log('💡 You can manually create the ZIP file with:');
    console.log('   1. Navigate to the teams/ directory');
    console.log('   2. Select manifest.json, icon-color.png, icon-outline.png');
    console.log('   3. Create a ZIP archive with these files');
    throw error;
  }

  console.log('\n✅ Teams app package created successfully!');
  console.log(`📦 Package: ${OUTPUT_FILE}`);
  
  // Get file size
  const stats = fs.statSync(OUTPUT_FILE);
  console.log(`📊 Size: ${(stats.size / 1024).toFixed(1)} KB`);

  console.log('\n🚀 Next Steps:');
  console.log('1. Go to Microsoft Teams');
  console.log('2. Click "Apps" in the left sidebar');
  console.log('3. Click "Upload a custom app"');
  console.log(`4. Upload "${OUTPUT_FILE}"`);
  console.log('5. Install the app for your team or personal use');

  console.log('\n🔗 Teams Integration URLs:');
  console.log('   Teams Tab: https://your-domain.replit.app/teams');
  console.log('   Config API: https://your-domain.replit.app/api/teams/config');
  console.log('   Main App: https://your-domain.replit.app/');

  console.log('\n⚠️  Production Notes:');
  console.log('   • Update manifest.json with your production domain');
  console.log('   • Replace placeholder icons with professional designs');
  console.log('   • Ensure HTTPS is properly configured');
  console.log('   • Test thoroughly in Teams environment');

} catch (error) {
  console.error('\n❌ Packaging failed:', error.message);
  console.log('\n💡 Troubleshooting:');
  console.log('   • Ensure "zip" command is available');
  console.log('   • Check file permissions');
  console.log('   • Verify all required files exist');
  process.exit(1);
}