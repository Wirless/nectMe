#!/usr/bin/env python3
"""
NectMe Icon Generator
Generates infinity flower (π-inspired) icons for Windows, macOS, and Linux
"""

import os
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math

# Color scheme matching the app theme
PRIMARY_COLOR = (99, 102, 241)  # #6366f1 - Indigo
PRIMARY_LIGHT = (129, 140, 248)  # #818cf8
PRIMARY_DARK = (79, 70, 229)  # #4f46e5
BG_COLOR = (10, 10, 10)  # #0a0a0a - Dark background
ACCENT_COLOR = (139, 92, 246)  # #8b5cf6 - Purple accent

def create_infinity_flower_icon(size: int) -> Image.Image:
    """
    Create an infinity flower icon - combines infinity symbol (∞) with floral elements
    and a subtle π inspiration
    """
    # Create image with transparency
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    center_x, center_y = size // 2, size // 2
    radius = size * 0.35
    
    # Draw infinity symbol (∞) with floral decoration
    def draw_infinity_symbol():
        """Draw the infinity symbol as the base"""
        # Infinity symbol parametric equation
        loop_radius = radius * 0.35
        num_points = 300
        thickness = max(int(size * 0.06), 2)
        
        # Create smooth infinity path
        points = []
        for i in range(num_points):
            t = (i / num_points) * 2 * math.pi
            # Parametric equation for infinity symbol (lemniscate of Bernoulli)
            scale = loop_radius
            x = scale * math.cos(t) / (1 + math.sin(t)**2)
            y = scale * math.sin(t) * math.cos(t) / (1 + math.sin(t)**2)
            points.append((center_x + x, center_y + y))
        
        # Draw infinity symbol with gradient
        for i in range(len(points) - 1):
            # Create gradient effect
            progress = i / len(points)
            # Blend between primary and light colors
            r = int(PRIMARY_COLOR[0] * (1 - progress * 0.5) + PRIMARY_LIGHT[0] * (progress * 0.5))
            g = int(PRIMARY_COLOR[1] * (1 - progress * 0.5) + PRIMARY_LIGHT[1] * (progress * 0.5))
            b = int(PRIMARY_COLOR[2] * (1 - progress * 0.5) + PRIMARY_LIGHT[2] * (progress * 0.5))
            color = (r, g, b, 255)
            
            # Draw line segment
            if i < len(points) - 1:
                draw.line([points[i], points[i + 1]], fill=color, width=thickness)
        
        # Add highlight/glow on top
        highlight_thickness = max(int(thickness * 0.3), 1)
        highlight_points = []
        for i in range(0, len(points), 3):  # Sample every 3rd point
            t = (i / num_points) * 2 * math.pi
            scale = loop_radius * 0.95  # Slightly smaller
            x = scale * math.cos(t) / (1 + math.sin(t)**2)
            y = scale * math.sin(t) * math.cos(t) / (1 + math.sin(t)**2)
            highlight_points.append((center_x + x, center_y + y))
        
        for i in range(len(highlight_points) - 1):
            draw.line(
                [highlight_points[i], highlight_points[i + 1]],
                fill=(*PRIMARY_LIGHT, 180),
                width=highlight_thickness
            )
    
    def draw_floral_elements():
        """Add floral/petal elements around the infinity symbol"""
        num_petals = 6
        petal_size = radius * 0.12
        petal_distance = radius * 0.65
        
        for i in range(num_petals):
            angle = (i / num_petals) * 2 * math.pi
            petal_x = center_x + petal_distance * math.cos(angle)
            petal_y = center_y + petal_distance * math.sin(angle)
            
            # Draw decorative petals (simplified as small circles/ovals)
            # Create petal shape using ellipse
            petal_color = (
                int(PRIMARY_LIGHT[0] * 0.5),
                int(PRIMARY_LIGHT[1] * 0.5),
                int(PRIMARY_LIGHT[2] * 0.5),
                120  # Semi-transparent
            )
            
            # Draw petal as rotated ellipse
            petal_bbox = [
                petal_x - petal_size,
                petal_y - petal_size * 0.6,
                petal_x + petal_size,
                petal_y + petal_size * 0.6
            ]
            
            # Create temporary image for rotation
            petal_img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
            petal_draw = ImageDraw.Draw(petal_img)
            petal_draw.ellipse(petal_bbox, fill=petal_color)
            
            # Rotate petal
            rotated = petal_img.rotate(math.degrees(angle), center=(petal_x, petal_y))
            img.paste(rotated, (0, 0), rotated)
    
    def draw_pi_inspiration():
        """Add subtle π symbol elements"""
        # Draw small π symbol in the center or as accent
        pi_size = size * 0.12
        pi_x = center_x
        pi_y = center_y - radius * 0.2
        
        # Draw a stylized π (simplified as two vertical lines with a horizontal)
        pi_color = (*ACCENT_COLOR, 150)  # Semi-transparent purple
        line_width = int(size * 0.02)
        
        # Left vertical
        draw.rectangle(
            [pi_x - pi_size * 0.4, pi_y - pi_size * 0.5, 
             pi_x - pi_size * 0.3, pi_y + pi_size * 0.5],
            fill=pi_color
        )
        # Right vertical
        draw.rectangle(
            [pi_x + pi_size * 0.3, pi_y - pi_size * 0.5,
             pi_x + pi_size * 0.4, pi_y + pi_size * 0.5],
            fill=pi_color
        )
        # Horizontal top
        draw.rectangle(
            [pi_x - pi_size * 0.4, pi_y - pi_size * 0.5,
             pi_x + pi_size * 0.4, pi_y - pi_size * 0.4],
            fill=pi_color
        )
    
    # Draw all elements in order
    draw_floral_elements()  # Background petals
    draw_infinity_symbol()   # Main infinity symbol
    draw_pi_inspiration()    # Pi accent
    
    # Add subtle outer glow effect
    glow_layer = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glow_layer)
    
    # Draw soft glow circles at key points of the infinity symbol
    glow_points = [
        (center_x - radius * 0.3, center_y),
        (center_x + radius * 0.3, center_y),
        (center_x, center_y - radius * 0.15),
        (center_x, center_y + radius * 0.15),
    ]
    
    for gx, gy in glow_points:
        # Multiple layers for soft glow
        for layer in range(3):
            glow_size = radius * (0.12 + layer * 0.05)
            opacity = 30 - layer * 10
            glow_color = (*PRIMARY_COLOR, max(opacity, 10))
            glow_draw.ellipse(
                [gx - glow_size, gy - glow_size, gx + glow_size, gy + glow_size],
                fill=glow_color
            )
    
    # Composite: glow behind main image
    img = Image.alpha_composite(glow_layer, img)
    
    return img

def create_icon_with_background(size: int, bg_color: tuple = None) -> Image.Image:
    """Create icon with optional background"""
    if bg_color is None:
        bg_color = BG_COLOR
    
    # Create base with background
    base = Image.new('RGBA', (size, size), (*bg_color, 255))
    
    # Create infinity flower
    icon = create_infinity_flower_icon(size)
    
    # Composite
    result = Image.alpha_composite(base, icon)
    return result

def generate_all_icons(output_dir: Path):
    """Generate all required icon formats and sizes"""
    output_dir.mkdir(parents=True, exist_ok=True)
    
    print(f"Generating icons in: {output_dir}")
    
    # Required sizes for different platforms
    sizes = {
        'png': [16, 32, 48, 64, 128, 256, 512, 1024],  # Linux and general use
        'ico': [16, 32, 48, 64, 128, 256],  # Windows
        'icns': [16, 32, 64, 128, 256, 512, 1024],  # macOS (will be converted)
    }
    
    # Generate PNG icons (for Linux and as source)
    print("Generating PNG icons...")
    png_images = []
    for size in sizes['png']:
        img = create_icon_with_background(size)
        png_path = output_dir / f'icon_{size}x{size}.png'
        img.save(png_path, 'PNG')
        png_images.append((size, img))
        print(f"  [OK] Created {png_path}")
    
    # Save main icon.png (512x512 for Linux)
    main_icon = create_icon_with_background(512)
    main_icon.save(output_dir / 'icon.png', 'PNG')
    print(f"  [OK] Created {output_dir / 'icon.png'}")
    
    # Generate Windows .ico file
    print("\nGenerating Windows .ico icon...")
    ico_images = []
    for size in sizes['ico']:
        img = create_icon_with_background(size)
        ico_images.append(img)
    
    # Ensure 256x256 is included (required by electron-builder)
    if 256 not in sizes['ico']:
        img_256 = create_icon_with_background(256)
        ico_images.append(img_256)
    
    # Save as ICO with multiple sizes
    # Use the largest image (256x256) as the base to ensure it's properly included
    ico_path = output_dir / 'icon.ico'
    largest_img = max(ico_images, key=lambda img: img.width)
    largest_img.save(
        ico_path,
        'ICO',
        sizes=[(img.width, img.height) for img in ico_images]
    )
    print(f"  [OK] Created {ico_path} with sizes: {[(img.width, img.height) for img in ico_images]}")
    
    # Generate macOS .icns file
    print("\nGenerating macOS .icns icon...")
    # Note: .icns requires special format, we'll create a .iconset directory
    iconset_dir = output_dir / 'icon.iconset'
    iconset_dir.mkdir(exist_ok=True)
    
    # macOS requires specific sizes and naming
    mac_sizes = {
        'icon_16x16.png': 16,
        'icon_16x16@2x.png': 32,
        'icon_32x32.png': 32,
        'icon_32x32@2x.png': 64,
        'icon_128x128.png': 128,
        'icon_128x128@2x.png': 256,
        'icon_256x256.png': 256,
        'icon_256x256@2x.png': 512,
        'icon_512x512.png': 512,
        'icon_512x512@2x.png': 1024,
    }
    
    for filename, size in mac_sizes.items():
        img = create_icon_with_background(size)
        img.save(iconset_dir / filename, 'PNG')
    
    print(f"  [OK] Created iconset in {iconset_dir}")
    print(f"  [NOTE] Convert to .icns using: iconutil -c icns {iconset_dir}")
    print(f"         Or use online tools to convert the iconset to icon.icns")
    
    # Create a simple script to help with macOS conversion
    convert_script = output_dir / 'convert_to_icns.sh'
    convert_script.write_text(f"""#!/bin/bash
# Convert iconset to .icns (macOS only)
iconutil -c icns "{iconset_dir}" -o "{output_dir / 'icon.icns'}"
echo "Created {output_dir / 'icon.icns'}"
""")
    try:
        convert_script.chmod(0o755)
    except:
        pass  # Windows doesn't support chmod
    print(f"  [OK] Created conversion script: {convert_script}")
    
    print("\n[SUCCESS] Icon generation complete!")
    print(f"\nGenerated files:")
    print(f"  - icon.png (512x512) - Linux")
    print(f"  - icon.ico - Windows")
    print(f"  - icon.iconset/ - macOS (convert to .icns)")
    print(f"\nPlace these files in the client/build/ directory")

def main():
    """Main entry point"""
    # Determine output directory
    script_dir = Path(__file__).parent
    project_root = script_dir.parent
    output_dir = project_root / 'build'
    
    # Check if PIL/Pillow is available
    try:
        from PIL import Image, ImageDraw, ImageFilter
    except ImportError:
        print("Error: PIL/Pillow is not installed")
        print("Install it with: pip install Pillow")
        sys.exit(1)
    
    # Set UTF-8 encoding for Windows compatibility
    if sys.platform == 'win32':
        import io
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
    
    print("NectMe Icon Generator")
    print("=" * 50)
    print("Generating infinity flower (pi-inspired) icons...")
    print()
    
    generate_all_icons(output_dir)
    
    print("\n" + "=" * 50)
    print("Done! Icons are ready in the build/ directory")

if __name__ == '__main__':
    main()

