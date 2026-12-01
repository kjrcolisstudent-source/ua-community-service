$cert = Get-ChildItem Cert:\CurrentUser\My\898ECD84FC52BEBD816B7106C135D87A3A6788B4
Export-Certificate -Cert $cert -FilePath "UA_CodeSigning_Cert.cer" -Force | Out-Null
Write-Host "Exported UA_CodeSigning_Cert.cer successfully."
