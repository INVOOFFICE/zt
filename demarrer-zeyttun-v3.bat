@echo off
setlocal
set "PROJECT=C:\Users\onouari\Downloads\zeyttun\Zeyttun-V6"
if not exist "%PROJECT%\" (
    echo Dossier introuvable : "%PROJECT%"
    pause
    exit /b 1
)
cd /d "%PROJECT%" || exit /b 1
title Zeyttun - Serveur local
set "PORT=8787"
set "URL=http://127.0.0.1:%PORT%"

if exist "package.json" (
    if exist "wrangler.jsonc" goto worker
    if exist "wrangler.json" goto worker
    if exist "wrangler.toml" goto worker
)
goto preview

:worker
where npm >nul 2>&1
if errorlevel 1 (
    echo Node.js et npm sont necessaires pour Cloudflare Workers.
    goto preview
)
if not exist "node_modules\.bin\wrangler.cmd" (
    echo Installation des dependances...
    if exist "package-lock.json" (
        call npm ci
    ) else (
        call npm install
    )
    if errorlevel 1 goto failed
)
echo Mode Cloudflare Workers : %URL%
call :browser
call npx --no-install wrangler dev --ip 127.0.0.1 --port %PORT%
if errorlevel 1 goto failed
exit /b 0

:preview
if exist "public\index.html" (
    set "WEBROOT=public"
    goto static
)
if exist "index.html" (
    set "WEBROOT=."
    echo public\index.html absent : utilisation de index.html a la racine.
    if not exist "css\" echo ATTENTION : dossier css absent a la racine.
    if not exist "js\" echo ATTENTION : dossier js absent a la racine.
    if not exist "assets\" echo ATTENTION : dossier assets absent a la racine.
    goto static
)
goto missing

:static
echo Configuration Workers incomplete ou indisponible.
echo Mode apercu statique : %URL%
echo Dossier servi : %WEBROOT%
echo ATTENTION : les routes API et Google Sheets ne fonctionneront pas.
where py >nul 2>&1
if not errorlevel 1 (
    py -3 -c "import http.server" >nul 2>&1
    if not errorlevel 1 goto pyserver
)
where python >nul 2>&1
if not errorlevel 1 (
    python -c "import http.server" >nul 2>&1
    if not errorlevel 1 goto pythonserver
)
where npx >nul 2>&1
if not errorlevel 1 goto nodeserver
echo Installez Python 3 ou Node.js pour lancer un serveur HTTP local.
goto failed

:pyserver
call :browser
py -3 -m http.server %PORT% --bind 127.0.0.1 --directory "%WEBROOT%"
if errorlevel 1 goto failed
exit /b 0

:pythonserver
call :browser
python -m http.server %PORT% --bind 127.0.0.1 --directory "%WEBROOT%"
if errorlevel 1 goto failed
exit /b 0

:nodeserver
echo Installation de http-server si necessaire (Internet requis la premiere fois).
call :browser
call npx --yes http-server "%WEBROOT%" -a 127.0.0.1 -p %PORT% -c-1
if errorlevel 1 goto failed
exit /b 0

:browser
start "" /min powershell -NoProfile -Command "$u='%URL%'; for($i=0;$i -lt 60;$i++){try{$null=Invoke-WebRequest -Uri $u -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop; Start-Process $u; break}catch{Start-Sleep -Seconds 1}}"
exit /b 0

:missing
echo Aucun fichier index.html trouve dans public ou a la racine.
echo Si le dossier public est incomplet, terminer la generation du projet dans OpenCode.
echo Verifiez que le projet a ete entierement genere et extrait.
goto failed

:failed
echo Le serveur n'a pas pu demarrer. Consultez les messages ci-dessus.
pause
exit /b 1
