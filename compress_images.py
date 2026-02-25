import os
from PIL import Image

public_dir = r"f:\Proyectos\Antigravity\DILO\frontend\public"

# Target sizes for specific massive images based on Lighthouse diagnostics
targets = {
    "mascot.png": (600, 600),
    "Dilo_documentacion.png": (600, 600),
    "Dilo_graficas.png": (600, 600),
    "Dilo_atareado.png": (600, 600),
    "Dilo_saludando.png": (600, 600),
    "og-image.png": (1200, 630), # Standard OG size
}

print("Starting image compression...")

for filename, size in targets.items():
    filepath = os.path.join(public_dir, filename)
    if os.path.exists(filepath):
        try:
            # Open existing image
            img = Image.open(filepath)
            
            # Print original size
            file_size_kb = os.path.getsize(filepath) / 1024
            print(f"Original {filename}: {img.size} - {file_size_kb:.1f} KB")
            
            # Resize
            img.thumbnail(size, Image.Resampling.LANCZOS)
            
            # Save it back as optimized WebP (and keep a PNG copy just in case)
            webp_path = filepath.replace(".png", ".webp")
            img.save(webp_path, "WEBP", quality=85, method=6)
            
            # Save over the original PNG with optimization
            img.save(filepath, "PNG", optimize=True)
            
            new_file_size_kb = os.path.getsize(filepath) / 1024
            webp_size_kb = os.path.getsize(webp_path) / 1024
            print(f"--> Compressed {filename}: {img.size} (PNG: {new_file_size_kb:.1f} KB | WEBP: {webp_size_kb:.1f} KB)")
            
        except Exception as e:
            print(f"Error processing {filename}: {e}")
    else:
        print(f"File not found: {filename}")

print("Done!")
