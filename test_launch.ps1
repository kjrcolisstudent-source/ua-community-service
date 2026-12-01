try {
    $exe = Resolve-Path "dist\UA Volunteer System 1.0.0.exe"
    $p = Start-Process -FilePath $exe -PassThru
    Start-Sleep -Seconds 2
    Write-Host "LAUNCH SUCCESSFUL. PID: " $p.Id
    $p.Kill()
} catch {
    Write-Host "LAUNCH ERROR: " $_.Exception.Message
}
