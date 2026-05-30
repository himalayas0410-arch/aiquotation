import uvicorn
import sys

if __name__ == "__main__":
    if getattr(sys, 'frozen', False):
        # Packaged mode: import app directly and run without reload
        from app.main import app
        uvicorn.run(app, host="127.0.0.1", port=8000)
    else:
        # Development mode: run with reload
        uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
