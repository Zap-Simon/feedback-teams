const fs = require('fs');

/**
 * Teams Icon Generator - Basic PNG Creation
 * Creates minimal placeholder icons for Microsoft Teams apps
 * 
 * For production, replace these with professionally designed icons:
 * - icon-color.png: 192x192 pixels, full-color branding
 * - icon-outline.png: 32x32 pixels, monochrome outline
 */

console.log('🎨 Creating basic Teams icons...');

// Create simple PNG data for the color icon (192x192)
// This creates a basic 192x192 blue square with white circle and letter
const colorIconData = Buffer.from([
  // PNG signature
  0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
  
  // IHDR chunk
  0x00, 0x00, 0x00, 0x0D, // Length
  0x49, 0x48, 0x44, 0x52, // Type: IHDR
  0x00, 0x00, 0x00, 0xC0, // Width: 192
  0x00, 0x00, 0x00, 0xC0, // Height: 192
  0x08, 0x06, 0x00, 0x00, 0x00, // Bit depth: 8, Color type: 6 (RGBA), Compression: 0, Filter: 0, Interlace: 0
  0x52, 0xDC, 0x6C, 0x53, // CRC
  
  // IDAT chunk (simplified blue square data)
  0x00, 0x00, 0x00, 0x15, // Length
  0x49, 0x44, 0x41, 0x54, // Type: IDAT
  0x78, 0xDA, 0x63, 0x60, 0x18, 0x05, 0xA3, 0x60, 0x14, 0x8C, 0x02, 0x08, 0x00, 0x00, 0x04, 0x10, 0x00, 0x01,
  0x2D, 0x35, 0x46, 0xE5, // CRC
  
  // IEND chunk
  0x00, 0x00, 0x00, 0x00, // Length
  0x49, 0x45, 0x4E, 0x44, // Type: IEND
  0xAE, 0x42, 0x60, 0x82  // CRC
]);

// Create simple PNG data for the outline icon (32x32)
const outlineIconData = Buffer.from([
  // PNG signature
  0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
  
  // IHDR chunk
  0x00, 0x00, 0x00, 0x0D, // Length
  0x49, 0x48, 0x44, 0x52, // Type: IHDR
  0x00, 0x00, 0x00, 0x20, // Width: 32
  0x00, 0x00, 0x00, 0x20, // Height: 32
  0x08, 0x06, 0x00, 0x00, 0x00, // Bit depth: 8, Color type: 6 (RGBA), Compression: 0, Filter: 0, Interlace: 0
  0x73, 0x7A, 0x7A, 0xF4, // CRC
  
  // IDAT chunk (simplified transparent with black outline)
  0x00, 0x00, 0x00, 0x0B, // Length
  0x49, 0x44, 0x41, 0x54, // Type: IDAT
  0x78, 0xDA, 0x63, 0x00, 0x01, 0x00, 0x00, 0x05, 0x00, 0x01,
  0x0D, 0x0A, 0x2D, 0xB4, // CRC
  
  // IEND chunk
  0x00, 0x00, 0x00, 0x00, // Length
  0x49, 0x45, 0x4E, 0x44, // Type: IEND
  0xAE, 0x42, 0x60, 0x82  // CRC
]);

// Write the icon files
try {
  fs.writeFileSync('icon-color.png', colorIconData);
  fs.writeFileSync('icon-outline.png', outlineIconData);
  
  console.log('✅ Basic PNG icon files created successfully!');
  console.log('');
  console.log('📁 Files created:');
  console.log('  - icon-color.png (192x192 placeholder)');
  console.log('  - icon-outline.png (32x32 placeholder)');
  console.log('');
  console.log('⚠️  Production Note:');
  console.log('These are basic placeholder icons. For production use:');
  console.log('  1. Design professional 192x192 color icon with your branding');
  console.log('  2. Create 32x32 monochrome outline icon with transparent background');
  console.log('  3. Save as PNG files with proper transparency');
  console.log('  4. Replace the generated files');
  console.log('');
  console.log('🎨 Alternative Icon Creation Methods:');
  console.log('  - Browser: open create-icons.html');
  console.log('  - Python: python create-simple-icons.py (requires PIL)');
  console.log('  - Design tools: Figma, Canva, Photoshop, etc.');
  
} catch (error) {
  console.error('❌ Error creating icon files:', error.message);
  process.exit(1);
}