# Installateur des outils Illustrator (scripts + panneau "Mes Outils")
param([switch]$Desinstaller)

$ErrorActionPreference = "Stop"
$Racine     = Split-Path -Parent $PSScriptRoot
$SrcScripts = Join-Path $Racine "scripts"
$SrcPanel   = Join-Path $Racine "panel"
$DestPanel  = Join-Path $env:APPDATA "Adobe\CEP\extensions\MesOutils"

function Titre($t) { Write-Host ""; Write-Host "=== $t ===" -ForegroundColor Cyan }
function Ok($t)    { Write-Host "  [OK] $t" -ForegroundColor Green }
function Info($t)  { Write-Host "  $t" }
function Alerte($t){ Write-Host "  [!] $t" -ForegroundColor Yellow }

# Dossiers Scripts de toutes les versions d'Illustrator installées
function Get-DossiersScripts {
    $res = @()
    foreach ($base in @($env:ProgramFiles, ${env:ProgramFiles(x86)})) {
        if (-not $base) { continue }
        $adobe = Join-Path $base "Adobe"
        if (-not (Test-Path $adobe)) { continue }
        Get-ChildItem $adobe -Directory -Filter "Adobe Illustrator*" | ForEach-Object {
            $presets = Join-Path $_.FullName "Presets"
            if (Test-Path $presets) {
                Get-ChildItem $presets -Directory | ForEach-Object {
                    $s = Join-Path $_.FullName "Scripts"
                    if (Test-Path $s) { $res += $s }
                }
            }
        }
    }
    return $res
}

function Installer-Scripts {
    Titre "Scripts (menu Fichier > Scripts)"
    $dests = Get-DossiersScripts
    if (-not $dests) { Alerte "Aucune installation d'Illustrator trouvée dans Program Files."; return }
    foreach ($d in $dests) {
        Get-ChildItem $SrcScripts -Directory | ForEach-Object {
            Copy-Item $_.FullName -Destination $d -Recurse -Force
        }
        Ok $d
    }
}

function Installer-Panneau {
    Titre "Panneau (Fenêtre > Extensions > Mes Outils)"
    if (Test-Path $DestPanel) { Remove-Item $DestPanel -Recurse -Force }
    New-Item -ItemType Directory -Path $DestPanel -Force | Out-Null
    Copy-Item (Join-Path $SrcPanel "*") -Destination $DestPanel -Recurse -Force
    Copy-Item $SrcScripts -Destination (Join-Path $DestPanel "scripts") -Recurse -Force
    Ok $DestPanel

    # Autorise les extensions non signées (mode debug CEP)
    $versions = @(9..12)
    if (Test-Path "HKCU:\Software\Adobe") {
        Get-ChildItem "HKCU:\Software\Adobe" | Where-Object { $_.PSChildName -match '^CSXS\.(\d+)$' } |
            ForEach-Object { $versions += [int]$Matches[1] }
    }
    foreach ($v in ($versions | Sort-Object -Unique)) {
        $cle = "HKCU:\Software\Adobe\CSXS.$v"
        if (-not (Test-Path $cle)) { New-Item -Path $cle -Force | Out-Null }
        Set-ItemProperty -Path $cle -Name "PlayerDebugMode" -Value "1" -Type String
    }
    Ok "PlayerDebugMode activé (CSXS.$(($versions | Sort-Object -Unique) -join ', CSXS.'))"
}

function Desinstaller-Tout {
    Titre "Désinstallation"
    $noms = Get-ChildItem $SrcScripts -Directory | ForEach-Object { $_.Name }
    foreach ($d in Get-DossiersScripts) {
        foreach ($n in $noms) {
            $p = Join-Path $d $n
            if (Test-Path $p) { Remove-Item $p -Recurse -Force; Ok "Supprimé : $p" }
        }
    }
    if (Test-Path $DestPanel) { Remove-Item $DestPanel -Recurse -Force; Ok "Supprimé : $DestPanel" }
    Info "(PlayerDebugMode est laissé tel quel.)"
}

# ---------------------------------------------------------------
Clear-Host
Write-Host "  Outils perso pour Adobe Illustrator" -ForegroundColor Magenta
Write-Host "  ----------------------------------"

if (-not (Test-Path $SrcScripts)) { Alerte "Dossier 'scripts' introuvable à côté de l'installateur."; Read-Host "Entrée pour quitter"; exit 1 }

while (Get-Process -Name "Illustrator" -ErrorAction SilentlyContinue) {
    Alerte "Illustrator est ouvert. Fermez-le puis appuyez sur Entrée (ou tapez Q pour quitter)."
    if ((Read-Host) -match '^[qQ]') { exit 0 }
}

if ($Desinstaller) { $choix = "4" } else {
    Write-Host ""
    Write-Host "  1. Tout installer (recommandé)"
    Write-Host "  2. Scripts seulement"
    Write-Host "  3. Panneau seulement"
    Write-Host "  4. Désinstaller"
    Write-Host "  Q. Quitter"
    $choix = Read-Host "`n  Votre choix"
}

try {
    switch ($choix) {
        "1" { Installer-Scripts; Installer-Panneau }
        "2" { Installer-Scripts }
        "3" { Installer-Panneau }
        "4" { Desinstaller-Tout }
        default { exit 0 }
    }
    Titre "Terminé"
    if ($choix -ne "4") {
        Info "Lancez Illustrator :"
        Info " - Fichier > Scripts > (1-Organisation, 2-Couleurs, ...)"
        Info " - Fenêtre > Extensions > Mes Outils"
    }
} catch {
    Alerte "Erreur : $($_.Exception.Message)"
}
Write-Host ""
Read-Host "Appuyez sur Entrée pour fermer"
