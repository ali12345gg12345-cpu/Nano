@echo off
cd /d "%~dp0"
py -3 --version >nul 2>&1
if not errorlevel 1 (
  py -3 start.py
  goto end
)
python --version >nul 2>&1
if not errorlevel 1 (
  python start.py
  goto end
)
echo Python is not installed.
echo Download it from https://www.python.org/downloads/ and tick "Add to PATH".
:end
pause
