@echo off
set D=%~dp0
set P=%TEMP%\steptool-profile
start "" chrome --allow-file-access-from-files --user-data-dir="%P%" "%D%index.html" 2>nul || start "" msedge --allow-file-access-from-files --user-data-dir="%P%" "%D%index.html"
