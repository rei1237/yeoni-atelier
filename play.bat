@echo off
cd /d "%~dp0"
node tools\open-atelier.mjs
if errorlevel 1 pause
