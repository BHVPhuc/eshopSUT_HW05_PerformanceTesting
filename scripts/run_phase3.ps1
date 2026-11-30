param(
    [string[]]$Scenarios = @('Load', 'Stress', 'Spike'),
    [string]$DateTag = '20261130',
    [string]$JMeterBat = 'D:\Tools\apache-jmeter-5.6.3\bin\jmeter.bat'
)

$ErrorActionPreference = 'Stop'

$PhucDir = Split-Path -Parent $PSScriptRoot
$RootDir = Split-Path -Parent $PhucDir
$BackendDir = Join-Path $RootDir 'eshop-sut\backend'
$LogFile = Join-Path $PhucDir 'notes\phase3-execution-log.md'

if (-not (Test-Path $JMeterBat)) {
    throw "JMeter not found at $JMeterBat"
}

$RealNodeExe = (& node -e "console.log(process.execPath)").Trim()
if (-not (Test-Path $RealNodeExe)) {
    throw "Real node.exe not found at $RealNodeExe"
}
Write-Output "Using real Node binary: $RealNodeExe"

$existingConn = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if ($existingConn) {
    throw "Port 3000 is already in use (PID=$($existingConn.OwningProcess)). Please stop it before running run_phase3.ps1."
}

$logLines = [System.Collections.Generic.List[string]]::new()
$logLines.Add("# Phase 3 — Nhật ký chạy Load / Stress / Spike chính thức (23120328)")
$logLines.Add("")
$logLines.Add("- **Ngày chạy:** $(Get-Date -Format 'yyyy-MM-dd')")
$logLines.Add("- **Máy thực thi:** $env:COMPUTERNAME")
$logLines.Add("- **JMeter:** Apache JMeter 5.6.3 CLI")
$logLines.Add("")

foreach ($scenario in $Scenarios) {
    $scenLower = $scenario.ToLower()
    $jmx = Join-Path $PhucDir "testplans\23120328_${scenario}_${DateTag}.jmx"
    $jtl = Join-Path $PhucDir "results\23120328_${scenario}_${DateTag}.jtl"
    $htmlDir = Join-Path $PhucDir "reports\23120328_${scenario}_${DateTag}_html"
    $jmeterLog = Join-Path $PhucDir "results\jmeter_${scenLower}.log"
    $resCsv = Join-Path $PhucDir "evidence\${scenLower}\resource_usage.csv"

    if (-not (Test-Path $jmx)) { throw "Test plan not found: $jmx" }
    if (Test-Path $jtl) { Remove-Item $jtl -Force }
    if (Test-Path $htmlDir) { Remove-Item $htmlDir -Recurse -Force }
    if (Test-Path $jmeterLog) { Remove-Item $jmeterLog -Force }
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $resCsv) | Out-Null

    Write-Output "=========================================="
    Write-Output "[$scenario] Starting clean backend server..."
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
        if (-not $ready) { throw "[$scenario] Backend failed to start or finish initDatabase on port 3000" }

        $seedOut = & python (Join-Path $PhucDir 'scripts\seed_data.py') 2>&1 | Out-String
        if ($LASTEXITCODE -ne 0) { throw "[$scenario] seed_data.py failed: $seedOut" }
        if ($seedOut -notmatch 'created:\s*230') { throw "[$scenario] Expected 230 freshly created accounts, got: $seedOut" }

        $loginBody = '{"email":"phuc_u001@eshop.test","password":"Password123!"}'
        $loginResp = Invoke-RestMethod -Uri 'http://localhost:3000/api/login' -Method Post -ContentType 'application/json' -Body $loginBody -TimeoutSec 5
        if (-not $loginResp.token) { throw "[$scenario] Pre-run login check failed: missing token" }

        $startTime = Get-Date
        Write-Output "[$scenario] Started at $($startTime.ToString('yyyy-MM-dd HH:mm:ss')) (Node PID=$($nodeProc.Id))"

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
                Start-Sleep -Seconds 5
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
        Write-Output "[$scenario] JMeter finished at $($endTime.ToString('yyyy-MM-dd HH:mm:ss')) with exit code $jmeterExit"

        if ($samplerJob) {
            Stop-Job -Job $samplerJob -ErrorAction SilentlyContinue
            Remove-Job -Job $samplerJob -Force -ErrorAction SilentlyContinue
            $samplerJob = $null
        }

        $resetOut = & python (Join-Path $PhucDir 'scripts\reset_state.py') 2>&1 | Out-String
        if ($LASTEXITCODE -ne 0) { Write-Warning "[$scenario] reset_state.py warning: $resetOut" }

        $resSummary = & python -c "import csv; rows=list(csv.DictReader(open(r'$resCsv', encoding='utf-8-sig'))); rams=[float(r['ram_mb']) for r in rows] if rows else []; c1=[float(r['cpu_1core_pct']) for r in rows] if rows else []; ct=[float(r['cpu_total_pct']) for r in rows] if rows else []; print(f'samples={len(rows)}, ram_start={rams[0]} MB, ram_peak={max(rams)} MB, ram_end={rams[-1]} MB, cpu_1core_avg={sum(c1)/len(c1):.2f}%, cpu_1core_peak={max(c1):.2f}%, cpu_sys_peak={max(ct):.2f}%' if rows else 'no resource samples')" 2>&1 | Out-String

        $logLines.Add("## $scenario")
        $logLines.Add(('- **Bắt đầu:** {0}' -f $startTime.ToString('yyyy-MM-dd HH:mm:ss')))
        $logLines.Add(('- **Kết thúc:** {0}' -f $endTime.ToString('yyyy-MM-dd HH:mm:ss')))
        $logLines.Add(('- **JMeter Exit Code:** {0}' -f $jmeterExit))
        $logLines.Add(('- **File `.jtl`:** `results/23120328_{0}_{1}.jtl`' -f $scenario, $DateTag))
        $logLines.Add(('- **HTML Report:** `reports/23120328_{0}_{1}_html/`' -f $scenario, $DateTag))
        $logLines.Add(('- **Resource `node.exe`:** {0}' -f $resSummary.Trim()))
        $logLines.Add(('- **Seed trước run:** `{0}`' -f $seedOut.Trim()))
        $logLines.Add('- **Reset sau run:**')
        $logLines.Add('```text')
        $logLines.Add($resetOut.Trim())
        $logLines.Add('```')
        $logLines.Add("")

        if ($jmeterExit -ne 0) {
            throw "[$scenario] JMeter failed with exit code $jmeterExit"
        }
    }
    finally {
        if ($samplerJob) {
            Stop-Job -Job $samplerJob -ErrorAction SilentlyContinue
            Remove-Job -Job $samplerJob -Force -ErrorAction SilentlyContinue
        }
        if ($nodeProc -and -not $nodeProc.HasExited) {
            Stop-Process -Id $nodeProc.Id -Force
            $nodeProc.WaitForExit(5000) | Out-Null
            Write-Output "[$scenario] Stopped backend server (PID=$($nodeProc.Id))"
        }
        Start-Sleep -Seconds 2
    }
}

$logLines | Set-Content -Path $LogFile -Encoding UTF8
Write-Output "Execution log written to $LogFile"
