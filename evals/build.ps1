# Offline build from the repository root. Run BEFORE loading any test settings.
$ErrorActionPreference = 'Stop'
if ((Get-ChildItem Env: | Where-Object Name -Match '^(GENIE_|TWIGGY_|TEST_DATABASE|TEST_NEON|DATABASE_|DB_WRITE|AUTH_SECRET|VERCEL|PGOPTIONS|NEXT_PUBLIC_)')) {
    throw 'Use a clean shell without application credentials or overrides'
}
$target = Join-Path $env:LOCALAPPDATA ('Temp\opencode\twiggy-build-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $target | Out-Null
Copy-Item -Path app,lib,brand.json,package.json,package-lock.json,tsconfig.json,next.config.mjs,vercel.json -Destination $target -Recurse
robocopy node_modules (Join-Path $target node_modules) /E /XJ /R:1 /W:1 /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -ge 8) { throw 'Dependency copy failed' }
$telemetry = $env:NEXT_TELEMETRY_DISABLED
Push-Location $target
try {
    $env:NEXT_TELEMETRY_DISABLED = '1'
    npm run build | Out-Host
    if ($LASTEXITCODE -ne 0) { throw 'Production build failed' }
} finally {
    Pop-Location
    $env:NEXT_TELEMETRY_DISABLED = $telemetry
}
Write-Output $target
