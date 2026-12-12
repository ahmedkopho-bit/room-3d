@echo off
py -3 "%~dp0start-local.py"
if errorlevel 1 pause
