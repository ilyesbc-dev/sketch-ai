import os
import socket
import sys
import threading
import time
import webbrowser
from pathlib import Path

# Ensure backend package is importable both in source and frozen PyInstaller mode
if not getattr(sys, "frozen", False):
    sys.path.insert(0, str(Path(__file__).resolve().parent / "backend"))

os.environ.setdefault("ARENA_SCORE_MODE", "exhibition")
import uvicorn
from app.main import app


def find_free_port(preferred: int = 8000) -> int:
    for port in range(preferred, preferred + 20):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            if s.connect_ex(("127.0.0.1", port)) != 0:
                return port
    return preferred


def open_browser(url: str) -> None:
    time.sleep(1.2)
    webbrowser.open(url)


def main() -> None:
    port = find_free_port(8000)
    url = f"http://127.0.0.1:{port}"

    print("=" * 56)
    print("  SKETCH AI ARENA - Skikda I-Tech Club Edition")
    print(f"  Running locally at: {url}")
    print("  Press Ctrl+C or close this window to stop.")
    print("=" * 56)

    threading.Thread(target=open_browser, args=(url,), daemon=True).start()
    uvicorn.run(app, host="127.0.0.1", port=port, log_level="warning")


if __name__ == "__main__":
    main()
