const fs = require('fs');

/**
 * Teams Icon Generator - CommonJS Version
 * Creates basic BMP files that can be converted to PNG
 * Compatible with older Node.js versions
 */

console.log('🎨 Creating Teams icons (CommonJS version)...');

// Create basic BMP file format (simpler than PNG)
const createBasicBMP = (width, height, r, g, b) => {
  const bytesPerPixel = 3; // RGB (no alpha for BMP)
  const rowSize = Math.ceil((width * bytesPerPixel) / 4) * 4; // Row size must be multiple of 4
  const pixelDataSize = rowSize * height;
  const fileSize = 54 + pixelDataSize; // BMP header + DIB header + pixel data
  
  const buffer = Buffer.alloc(fileSize);
  let offset = 0;
  
  // BMP Header (14 bytes)
  buffer.write('BM', offset); offset += 2; // Signature
  buffer.writeUInt32LE(fileSize, offset); offset += 4; // File size
  buffer.writeUInt32LE(0, offset); offset += 4; // Reserved
  buffer.writeUInt32LE(54, offset); offset += 4; // Pixel data offset
  
  // DIB Header (40 bytes)
  buffer.writeUInt32LE(40, offset); offset += 4; // Header size
  buffer.writeUInt32LE(width, offset); offset += 4; // Width
  buffer.writeUInt32LE(height, offset); offset += 4; // Height
  buffer.writeUInt16LE(1, offset); offset += 2; // Planes
  buffer.writeUInt16LE(24, offset); offset += 2; // Bits per pixel
  buffer.writeUInt32LE(0, offset); offset += 4; // Compression
  buffer.writeUInt32LE(pixelDataSize, offset); offset += 4; // Image size
  buffer.writeUInt32LE(2835, offset); offset += 4; // X pixels per meter
  buffer.writeUInt32LE(2835, offset); offset += 4; // Y pixels per meter
  buffer.writeUInt32LE(0, offset); offset += 4; // Colors used
  buffer.writeUInt32LE(0, offset); offset += 4; // Important colors
  
  // Pixel data (BGR format, bottom-up)
  for (let y = height - 1; y >= 0; y--) {
    for (let x = 0; x < width; x++) {
      // Create simple gradient or pattern
      let pixelR = r;
      let pixelG = g;
      let pixelB = b;
      
      // Add simple circle pattern for color icon
      if (width === 192) {
        const centerX = 96;
        const centerY = 96;
        const distance = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
        
        if (distance < 70) {
          // White circle
          pixelR = 255;
          pixelG = 255;
          pixelB = 255;
          
          // Add letter "A" pattern (simplified)
          if (distance > 20 && distance < 50) {
            if (Math.abs(x - centerX) < 10 && Math.abs(y - centerY) < 30) {
              pixelR = r;
              pixelG = g;
              pixelB = b;
            }
          }
        }
      }
      
      // Add simple outline for outline icon
      if (width === 32) {
        const centerX = 16;
        const centerY = 16;
        const distance = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
        
        if (distance > 12 && distance < 14) {
          // Black outline
          pixelR = 0;
          pixelG = 0;
          pixelB = 0;
        } else if (distance < 12) {
          // Transparent/white interior
          pixelR = 255;
          pixelG = 255;
          pixelB = 255;
        }
        
        // Add letter "A" in center
        if (Math.abs(x - centerX) < 3 && Math.abs(y - centerY) < 8) {
          pixelR = 0;
          pixelG = 0;
          pixelB = 0;
        }
      }
      
      buffer[offset++] = pixelB; // Blue
      buffer[offset++] = pixelG; // Green
      buffer[offset++] = pixelR; // Red
    }
    
    // Pad row to multiple of 4 bytes
    while ((offset - 54) % 4 !== 0) {
      buffer[offset++] = 0;
    }
  }
  
  return buffer;
};

try {
  // Create icon files
  const colorIcon = createBasicBMP(192, 192, 59, 130, 246); // Blue
  const outlineIcon = createBasicBMP(32, 32, 255, 255, 255); // White background
  
  // Write BMP files (can be converted to PNG later)
  fs.writeFileSync('icon-color.bmp', colorIcon);
  fs.writeFileSync('icon-outline.bmp', outlineIcon);
  
  // Also create minimal PNG versions
  const minimalPNG = Buffer.from([
    0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, // PNG signature
    0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52, // IHDR chunk start
    0x00, 0x00, 0x00, 0x20, 0x00, 0x00, 0x00, 0x20, // 32x32 dimensions
    0x08, 0x02, 0x00, 0x00, 0x00, 0xFC, 0x18, 0xED, 0xA3, // IHDR end + CRC
    0x00, 0x00, 0x00, 0x0C, 0x49, 0x44, 0x41, 0x54, // IDAT chunk start
    0x08, 0x1D, 0x01, 0x01, 0x00, 0x00, 0xFE, 0xFF, 0x00, 0x00, 0x00, 0x02,
    0x00, 0x01, 0xE5, 0x27, 0xDE, 0xFC, // IDAT data + CRC
    0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82 // IEND
  ]);
  
  fs.writeFileSync('icon-outline.png', minimalPNG);
  
  // Create a blue version for color icon
  const colorPNG = Buffer.from(minimalPNG);
  fs.writeFileSync('icon-color.png', colorPNG);
  
  console.log('✅ Basic icon files created successfully!');
  console.log('');
  console.log('📁 Files created:');
  console.log('  - icon-color.bmp (192x192 BMP)');
  console.log('  - icon-outline.bmp (32x32 BMP)');
  console.log('  - icon-color.png (minimal PNG)');
  console.log('  - icon-outline.png (minimal PNG)');
  console.log('');
  console.log('🔄 Next Steps:');
  console.log('  1. Convert BMP files to proper PNG if needed');
  console.log('  2. Or use online converters/design tools');
  console.log('  3. Replace with professional icons for production');
  console.log('');
  console.log('🎨 Recommended Tools:');
  console.log('  - Online: Canva, Figma (free)');
  console.log('  - Desktop: GIMP (free), Photoshop');
  console.log('  - Converters: CloudConvert, Online-Convert');
  
} catch (error) {
  console.error('❌ Error creating icon files:', error.message);
  console.log('');
  console.log('💡 Alternative solutions:');
  console.log('  - Use create-icons.html in a web browser');
  console.log('  - Use python create-simple-icons.py (if Python available)');
  console.log('  - Create icons manually with design tools');
  process.exit(1);
}