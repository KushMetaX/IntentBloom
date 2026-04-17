from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path


TITLE = "QuadRetain Neuro-Intent Digital Twin Launcher"


def app_dir() -> Path:
    if getattr(sys, "frozen", False):
        return Path(sys.executable).resolve().parent
    return Path(__file__).resolve().parent


APP_DIR = app_dir()
VENV_DIR = APP_DIR / ".venv"
VENV_PYTHON = VENV_DIR / "Scripts" / "python.exe"
REQUIREMENTS_FILE = APP_DIR / "requirements.txt"
STAMP_FILE = VENV_DIR / ".qndt_requirements_installed"
APP_FILE = APP_DIR / "app.py"


def print_banner() -> None:
    print("=" * 60)
    print(f"  {TITLE}")
    print("=" * 60)
    print()
    print("This launcher keeps everything local on this device.")
    print("Your data never leaves this computer.")
    print()


def pause_for_user() -> None:
    if sys.stdin is not None and sys.stdin.isatty():
        try:
            input("Press Enter to close this window...")
        except EOFError:
            pass


def fail(message: str, *, check_only: bool) -> int:
    print(message)
    print()
    if not check_only:
        pause_for_user()
    return 1


def ensure_app_files_exist(check_only: bool) -> int | None:
    missing = [path.name for path in (APP_FILE, REQUIREMENTS_FILE) if not path.exists()]
    if not missing:
        return None
    return fail(
        "QNDT is missing required files in this folder: " + ", ".join(missing) + ".\n"
        "Keep QNDT Launcher.exe in the same folder as app.py and requirements.txt.",
        check_only=check_only,
    )


def run_command(command: list[str], *, cwd: Path | None = None) -> int:
    completed = subprocess.run(command, cwd=str(cwd or APP_DIR))
    return int(completed.returncode)


def capture_python_from(command: list[str]) -> Path | None:
    try:
        completed = subprocess.run(
            command,
            check=True,
            capture_output=True,
            text=True,
        )
    except (FileNotFoundError, subprocess.CalledProcessError):
        return None
    executable = completed.stdout.strip()
    if not executable:
        return None
    path = Path(executable)
    return path if path.exists() else None


def find_python() -> Path | None:
    if VENV_PYTHON.exists():
        return VENV_PYTHON

    if shutil.which("py"):
        for version_flag in ("-3.13", "-3"):
            path = capture_python_from(["py", version_flag, "-c", "import sys; print(sys.executable)"])
            if path is not None:
                return path

    if shutil.which("python"):
        path = capture_python_from(["python", "-c", "import sys; print(sys.executable)"])
        if path is not None:
            return path

    return None


def create_venv(base_python: Path, *, check_only: bool) -> int | None:
    if VENV_PYTHON.exists():
        return None
    print("Creating a private Python environment for QNDT...")
    exit_code = run_command([str(base_python), "-m", "venv", str(VENV_DIR)])
    if exit_code == 0 and VENV_PYTHON.exists():
        return None
    return fail(
        "QNDT could not create its private Python environment.\nCheck that this folder is writable and try again.",
        check_only=check_only,
    )


def runtime_packages_ready(venv_python: Path) -> bool:
    if not STAMP_FILE.exists():
        return False
    try:
        if REQUIREMENTS_FILE.read_bytes() != STAMP_FILE.read_bytes():
            return False
    except OSError:
        return False

    import_check = subprocess.run(
        [
            str(venv_python),
            "-c",
            (
                "import streamlit, pandas, numpy, sklearn, matplotlib, seaborn, "
                "speech_recognition, pyttsx3, pocketsphinx, sounddevice"
            ),
        ],
        capture_output=True,
        text=True,
    )
    return import_check.returncode == 0


def install_runtime_packages(venv_python: Path, *, check_only: bool) -> int | None:
    print("Installing or updating QNDT components. This may take a few minutes the first time...")
    if run_command([str(venv_python), "-m", "pip", "install", "--upgrade", "pip"]) != 0:
        return fail(
            "QNDT could not update pip in its private environment.",
            check_only=check_only,
        )
    if run_command([str(venv_python), "-m", "pip", "install", "-r", str(REQUIREMENTS_FILE)]) != 0:
        return fail(
            "QNDT could not install its Python packages.\n"
            "Check your internet connection and try again.",
            check_only=check_only,
        )
    STAMP_FILE.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(REQUIREMENTS_FILE, STAMP_FILE)
    return None


def launch_streamlit(venv_python: Path, *, check_only: bool) -> int:
    if check_only:
        print("QNDT is ready.")
        print()
        print("Launcher check completed successfully.")
        return 0

    print("QNDT is ready.")
    print()
    print("Opening the local QNDT app in your browser...")
    print("If a browser window does not appear, keep this window open and use the local address shown below.")
    print()
    exit_code = run_command([str(venv_python), "-m", "streamlit", "run", str(APP_FILE)])
    print()
    if exit_code == 0:
        print("QNDT closed normally.")
        return 0
    return fail(f"QNDT stopped with exit code {exit_code}.", check_only=check_only)


def main() -> int:
    check_only = "--check" in sys.argv[1:]
    print_banner()

    files_check = ensure_app_files_exist(check_only)
    if files_check is not None:
        return files_check

    python_path = find_python()
    if python_path is None:
        return fail(
            "Python 3.11 or newer was not found on this computer.\n"
            "Install Python from https://www.python.org/downloads/windows/ and then run QNDT again.",
            check_only=check_only,
        )

    venv_result = create_venv(python_path, check_only=check_only)
    if venv_result is not None:
        return venv_result

    if not runtime_packages_ready(VENV_PYTHON):
        install_result = install_runtime_packages(VENV_PYTHON, check_only=check_only)
        if install_result is not None:
            return install_result

    return launch_streamlit(VENV_PYTHON, check_only=check_only)


if __name__ == "__main__":
    raise SystemExit(main())
