$ErrorActionPreference = 'Stop'
$testRoot = Join-Path ([IO.Path]::GetTempPath()) ('cc-launcher-' + [guid]::NewGuid().ToString('N'))
$beforeLocation = Get-Location
$beforeImage = $env:CC_STUDIO_IMAGE
$beforeOperator = $env:CC_DATA_OPERATOR_TOKEN
$beforeTestState = Get-Variable -Name ccLauncherTestState -Scope Global -ErrorAction SilentlyContinue
$global:ccLauncherTestState = @{ Calls = [Collections.Generic.List[object]]::new(); ForeignOwner = $false }

# The launcher runs unchanged against command doubles. No Docker or database is started.
function docker {
    $global:LASTEXITCODE = 0
    $line = $args -join ' '
    $global:ccLauncherTestState.Calls.Add([pscustomobject]@{ Command = $line; Image = $env:CC_STUDIO_IMAGE })
    if ($line -match ' ps .*publish=8004') { if ($global:ccLauncherTestState.ForeignOwner) { 'foreign-container' }; return }
    if ($line -match ' inspect foreign-container') { '[{"Config":{"Labels":{"com.docker.compose.project":"older-studio"}}}]'; return }
    if ($line -match ' image ls ') { 'existing-image'; return }
    if ($line -match ' buildx ls ') { 'cc-v3-launcher-test-builder'; return }
}
function Get-NetTCPConnection { return @() }
function Invoke-WebRequest { return [pscustomobject]@{ StatusCode = 200 } }
function Assert-Launcher([bool]$Condition, [string]$Message) { if (!$Condition) { throw $Message } }

try {
    New-Item -ItemType Directory -Path $testRoot | Out-Null
    Copy-Item (Join-Path $PSScriptRoot '..\Start-LocalStudio.ps1') (Join-Path $testRoot 'Start-LocalStudio.ps1')
    @('CC_STUDIO_DB_PASSWORD=isolated-command-test', 'CC_STUDIO_EDITOR_TOKEN=isolated-command-test') | Set-Content -LiteralPath (Join-Path $testRoot '.env.studio-local')
    $env:CC_STUDIO_IMAGE = 'existing-environment-image'
    $env:CC_DATA_OPERATOR_TOKEN = 'existing-environment-token'
    & (Join-Path $testRoot 'Start-LocalStudio.ps1') -ProjectName cc-v3-launcher-test -ImageTag cc-v3-launcher-test:review -WithoutMonitor -Build -Verify
    $up = @($global:ccLauncherTestState.Calls | Where-Object { $_.Command -match 'compose .*up -d --no-build' })
    Assert-Launcher ($up.Count -eq 1 -and $up[0].Command -match 'compose -p cc-v3-launcher-test ' -and $up[0].Image -eq 'cc-v3-launcher-test:review') 'Compose did not use the isolated project and image.'
    Assert-Launcher ([bool]($global:ccLauncherTestState.Calls | Where-Object { $_.Command -match 'buildx build .*--builder cc-v3-launcher-test-builder .*--tag cc-v3-launcher-test:review ' })) 'Build did not use the isolated builder and tag.'
    Assert-Launcher ([bool]($global:ccLauncherTestState.Calls | Where-Object { $_.Command -match 'compose -p cc-v3-launcher-test .*exec -T studio-full python local-studio/verify.py' })) 'Verification escaped the isolated project.'
    Assert-Launcher ($env:CC_STUDIO_IMAGE -eq 'existing-environment-image' -and $env:CC_DATA_OPERATOR_TOKEN -eq 'existing-environment-token') 'Launcher did not restore the process environment.'

    $global:ccLauncherTestState.Calls.Clear()
    $global:ccLauncherTestState.ForeignOwner = $true
    $refused = $false
    try { & (Join-Path $testRoot 'Start-LocalStudio.ps1') -ProjectName cc-v3-launcher-test -WithoutMonitor -Build }
    catch { $refused = $_.Exception.Message -like '*Port 8004*' }
    Assert-Launcher $refused 'Launcher accepted a port occupied by another project.'
    Assert-Launcher (!($global:ccLauncherTestState.Calls | Where-Object { $_.Command -match 'compose|buildx build| stop | down | rm ' })) 'Port collision caused a container or image mutation.'
    Write-Host 'PASS: isolated project, image, builder, verification, environment restoration and refusal of a foreign port owner.'
} finally {
    Set-Location $beforeLocation
    $env:CC_STUDIO_IMAGE = $beforeImage
    $env:CC_DATA_OPERATOR_TOKEN = $beforeOperator
    if ($beforeTestState) { $global:ccLauncherTestState = $beforeTestState.Value } else { Remove-Variable ccLauncherTestState -Scope Global }
    if (Test-Path -LiteralPath $testRoot) { Remove-Item -LiteralPath $testRoot -Recurse -Force }
}
