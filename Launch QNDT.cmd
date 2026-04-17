@echo off
setlocal EnableExtensions EnableDelayedExpansion

title QNDT Launcher

set "APP_DIR=%~dp0"
cd /d "%APP_DIR%"

set "CHECK_ONLY=0"
if /I "%~1"=="--check" set "CHECK_ONLY=1"

echo ============================================================
echo   QuadRetain Neuro-Intent Digital Twin Launcher
echo ============================================================
echo.
echo This launcher keeps everything local on this device.
echo Your data never leaves this computer.
echo.

set "PYTHON_EXE="
if exist "%APP_DIR%.venv\Scripts\python.exe" (
    set "PYTHON_EXE=%APP_DIR%.venv\Scripts\python.exe"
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

if not exist "%APP_DIR%.venv\Scripts\python.exe" (
    echo Creating a private Python environment for QNDT...
    "%PYTHON_EXE%" -m venv "%APP_DIR%.venv"
    if errorlevel 1 goto venv_failed
    set "PYTHON_EXE=%APP_DIR%.venv\Scripts\python.exe"
)

set "PIP_EXE=%APP_DIR%.venv\Scripts\python.exe"
set "STREAMLIT_EXE=%APP_DIR%.venv\Scripts\streamlit.exe"
set "INSTALL_STAMP=%APP_DIR%.venv\.qndt_requirements_installed"

if not exist "%STREAMLIT_EXE%" goto install_requirements
if not exist "%INSTALL_STAMP%" goto install_requirements
fc /b "%APP_DIR%requirements.txt" "%INSTALL_STAMP%" >nul 2>nul
if errorlevel 1 goto install_requirements
goto ready

:install_requirements
echo Installing or updating QNDT components. This may take a few minutes the first time...
"%PIP_EXE%" -m pip install --upgrade pip
if errorlevel 1 goto pip_failed
"%PIP_EXE%" -m pip install -r "%APP_DIR%requirements.txt"
if errorlevel 1 goto pip_failed
copy /Y "%APP_DIR%requirements.txt" "%INSTALL_STAMP%" >nul

:ready
echo.
echo QNDT is ready.
echo.

if "%CHECK_ONLY%"=="1" (
    echo Launcher check completed successfully.
    exit /b 0
)

echo Opening the local QNDT app in your browser...
echo If a browser window does not appear, keep this window open and use the local address shown below.
echo.
"%STREAMLIT_EXE%" run "%APP_DIR%app.py"
set "EXIT_CODE=%ERRORLEVEL%"

echo.
if "%EXIT_CODE%"=="0" (
    echo QNDT closed normally.
    exit /b 0
)

echo QNDT stopped with exit code %EXIT_CODE%.
echo Press any key to close this window.
pause >nul
exit /b %EXIT_CODE%

:no_python
echo Python 3.11 or newer was not found on this computer.
echo.
echo Install Python from https://www.python.org/downloads/windows/
echo During install, turn on: Add Python to PATH.
echo Then double-click this launcher again.
echo.
echo Press any key to close this window.
pause >nul
exit /b 1

:venv_failed
echo QNDT could not create its private Python environment.
echo Check that this folder is writable and try again.
echo.
echo Press any key to close this window.
pause >nul
exit /b 1

:pip_failed
echo QNDT could not install its Python packages.
echo Check your internet connection and try again.
echo If the problem continues, ask a caregiver to run this launcher once from a normal user account.
echo.
echo Press any key to close this window.
pause >nul
exit /b 1
