@echo off
cd /d "%~dp0"
set PORT=4178
curl.exe -fsS http://127.0.0.1:4178/ -o NUL 2>NUL
if not errorlevel 1 goto open
start "Shipshot server" /min node src/server.js
timeout /t 2 /nobreak >NUL
:open
start "" http://127.0.0.1:4178/
