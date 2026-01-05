# Icon Generator

Generates NectMe app icons with an infinity flower (π-inspired) design.

## Setup

```bash
# Install dependencies
pip install -r requirements.txt
```

Or simply:
```bash
pip install Pillow
```

## Usage

```bash
# From the client directory
python scripts/generate_icons.py
```

Or from the scripts directory:
```bash
cd scripts
python generate_icons.py
```

## Output

Icons will be generated in the `build/` directory:

- `icon.png` (512x512) - For Linux
- `icon.ico` - For Windows (multi-size)
- `icon.iconset/` - For macOS (needs conversion to .icns)

## macOS Icon Conversion

On macOS, convert the iconset to .icns:

```bash
cd build
iconutil -c icns icon.iconset -o icon.icns
```

Or use the provided script:
```bash
./build/convert_to_icns.sh
```

## Design

The icon features:
- **Infinity symbol (∞)** - Represents connection/networking
- **Floral elements** - Decorative petals around the symbol
- **π inspiration** - Subtle pi symbol elements
- **Gradient colors** - Primary indigo (#6366f1) with purple accents
- **Dark background** - Matches app theme (#0a0a0a)

## Customization

Edit `generate_icons.py` to customize:
- Colors (PRIMARY_COLOR, ACCENT_COLOR, etc.)
- Size and proportions
- Design elements
- Background color

