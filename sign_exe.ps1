$cert = Get-ChildItem Cert:\CurrentUser\My\898ECD84FC52BEBD816B7106C135D87A3A6788B4
$filesToSign = @(
  "dist\UA Volunteer System 1.0.0.exe",
  "dist\win-unpacked\UA Volunteer System.exe"
)

foreach ($file in $filesToSign) {
  if (Test-Path $file) {
    Write-Host "Signing $file ..."
    Set-AuthenticodeSignature -FilePath $file -Certificate $cert -HashAlgorithm SHA256
  }
}
