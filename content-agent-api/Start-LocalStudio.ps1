param(
    [string]$Local6GEnv = '..\..\canarias-dashboards\.env.local-6g',
    [ValidatePattern('^[a-z0-9][a-z0-9_-]*$')]
    [string]$ProjectName = 'cc-studio-local',
    [ValidatePattern('^[a-z0-9][a-z0-9._:/-]*$')]
    [string]$ImageTag,
    [switch]$WithoutMonitor,
    [switch]$Build,
    [switch]$Verify,
    [switch]$Open
)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

if (!$ImageTag) { $ImageTag = if ($ProjectName -eq 'cc-studio-local') { 'cc-studio-local-full:latest' } else { '{0}:latest' -f $ProjectName } }
# Keep port 8004: local media URLs and their allowlist use this origin.
# Refuse a collision instead of stopping or replacing another local project.
$portOwners = @(& docker --context=desktop-linux ps --filter 'publish=8004' --format '{{.ID}}')
if ($LASTEXITCODE -ne 0) { throw 'Nie mozna polaczyc sie z Docker Desktop.' }
foreach ($owner in $portOwners) {
    $inspection = @(& docker --context=desktop-linux inspect $owner | ConvertFrom-Json)
    if ($LASTEXITCODE -ne 0) { throw 'Nie mozna sprawdzic wlasciciela portu 8004.' }
    if ($inspection[0].Config.Labels.'com.docker.compose.project' -ne $ProjectName) {
        throw 'Port 8004 zajmuje inny projekt. Niczego nie zatrzymano ani nie nadpisano.'
    }
}
if (!$portOwners.Count -and (Get-NetTCPConnection -LocalPort 8004 -State Listen -ErrorAction SilentlyContinue)) {
    throw 'Port 8004 zajmuje inny proces. Niczego nie zatrzymano ani nie nadpisano.'
}
$projectContainers = @(& docker --context=desktop-linux ps -a --filter ('label=com.docker.compose.project=' + $ProjectName) --format '{{.ID}}')
if ($LASTEXITCODE -ne 0) { throw 'Nie mozna sprawdzic projektu Docker Compose.' }
foreach ($container in $projectContainers) {
    $inspection = @(& docker --context=desktop-linux inspect $container | ConvertFrom-Json)
    if ($LASTEXITCODE -ne 0) { throw 'Nie mozna sprawdzic katalogu projektu Docker Compose.' }
    if ($inspection[0].Config.Labels.'com.docker.compose.project.working_dir' -ne $PSScriptRoot) {
        throw 'Ta nazwa projektu jest juz uzywana przez inny katalog. Wybierz inny ProjectName.'
    }
}

function New-StudioSecret {
    $bytes = New-Object byte[] 32
    $generator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $generator.GetBytes($bytes) } finally { $generator.Dispose() }
    return (-join ($bytes | ForEach-Object { $_.ToString('x2') }))
}

$configPath = Join-Path $PSScriptRoot '.env.studio-local'
if (!(Test-Path -LiteralPath $configPath -PathType Leaf)) {
    @(
        "CC_STUDIO_DB_PASSWORD=$(New-StudioSecret)"
        "CC_STUDIO_EDITOR_TOKEN=$(New-StudioSecret)"
    ) | Set-Content -Encoding ascii -LiteralPath $configPath
}

$composeFiles = @('-p', $ProjectName, '--env-file', $configPath, '-f', 'compose.studio-local.yml')
$operatorBefore = $env:CC_DATA_OPERATOR_TOKEN
$imageBefore = $env:CC_STUDIO_IMAGE
try {
    $env:CC_STUDIO_IMAGE = $ImageTag
    if (!$WithoutMonitor -and (Test-Path -LiteralPath $Local6GEnv -PathType Leaf)) {
        $running = docker --context=desktop-linux ps --filter 'label=com.docker.compose.project=cc-local-6g' --filter 'label=com.docker.compose.service=cc-backend' --format '{{.ID}}'
        if ($LASTEXITCODE -ne 0) { throw 'Nie mozna sprawdzic lokalnego Docker Desktop.' }
        if ($running) {
            $operator = @(Get-Content -LiteralPath $Local6GEnv | Where-Object { $_ -match '^CC_DATA_OPERATOR_TOKEN=[a-f0-9]{64}$' })
            if ($operator.Count -ne 1) { throw 'W pliku 6G brakuje dokladnie jednego tokenu utworzonego przez Start-Local6G.ps1.' }
            $env:CC_DATA_OPERATOR_TOKEN = ($operator[0] -split '=', 2)[1]
            $composeFiles += @('-f', 'compose.studio-monitor.yml')
        } else {
            Write-Warning 'Backend 6G jest zatrzymany. Studio ruszy samodzielnie, z monitorem niedostepnym.'
        }
    }

    $images = docker --context=desktop-linux image ls $ImageTag --format '{{.ID}}'
    if ($LASTEXITCODE -ne 0) { throw 'Nie mozna polaczyc sie z Docker Desktop.' }
    $imageExists = [bool]$images
    if ($Build -or !$imageExists) {
        $builder = if ($ProjectName -eq 'cc-studio-local') { 'cc-studio-local-builder' } else { $ProjectName + '-builder' }
        $builders = docker --context=desktop-linux buildx ls --format '{{.Name}}'
        if ($LASTEXITCODE -ne 0) { throw 'Nie mozna odczytac builderow Docker Desktop.' }
        if (!($builders | Where-Object { $_.Trim().TrimEnd('*') -eq $builder })) {
            docker --context=desktop-linux buildx create --name $builder --driver docker-container desktop-linux
            if ($LASTEXITCODE -ne 0) { throw 'Nie udalo sie utworzyc buildera Studio.' }
        }
        docker --context=desktop-linux buildx build --builder $builder --load --tag $ImageTag --file Dockerfile.studio-local .
        if ($LASTEXITCODE -ne 0) { throw 'Budowanie pelnego Studio nie powiodlo sie.' }
    }

    docker --context=desktop-linux compose @composeFiles up -d --no-build
    if ($LASTEXITCODE -ne 0) { throw 'Nie udalo sie uruchomic pelnego Studio.' }

    $base = 'http://127.0.0.1:8004'
    $ready = $false
    for ($attempt = 0; $attempt -lt 90; $attempt++) {
        try {
            $response = Invoke-WebRequest -Uri "$base/health/ready" -UseBasicParsing -TimeoutSec 3
            if ($response.StatusCode -eq 200) { $ready = $true; break }
        } catch {}
        Start-Sleep -Seconds 2
    }
    if (!$ready) {
        docker --context=desktop-linux compose @composeFiles logs --tail 50 studio-full studio-db
        throw 'Studio nie potwierdzilo gotowosci bazy.'
    }
    if ($Verify) {
        docker --context=desktop-linux compose @composeFiles exec -T studio-full python local-studio/verify.py
        if ($LASTEXITCODE -ne 0) { throw 'Weryfikacja HTTP Studio nie przeszla.' }
    }
    Write-Host "Studio: $base/site/ | Monitor: $base/site/monitor"
    Write-Host 'Haslo logowania: CC_STUDIO_EDITOR_TOKEN z .env.studio-local. Nie udostepniaj tego pliku.'
    if ($Open) { Start-Process "$base/site/" }
} finally {
    $env:CC_DATA_OPERATOR_TOKEN = $operatorBefore
    $env:CC_STUDIO_IMAGE = $imageBefore
}
