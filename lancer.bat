@echo off
rem Starts the Regie of "La Paix de Bibi". No console window stays open:
rem closing a console by mistake would otherwise kill the show.
cd /d "%~dp0app"
if not exist "node_modules\electron\dist\electron.exe" (
  echo Premiere installation : internet necessaire, patientez...
  call npm install
)
if not exist "node_modules\electron\dist\electron.exe" (
  echo.
  echo ERREUR : Electron n'est pas installe. Verifiez internet puis relancez lancer.bat.
  pause
  exit /b 1
)
start "" "node_modules\electron\dist\electron.exe" .
