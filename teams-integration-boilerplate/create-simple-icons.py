#!/usr/bin/env python3
"""
Microsoft Teams Icon Generator - Python Version
Creates professional-looking icons for Teams apps using PIL

Requirements:
    pip install Pillow

Usage:
    python create-simple-icons.py [--text TEXT] [--color COLOR]
    
Examples:
    python create-simple-icons.py
    python create-simple-icons.py --text "MT" --color "#FF5722"
    python create-simple-icons.py --text "🚀" --color "#9C27B0"
"""

import argparse
import sys
from PIL import Image, ImageDraw, ImageFont
import os

def create_color_icon(text="A", bg_color="#3B82F6", circle_color="#FFFFFF", text_color="#3B82F6", size=192):
    """Create the color icon (192x192) for Teams app gallery"""
    
    # Convert hex colors to RGB tuples
    def hex_to_rgb(hex_color):
        hex_color = hex_color.lstrip('#')
        return tuple(int(hex_color[i:i+2], 16) for i in (0, 2, 4))
    
    bg_rgb = hex_to_rgb(bg_color)
    circle_rgb = hex_to_rgb(circle_color)
    text_rgb = hex_to_rgb(text_color)
    
    # Create image with background color
    img = Image.new('RGBA', (size, size), bg_rgb + (255,))
    draw = ImageDraw.Draw(img)
    
    # Draw white circle in center
    circle_radius = int(size * 0.36)  # ~70 pixels for 192x192
    center = size // 2
    circle_bbox = [
        center - circle_radius,
        center - circle_radius,
        center + circle_radius,
        center + circle_radius
    ]
    draw.ellipse(circle_bbox, fill=circle_rgb + (255,))
    
    # Add text in center
    try:
        # Try to load a nice font
        font_size = int(size * 0.42)  # ~80 pixels for 192x192
        try:
            # Try common system fonts
            for font_name in ['arial.ttf', 'Arial.ttf', 'helvetica.ttf', 'DejaVuSans.ttf']:
                try:
                    font = ImageFont.truetype(font_name, font_size)
                    break
                except:
                    continue
            else:
                # Fallback to default font
                font = ImageFont.load_default()
        except:
            font = ImageFont.load_default()
        
        # Get text bounding box for centering
        bbox = draw.textbbox((0, 0), text, font=font)
        text_width = bbox[2] - bbox[0]
        text_height = bbox[3] - bbox[1]
        
        # Center the text
        x = (size - text_width) // 2
        y = (size - text_height) // 2
        
        draw.text((x, y), text, fill=text_rgb + (255,), font=font)
        
    except Exception as e:
        print(f"⚠️  Font loading issue: {e}")
        # Fallback: simple text without custom font
        draw.text((center, center), text, fill=text_rgb + (255,), anchor="mm")
    
    return img

def create_outline_icon(text="A", outline_color="#000000", text_color="#000000", size=32):
    """Create the outline icon (32x32) for Teams sidebar"""
    
    def hex_to_rgb(hex_color):
        hex_color = hex_color.lstrip('#')
        return tuple(int(hex_color[i:i+2], 16) for i in (0, 2, 4))
    
    outline_rgb = hex_to_rgb(outline_color)
    text_rgb = hex_to_rgb(text_color)
    
    # Create transparent image
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    # Draw circle outline
    circle_radius = int(size * 0.44)  # ~14 pixels for 32x32
    center = size // 2
    outline_width = max(1, size // 16)  # 2 pixels for 32x32
    
    circle_bbox = [
        center - circle_radius,
        center - circle_radius,
        center + circle_radius,
        center + circle_radius
    ]
    draw.ellipse(circle_bbox, outline=outline_rgb + (255,), width=outline_width)
    
    # Add text in center
    try:
        font_size = int(size * 0.5)  # ~16 pixels for 32x32
        try:
            for font_name in ['arial.ttf', 'Arial.ttf', 'helvetica.ttf', 'DejaVuSans.ttf']:
                try:
                    font = ImageFont.truetype(font_name, font_size)
                    break
                except:
                    continue
            else:
                font = ImageFont.load_default()
        except:
            font = ImageFont.load_default()
        
        # Center text
        bbox = draw.textbbox((0, 0), text, font=font)
        text_width = bbox[2] - bbox[0]
        text_height = bbox[3] - bbox[1]
        
        x = (size - text_width) // 2
        y = (size - text_height) // 2
        
        draw.text((x, y), text, fill=text_rgb + (255,), font=font)
        
    except Exception as e:
        print(f"⚠️  Font loading issue: {e}")
        draw.text((center, center), text, fill=text_rgb + (255,), anchor="mm")
    
    return img

def main():
    parser = argparse.ArgumentParser(description='Generate Microsoft Teams app icons')
    parser.add_argument('--text', default='A', help='Text to display in icons (default: A)')
    parser.add_argument('--color', default='#3B82F6', help='Primary color (hex, default: #3B82F6)')
    parser.add_argument('--output-dir', default='.', help='Output directory (default: current)')
    
    args = parser.parse_args()
    
    print('🎨 Creating Microsoft Teams icons...')
    print(f'   Text: "{args.text}"')
    print(f'   Color: {args.color}')
    print()
    
    try:
        # Create color icon (192x192)
        print('📝 Creating color icon (192×192)...')
        color_icon = create_color_icon(
            text=args.text,
            bg_color=args.color,
            circle_color="#FFFFFF",
            text_color=args.color
        )
        
        color_path = os.path.join(args.output_dir, 'icon-color.png')
        color_icon.save(color_path, 'PNG')
        print(f'✅ Saved: {color_path}')
        
        # Create outline icon (32x32)
        print('📝 Creating outline icon (32×32)...')
        outline_icon = create_outline_icon(
            text=args.text,
            outline_color="#000000",
            text_color="#000000"
        )
        
        outline_path = os.path.join(args.output_dir, 'icon-outline.png')
        outline_icon.save(outline_path, 'PNG')
        print(f'✅ Saved: {outline_path}')
        
        print()
        print('🎉 Icons created successfully!')
        print()
        print('📋 Next Steps:')
        print('  1. Review the generated PNG files')
        print('  2. Update manifest.json with your app details')
        print('  3. Run: node package-teams-app.js')
        print('  4. Upload the ZIP to Microsoft Teams')
        print()
        print('💡 Customization Tips:')
        print('  • Use brand colors with --color "#YOURCOLOR"')
        print('  • Try initials with --text "AB"')
        print('  • Use emoji with --text "🚀"')
        print('  • For production, consider professional design tools')
        
    except ImportError:
        print('❌ Error: PIL (Pillow) not installed')
        print()
        print('Install with:')
        print('  pip install Pillow')
        print()
        print('Alternative icon creation methods:')
        print('  • node create-icons.js')
        print('  • open create-icons.html in browser')
        sys.exit(1)
        
    except Exception as e:
        print(f'❌ Error creating icons: {e}')
        print()
        print('Alternative solutions:')
        print('  • Try: node create-icons.js')
        print('  • Open: create-icons.html in browser')
        print('  • Use online icon generators')
        sys.exit(1)

if __name__ == '__main__':
    main()