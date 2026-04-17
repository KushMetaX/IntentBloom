@echo off
setlocal EnableExtensions EnableDelayedExpansion

title Build QNDT Launcher EXE

set "APP_DIR=%~dp0"
if "%APP_DIR:~-1%"=="\" set "APP_DIR=%APP_DIR:~0,-1%"
cd /d "%APP_DIR%"

echo ============================================================
echo   Build QNDT Launcher EXE
echo ============================================================
echo.

set "PYTHON_EXE="
if exist "%APP_DIR%\.build-venv\Scripts\python.exe" (
    set "PYTHON_EXE=%APP_DIR%\.build-venv\Scripts\python.exe"
) else (
    where py >nul 2>nul
    if not errorlevel 1 (
        for /f "delims=" %%I in ('py -3.13 -c "import sys; print(sys.executable)" 2^>nul') do set "PYTHON_EXE=%%I"
        if not defined PYTHON_EXE (
            for /f "delims=" %%I in ('py -3 -c "import sys; print(sys.executable)" 2^>nul') do set "PYTHON_EXE=%%I"
        )
    )

    if not defined PYTHON_EXE (
        where python >nul 2>nul
        if not errorlevel 1 (
            for /f "delims=" %%I in ('python -c "import sys; print(sys.executable)" 2^>nul') do set "PYTHON_EXE=%%I"
        )
    )
)

if not defined PYTHON_EXE goto no_python

if not exist "%APP_DIR%\.build-venv\Scripts\python.exe" (
    echo Creating isolated build environment...
    "%PYTHON_EXE%" -m venv "%APP_DIR%\.build-venv"
    if errorlevel 1 goto venv_failed
)

set "BUILD_PY=%APP_DIR%\.build-venv\Scripts\python.exe"

echo Installing build requirements...
"%BUILD_PY%" -m pip install --upgrade pip
if errorlevel 1 goto build_failed
"%BUILD_PY%" -m pip install -r "%APP_DIR%\requirements-build.txt"
if errorlevel 1 goto build_failed

echo Building QNDT Launcher.exe ...
"%BUILD_PY%" -m PyInstaller --noconfirm --clean --onefile --name "QNDT Launcher" --distpath "%APP_DIR%" --workpath "%APP_DIR%\build\pyinstaller\work" --specpath "%APP_DIR%\build\pyinstaller\spec" "%APP_DIR%\qndt_launcher.py"
if errorlevel 1 goto build_failed

echo.
echo Build complete.
echo EXE created at: "%APP_DIR%\QNDT Launcher.exe"
echo.
exit /b 0

:no_python
echo Python 3.11 or newer was not found on this computer.
echo Install Python from https://www.python.org/downloads/windows/ and try again.
exit /b 1

:venv_failed
echo Could not create the isolated build environment.
exit /b 1

:build_failed
echo The EXE build did not complete successfully.
exit /b 1
