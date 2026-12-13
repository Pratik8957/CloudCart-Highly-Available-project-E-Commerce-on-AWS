# Deploy from Windows:  powershell -ExecutionPolicy Bypass -File .\scripts\deploy.ps1
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..\terraform")

function Invoke-Step([string]$Exe, [string[]]$Arguments) {
    Write-Host "`n> $Exe $Arguments" -ForegroundColor Cyan
    & $Exe @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Exe failed with exit code $LASTEXITCODE" }
}

if (-not (Test-Path "terraform.tfvars")) {
    throw "Copy terraform.tfvars.example to terraform.tfvars and set alert_email first."
}

Invoke-Step "aws" @("sts", "get-caller-identity")
Invoke-Step "terraform" @("init")
Invoke-Step "terraform" @("fmt")
Invoke-Step "terraform" @("validate")
Invoke-Step "terraform" @("plan", "-out=tfplan")
if ((Read-Host "Create these paid AWS resources? (yes/no)") -ne "yes") { return }
Invoke-Step "terraform" @("apply", "tfplan")
Invoke-Step "terraform" @("output")
