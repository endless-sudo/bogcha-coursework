param(
  [string]$CourseworkRoot = (Split-Path -Parent $PSScriptRoot),
  [string]$PostgresBin = 'C:/Users/user/Downloads/PostgreSQL/bin',
  [switch]$WithDemoHistory
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Split-Path -Parent $PSScriptRoot)).Path
$work = Join-Path $root ('qa-work-' + [guid]::NewGuid().ToString('N'))
$data = Join-Path $work 'pgdata'
$started = $false
$names = @('QA_WORK','QA_PG_PORT','DATABASE_URL','NODE_ENV','PGSSLMODE','JWT_SECRET','IDENTITY_KEY')
$previous = @{}
foreach ($name in $names) { $previous[$name] = [Environment]::GetEnvironmentVariable($name, 'Process') }
Push-Location $root
try {
  New-Item -ItemType Directory -Force (Join-Path $work 'server'), (Join-Path $work 'db') | Out-Null
  robocopy (Join-Path $CourseworkRoot 'server') (Join-Path $work 'server') /E /XF .env .env.* /NFL /NDL /NJH /NJS /NP | Out-Null
  if ($LASTEXITCODE -ge 8) { throw 'Server copy failed' }
  Copy-Item -LiteralPath (Join-Path $CourseworkRoot 'db/schema.sql') -Destination (Join-Path $work 'db/schema.sql')
  $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
  $listener.Start()
  $port = $listener.LocalEndpoint.Port
  $listener.Stop()
  & (Join-Path $PostgresBin 'initdb.exe') -D $data -U qa --auth=trust --encoding=UTF8 --no-locale | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'initdb failed' }
  & (Join-Path $PostgresBin 'pg_ctl.exe') -D $data -l (Join-Path $work 'postgres.log') -o "-h 127.0.0.1 -p $port" -w -t 30 start
  if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL start failed' }
  $started = $true
  $env:QA_WORK = $work
  $env:QA_PG_PORT = "$port"
  $env:DATABASE_URL = "postgresql://qa@127.0.0.1:${port}/postgres"
  $env:NODE_ENV = 'test'
  $env:PGSSLMODE = 'disable'
  $env:JWT_SECRET = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))
  $env:IDENTITY_KEY = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
  & node (Join-Path $work 'server/src/migrate.js')
  if ($LASTEXITCODE -ne 0) { throw 'Migration failed' }
  & node (Join-Path $work 'server/src/seed.js') | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Seed failed' }
  if ($WithDemoHistory) {
    & node (Join-Path $work 'server/src/seed-demo-history.js')
    if ($LASTEXITCODE -ne 0) { throw 'Demo history seed failed' }
    & node (Join-Path $work 'server/src/seed-demo-history.js')
    if ($LASTEXITCODE -ne 0) { throw 'Demo history repeat failed' }
  }
  & node (Join-Path $root 'tests/integration.mjs')
  if ($LASTEXITCODE -ne 0) { throw 'Integration audit failed' }
} finally {
  foreach ($name in $names) { [Environment]::SetEnvironmentVariable($name, $previous[$name], 'Process') }
  if ($started) {
    & (Join-Path $PostgresBin 'pg_ctl.exe') -D $data -w -t 30 -m fast stop
    if ($LASTEXITCODE -ne 0) { throw "Temporary database could not be stopped. Preserve $work" }
  }
  if (Test-Path -LiteralPath $work) {
    $resolved = (Resolve-Path -LiteralPath $work).Path
    if ((Split-Path -Parent $resolved) -ne $root -or (Split-Path -Leaf $resolved) -notmatch '^qa-work-[a-f0-9]{32}$') {
      throw 'Unexpected temporary path'
    }
    Remove-Item -LiteralPath $resolved -Recurse -Force
  }
  Pop-Location
}

