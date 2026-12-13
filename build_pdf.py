"""Build BentoPDF for the NLQH Lab subpath."""

import os
from pathlib import Path
import shutil
import subprocess


source = Path(__file__).resolve().parent / "references" / "bentopdf-main"
npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
if npm is None:
    raise SystemExit("npm is required to build the PDF workspace")

env = os.environ.copy()
env["BASE_URL"] = "/pdf/"
env.setdefault("VITE_DEFAULT_LANGUAGE", "zh")
subprocess.run([npm, "run", "build"], cwd=source, env=env, check=True)
