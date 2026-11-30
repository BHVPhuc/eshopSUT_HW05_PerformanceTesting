param(
    [string]$DateTag = '20261130',
    [string]$JMeterBat = 'D:\Tools\apache-jmeter-5.6.3\bin\jmeter.bat'
)

$ErrorActionPreference = 'Stop'

$PhucDir = Split-Path -Parent $PSScriptRoot
$RootDir = Split-Path -Parent $PhucDir
$BackendDir = Join-Path $RootDir 'eshop-sut\backend'

$RealNodeExe = (& node -e "console.log(process.execPath)").Trim()
if (-not (Test-Path $RealNodeExe)) { throw "Real node.exe not found: $RealNodeExe" }
if (-not (Test-Path $JMeterBat)) { throw "JMeter not found: $JMeterBat" }

$existingConn = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if ($existingConn) {
    throw "Port 3000 is already in use (PID=$($existingConn.OwningProcess))."
}

$jmx = Join-Path $PhucDir "testplans\23120328_Soak_${DateTag}.jmx"
$jtl = Join-Path $PhucDir "results\23120328_Soak_${DateTag}.jtl"
$htmlDir = Join-Path $PhucDir "reports\23120328_Soak_${DateTag}_html"
$jmeterLog = Join-Path $PhucDir "results\jmeter_soak.log"
$resCsv = Join-Path $PhucDir "evidence\soak\resource_usage.csv"

if (Test-Path $jtl) { Remove-Item $jtl -Force }
if (Test-Path $htmlDir) { Remove-Item $htmlDir -Recurse -Force }
if (Test-Path $jmeterLog) { Remove-Item $jmeterLog -Force }
New-Item -ItemType Directory -Force -Path (Split-Path -Parent $resCsv) | Out-Null

Write-Output "[Soak] Starting clean backend server ($RealNodeExe)..."
$nodeProc = Start-Process -FilePath $RealNodeExe -ArgumentList 'server.js' -WorkingDirectory $BackendDir -PassThru -WindowStyle Hidden
$samplerJob = $null

try {
    $ready = $false
    $seedLoginBody = '{"email":"test@eshop.com","password":"Test1234!"}'
    for ($i = 0; $i -lt 50; $i++) {
        Start-Sleep -Milliseconds 300
        try {
            $prods = Invoke-RestMethod -Uri 'http://localhost:3000/api/products' -Method Get -TimeoutSec 2
            $seedCheck = Invoke-RestMethod -Uri 'http://localhost:3000/api/login' -Method Post -ContentType 'application/json' -Body $seedLoginBody -TimeoutSec 2
            if ($prods.Count -ge 5 -and $seedCheck.token) {
                Start-Sleep -Milliseconds 500
                $ready = $true
                break
            }
        } catch {}
    }
    if (-not $ready) { throw "[Soak] Backend failed to start or finish initDatabase" }

    $seedOut = & python (Join-Path $PhucDir 'scripts\seed_data.py') 2>&1 | Out-String
    if ($LASTEXITCODE -ne 0 -or $seedOut -notmatch 'created:\s*230') {
        throw "[Soak] seed_data.py failed: $seedOut"
    }

    $startTime = Get-Date
    Write-Output "[Soak] Started 12-min endurance test at $($startTime.ToString('yyyy-MM-dd HH:mm:ss')) (Node PID=$($nodeProc.Id))"

    $nodePid = $nodeProc.Id
    $cpuCount = [Environment]::ProcessorCount
    $samplerJob = Start-Job -ScriptBlock {
        param($targetPid, $outCsv, $cores)
        "timestamp,elapsed_sec,pid,ram_mb,cpu_seconds,cpu_1core_pct,cpu_total_pct" | Out-File -FilePath $outCsv -Encoding utf8
        $t0 = Get-Date
        $prevTime = $t0
        $p0 = Get-Process -Id $targetPid -ErrorAction SilentlyContinue
        $prevCpu = if ($p0) { [double]$p0.CPU } else { 0.0 }
        while ($true) {
            Start-Sleep -Seconds 10
            $now = Get-Date
            $p = Get-Process -Id $targetPid -ErrorAction SilentlyContinue
            if (-not $p) { break }
            $currCpu = [double]$p.CPU
            $dt = ($now - $prevTime).TotalSeconds
            $dCpu = [math]::Max(0.0, $currCpu - $prevCpu)
            $oneCorePct = if ($dt -gt 0) { [math]::Round(($dCpu / $dt) * 100.0, 2) } else { 0.0 }
            $totalPct = [math]::Round($oneCorePct / $cores, 2)
            $ramMb = [math]::Round($p.WorkingSet64 / 1MB, 2)
            $elSec = [math]::Round(($now - $t0).TotalSeconds, 1)
            "$($now.ToString('yyyy-MM-dd HH:mm:ss')),$elSec,$targetPid,$ramMb,$([math]::Round($currCpu,2)),$oneCorePct,$totalPct" | Out-File -FilePath $outCsv -Append -Encoding utf8
            $prevTime = $now
            $prevCpu = $currCpu
        }
    } -ArgumentList $nodePid, $resCsv, $cpuCount

    & $JMeterBat -n -t $jmx -l $jtl -e -o $htmlDir -j $jmeterLog
    $jmeterExit = $LASTEXITCODE
    $endTime = Get-Date
    Write-Output "[Soak] Finished at $($endTime.ToString('yyyy-MM-dd HH:mm:ss')) with exit code $jmeterExit"

    if ($samplerJob) {
        Stop-Job -Job $samplerJob -ErrorAction SilentlyContinue
        Remove-Job -Job $samplerJob -Force -ErrorAction SilentlyContinue
        $samplerJob = $null
    }

    $resetOut = & python (Join-Path $PhucDir 'scripts\reset_state.py') 2>&1 | Out-String
    Write-Output $resetOut
    if ($jmeterExit -ne 0) { throw "[Soak] JMeter failed with exit code $jmeterExit" }
}
finally {
    if ($samplerJob) {
        Stop-Job -Job $samplerJob -ErrorAction SilentlyContinue
        Remove-Job -Job $samplerJob -Force -ErrorAction SilentlyContinue
    }
    if ($nodeProc -and -not $nodeProc.HasExited) {
        Stop-Process -Id $nodeProc.Id -Force
        $nodeProc.WaitForExit(5000) | Out-Null
        Write-Output "[Soak] Stopped backend server (PID=$($nodeProc.Id))"
    }
}
