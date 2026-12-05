$ErrorActionPreference = "Stop"

function Refresh-Path {
    $env:Path = [Environment]::GetEnvironmentVariable("Path", "Machine") +
                ";" +
                [Environment]::GetEnvironmentVariable("Path", "User")
}

function Install-Tool {
    param($Command, $Package)

    if (Get-Command $Command -ErrorAction SilentlyContinue) {
        Write-Host "$Command is already installed." -ForegroundColor Green
        return
    }

    Write-Host "Installing $Package..." -ForegroundColor Cyan

    winget install --id $Package --exact --silent `
        --accept-package-agreements `
        --accept-source-agreements

    if ($LASTEXITCODE -ne 0) {
        throw "Failed to install $Package."
    }

    Refresh-Path
}

function Install-Dependencies {
    param($Directory)

    Push-Location $Directory

    try {
        Write-Host "Installing dependencies in $Directory..." -ForegroundColor Cyan

        npm.cmd ci

        if ($LASTEXITCODE -ne 0) {
            throw "Dependency installation failed in $Directory."
        }
    }
    finally {
        Pop-Location
    }
}

Write-Host "=== Banking App Setup ===" -ForegroundColor Cyan

if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
    throw "WinGet is missing. Install App Installer from Microsoft Store."
}

Install-Tool "git" "Git.Git"
Install-Tool "node" "OpenJS.NodeJS.24"
Install-Tool "code" "Microsoft.VisualStudioCode"

Refresh-Path

if ((node -v) -notmatch "^v24\.") {
    throw "Node.js 24 is required."
}

Write-Host "Git: $(git --version)"
Write-Host "Node: $(node -v)"
Write-Host "npm: $(npm.cmd -v)"

Set-Location $PSScriptRoot

Install-Dependencies "$PSScriptRoot\server"
Install-Dependencies "$PSScriptRoot\client"

foreach ($file in @("server\.env", "client\.env")) {
    if (-not (Test-Path $file)) {
        Write-Host "Missing environment file: $file" -ForegroundColor Yellow
    }
}

Write-Host "=== Setup completed successfully ===" -ForegroundColor Green