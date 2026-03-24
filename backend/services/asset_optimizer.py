import os
import subprocess
import asyncio
import uuid

class AssetOptimizer:
    """
    Service to handle 3D asset optimization using gltf-pipeline.
    Specifically targets Draco compression to reduce file size for mobile AR.
    """
    
    def __init__(self, output_dir: str = "backend/static/assets/optimized"):
        self.output_dir = output_dir
        os.makedirs(self.output_dir, exist_ok=True)

    async def compress_glb(self, input_path: str) -> str:
        """
        Compresses a .glb file using Draco compression.
        Returns the path to the optimized file.
        """
        if not os.path.exists(input_path):
            print(f"[Optimizer] Input file not found: {input_path}")
            return input_path

        file_id = str(uuid.uuid4())[:8]
        filename = os.path.basename(input_path)
        output_filename = f"opt_{file_id}_{filename}"
        output_path = os.path.join(self.output_dir, output_filename)

        print(f"[Optimizer] Compressing {filename} -> {output_filename}...")
        
        try:
            # Command: npx gltf-pipeline -i input.glb -o output.glb -d
            # -d flag enables Draco compression
            cmd = [
                "npx", "-y", "gltf-pipeline",
                "-i", input_path,
                "-o", output_path,
                "-d"
            ]
            
            # Using asyncio.create_subprocess_exec for non-blocking execution
            process = await asyncio.create_subprocess_exec(
                *cmd,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE
            )
            
            stdout, stderr = await process.communicate()
            
            if process.returncode == 0:
                print(f"[Optimizer] Success! Optimized file saved to {output_path} ✅")
                # Compare sizes
                orig_size = os.path.getsize(input_path) / 1024
                opt_size = os.path.getsize(output_path) / 1024
                reduction = ((orig_size - opt_size) / orig_size) * 100
                print(f"[Optimizer] Reduction: {orig_size:.1f}KB -> {opt_size:.1f}KB ({reduction:.1f}%)")
                return output_path
            else:
                print(f"[Optimizer] Failed: {stderr.decode()}")
                return input_path

        except Exception as e:
            print(f"[Optimizer] Error during compression: {e}")
            return input_path

# Global singleton
asset_optimizer = AssetOptimizer()
