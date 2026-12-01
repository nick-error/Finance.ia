@echo off
cd /d "%~dp0"
set "PATH=C:\Program Files\nodejs;%PATH%"
if "%PORT%"=="" set PORT=8081
set CI=1
npx expo start --web --port %PORT%
