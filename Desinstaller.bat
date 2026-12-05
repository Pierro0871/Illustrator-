@echo off
rem Lance l'installateur PowerShell en mode administrateur (necessaire pour Program Files)
powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process powershell -Verb RunAs -ArgumentList '-NoProfile -ExecutionPolicy Bypass -File \"%~dp0installer\Installer.ps1\" -Desinstaller'"
