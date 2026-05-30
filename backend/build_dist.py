import subprocess
import sys
import os

def run_build():
    # Target file
    entry_point = "run.py"
    
    # Packaged output directory (desktop-shell/bin)
    output_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "desktop-shell", "bin"))
    os.makedirs(output_dir, exist_ok=True)
    
    pyinstaller_bin = os.path.join(os.path.dirname(os.path.abspath(__file__)), "venv", "Scripts", "pyinstaller.exe")
    if not os.path.exists(pyinstaller_bin):
        pyinstaller_bin = "pyinstaller" # fallback

    cmd = [
        pyinstaller_bin,
        "--clean",
        "--onefile",
        f"--distpath={output_dir}",
        "--name=backend",
        # Add hidden imports for libraries that use dynamic imports
        "--hidden-import=uvicorn.protocols.http.httptools_impl",
        "--hidden-import=uvicorn.protocols.http.auto",
        "--hidden-import=uvicorn.protocols.websockets.auto",
        "--hidden-import=uvicorn.logging",
        "--hidden-import=uvicorn.loops",
        "--hidden-import=uvicorn.loops.auto",
        "--hidden-import=uvicorn.loops.asyncio",
        "--hidden-import=email.mime.multipart",
        "--hidden-import=email.mime.text",
        "--hidden-import=sqlite3",
        "--hidden-import=passlib.handlers.bcrypt",
        # Standard dynamic routing submodules
        "--hidden-import=app.routers.auth",
        "--hidden-import=app.routers.products",
        "--hidden-import=app.routers.customers",
        "--hidden-import=app.routers.documents",
        "--hidden-import=app.routers.ocr",
        "--hidden-import=app.agents.extraction_agent",
        "--hidden-import=app.agents.matching_agent",
        "--hidden-import=app.agents.quotation_agent",
        "--hidden-import=app.agents.proposal_agent",
        # Entry point
        entry_point
    ]
    
    print("Running PyInstaller command:")
    print(" ".join(cmd))
    
    subprocess.check_call(cmd)
    print("PyInstaller build finished successfully!")

if __name__ == "__main__":
    run_build()
