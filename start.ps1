
$ErrorActionPreference = "Stop"

$root = $PSScriptRoot

foreach ($directory in @("server", "client")) {
    if (-not (Test-Path "$root\$directory\node_modules")) {
        throw "Missing dependencies. Run setup.ps1 first."
    }

    if (-not (Test-Path "$root\$directory\.env")) {
        throw "Missing $directory\.env file."
    }
}

Start-Process powershell.exe `
    -WorkingDirectory "$root\server" `
    -ArgumentList "-NoExit", "-Command", "npm.cmd run dev"

Start-Process powershell.exe `
    -WorkingDirectory "$root\client" `
    -ArgumentList "-NoExit", "-Command", "npm.cmd run dev"

Write-Host "Banking App started." -ForegroundColor Green
