@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title PaleDot — The Pale Blue Dot - Servidor Wi-Fi y QR

where python >nul 2>nul
if %errorlevel%==0 (
    python server_qr.py
    goto :done
)

where py >nul 2>nul
if %errorlevel%==0 (
    py -3 server_qr.py
    goto :done
)

echo.
echo [ERROR] No se encontro Python 3 en este equipo.
echo Descargalo gratis en https://www.python.org/downloads/ y marca "Add Python to PATH".
echo.
pause
exit /b 1

:done
if %errorlevel% neq 0 (
    echo.
    echo El servidor se detuvo con un error.
    pause
)
