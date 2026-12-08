@echo off
rem Bij dubbelklikken het venster openhouden tot je op een toets drukt.
if defined USABILITY_NESTED goto :main
echo %cmdcmdline% | find /i "%~nx0" >nul
if errorlevel 1 goto :main
set "USABILITY_NESTED=1"
call "%~f0" %*
pause
exit /b
:main
rem Zet de usability-testomgeving helemaal opnieuw klaar (test december 2026):
rem   1. wist de testomgeving (database, logo's, video's; NIET de ontwikkelomgeving en NIET de
rem      snapshots in snapshots-usability\);
rem   2. bouwt de app opnieuw met de huidige code en start hem op https://localhost:8443;
rem   3. vraagt om een beheeraccount (gebruikersnaam beheer; je typt zelf het wachtwoord);
rem   4. vult de begintoestand: Yonder kopgroep (tester) en andere organisaties met
rem      algemeen beschikbare cursussen en video's (backend/scripts/seed-usability-test.js).
rem Daarna vul je zelf de echte cursussen en maak je een snapshot (zie de uitleg aan het eind).
setlocal EnableExtensions
cd /d "%~dp0"
if not defined USABILITY_PROJECT set "USABILITY_PROJECT=usability"
if not defined USABILITY_HTTPS_PORT set "USABILITY_HTTPS_PORT=8443"
set "DC=docker compose -p %USABILITY_PROJECT% -f docker-compose.yml -f docker-compose.usability.yml"

choice /c JN /m "Alles in testomgeving '%USABILITY_PROJECT%' wissen en opnieuw klaarzetten? Snapshots blijven bewaard"
if errorlevel 2 exit /b 1

echo [1/4] Testomgeving wissen...
%DC% down -v
if errorlevel 1 goto :fail

echo [2/4] App bouwen en starten (de eerste keer duurt dit een paar minuten)...
%DC% up -d --build db api web
if errorlevel 1 goto :fail
%DC% exec -T api npx knex migrate:latest
if errorlevel 1 goto :fail

echo [3/4] Beheeraccount "beheer" aanmaken. Typ het wachtwoord (minimaal 10 tekens, je ziet niets verschijnen).
%DC% exec api node scripts/create-admin.js beheer
if errorlevel 1 goto :fail

echo [4/4] Organisaties, cursussen en video's aanmaken...
rem Het script zit misschien nog niet in de gebouwde image; daarom eerst naar de container kopieren.
%DC% cp backend/scripts/seed-usability-test.js api:/app/scripts/seed-usability-test.js
if errorlevel 1 goto :fail
%DC% exec -T -e NODE_ENV=development api node scripts/seed-usability-test.js
if errorlevel 1 goto :fail

echo.
echo Klaar: https://localhost:%USABILITY_HTTPS_PORT%/login
echo Volgende stappen (docs\usability-testomgeving.md, "Klaarzetten december 2026"):
echo   1. Zet zelf de cursus over kleine kinderen klaar bij een andere organisatie, publiek.
echo   2. snapshot-test.bat start      (begintoestand voor elke tester)
echo   3. Doe taak 1.2 t/m 1.4 zelf als Yonder kopgroep, dan: snapshot-test.bat reserve
echo   4. reset-test.bat start         (en daarna tussen elke tester)
exit /b 0

:fail
echo.
echo FOUT: klaarzetten mislukt. Draait Docker Desktop? Lees de melding hierboven.
exit /b 1
