#!/usr/bin/env python3
"""
Create proper Teams icons with correct dimensions
Teams requires:
- Color icon: 192x192 pixels PNG
- Outline icon: 32x32 pixels PNG
"""

from PIL import Image, ImageDraw
import os

def create_color_icon():
    """Create 192x192 color icon for Teams"""
    size = (192, 192)
    img = Image.new('RGBA', size, (59, 130, 246, 255))  # Blue background
    draw = ImageDraw.Draw(img)
    
    # Draw feedback/comment bubble
    bubble_size = 120
    x = (size[0] - bubble_size) // 2
    y = (size[1] - bubble_size) // 2
    
    # Main bubble
    draw.ellipse([x, y, x + bubble_size, y + bubble_size], 
                fill=(255, 255, 255, 255), outline=None)
    
    # Small tail for speech bubble
    tail_points = [
        (x + bubble_size // 2, y + bubble_size),
        (x + bubble_size // 2 + 15, y + bubble_size + 15),
        (x + bubble_size // 2 - 15, y + bubble_size + 15)
    ]
    draw.polygon(tail_points, fill=(255, 255, 255, 255))
    
    # Add pencil/edit icon inside
    pencil_size = 40
    px = x + (bubble_size - pencil_size) // 2
    py = y + (bubble_size - pencil_size) // 2
    
    # Pencil body
    draw.rectangle([px, py + 10, px + 8, py + pencil_size], 
                  fill=(59, 130, 246, 255))
    # Pencil tip
    draw.polygon([
        (px, py + 10),
        (px + 8, py + 10),
        (px + 4, py)
    ], fill=(255, 165, 0, 255))  # Orange tip
    
    img.save('teams/icon-color.png', 'PNG')
    print("✅ Created color icon: 192x192 PNG")

def create_outline_icon():
    """Create 32x32 outline icon for Teams"""
    size = (32, 32)
    img = Image.new('RGBA', size, (0, 0, 0, 0))  # Transparent background
    draw = ImageDraw.Draw(img)
    
    # Draw simple feedback bubble outline
    bubble_size = 24
    x = (size[0] - bubble_size) // 2
    y = (size[1] - bubble_size) // 2 - 2
    
    # Main bubble outline
    draw.ellipse([x, y, x + bubble_size, y + bubble_size], 
                outline=(0, 0, 0, 255), width=2, fill=None)
    
    # Small tail
    tail_points = [
        (x + bubble_size // 2, y + bubble_size),
        (x + bubble_size // 2 + 4, y + bubble_size + 4),
        (x + bubble_size // 2 - 4, y + bubble_size + 4)
    ]
    draw.polygon(tail_points, outline=(0, 0, 0, 255), width=1)
    
    # Add small edit mark inside
    mark_size = 8
    mx = x + (bubble_size - mark_size) // 2
    my = y + (bubble_size - mark_size) // 2
    draw.line([mx, my + mark_size, mx + mark_size, my], 
             fill=(0, 0, 0, 255), width=2)
    
    img.save('teams/icon-outline.png', 'PNG')
    print("✅ Created outline icon: 32x32 PNG")

def main():
    print("🎨 Creating Teams-compliant icons...")
    
    # Ensure teams directory exists
    os.makedirs('teams', exist_ok=True)
    
    try:
        create_color_icon()
        create_outline_icon()
        
        print("\n📋 Icon Requirements Met:")
        print("   ✅ Color icon: 192x192 pixels PNG")
        print("   ✅ Outline icon: 32x32 pixels PNG")
        print("   ✅ Files saved to teams/ directory")
        
        # Verify file sizes
        color_size = os.path.getsize('teams/icon-color.png')
        outline_size = os.path.getsize('teams/icon-outline.png')
        
        print(f"\n📊 File Sizes:")
        print(f"   Color icon: {color_size:,} bytes")
        print(f"   Outline icon: {outline_size:,} bytes")
        
        if color_size > 50000:  # 50KB limit
            print("⚠️  Warning: Color icon might be too large for Teams")
        
        print("\n🎉 Icons ready for Teams packaging!")
        
    except Exception as e:
        print(f"❌ Error creating icons: {e}")
        print("\nFallback: You can create icons manually:")
        print("- Color icon: 192x192 PNG with your branding")
        print("- Outline icon: 32x32 PNG monochrome version")

if __name__ == "__main__":
    main()