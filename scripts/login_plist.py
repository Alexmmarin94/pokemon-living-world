"""Print a launch agent configuration for this installation, without installing it."""
import plistlib
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
config = {
    "Label": "local.pokemon-living-world",
    "ProgramArguments": [sys.executable, str(root / "scripts" / "serve.py")],
    "WorkingDirectory": str(root),
    "RunAtLoad": True,
}
sys.stdout.buffer.write(plistlib.dumps(config))
