param([ValidateSet("dev","test","build","start","hosted","audit","performance")][string]$Task = "dev")
$ErrorActionPreference = 'Stop'
$env:TEST_PROJECT_REF='ihbjoggxitlogtfdfvbm'
$env:NEXT_PUBLIC_SUPABASE_URL="https://$env:TEST_PROJECT_REF.supabase.co"
$keys = supabase.cmd projects api-keys --remote=ihbjoggxitlogtfdfvbm -o json | ConvertFrom-Json
$env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=($keys | Where-Object type -eq 'publishable').api_key
$env:SUPABASE_SECRET_KEY=($keys | Where-Object name -eq 'service_role').api_key
if (!$env:SUPABASE_SECRET_KEY -or !$env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) { throw 'Missing project keys' }
$env:RATE_LIMIT_SECRET=[Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
if ($Task -eq 'start') { npm.cmd run start -- --hostname 127.0.0.1 --port 3017 }
elseif ($Task -eq 'hosted') { node tests/hosted.mjs }
elseif ($Task -eq 'performance') { node tests/performance.mjs }
elseif ($Task -eq 'audit') { node tests/audit.mjs }
else { npm.cmd run $Task }
exit $LASTEXITCODE
