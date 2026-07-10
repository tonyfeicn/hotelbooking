Write-Host "=== 首页 ==="
try {
    $r = Invoke-WebRequest -Uri "http://localhost:5000/" -Method GET -TimeoutSec 15
    Write-Host "Status: $($r.StatusCode)"
    Write-Host "Content (前300字符):"
    Write-Host $r.Content.Substring(0, [Math]::Min(300, $r.Content.Length))
} catch { Write-Host "Error: $($_.Exception.Message)" }
