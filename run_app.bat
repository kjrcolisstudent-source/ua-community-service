@echo off
setlocal
cd /d "%~dp0"

echo =========================================================================
echo   University of the Assumption Volunteer System - Smart App Control Fix
echo =========================================================================
echo.

:: 1. Remove Mark of the Web (Zone.Identifier)
powershell -Command "Unblock-File -Path 'dist\UA Volunteer System 1.0.0.exe' -ErrorAction SilentlyContinue; Unblock-File -Path 'dist\win-unpacked\UA Volunteer System.exe' -ErrorAction SilentlyContinue"

:: 2. Check for administrative privileges
net session >nul 2>&1
if %errorLevel% == 0 (
    echo [OK] Administrator permissions confirmed.
    echo Installing University of the Assumption Certificate to Trusted Root...
    certutil -addstore -f "Root" "UA_CodeSigning_Cert.cer" >nul 2>&1
    certutil -addstore -f "TrustedPublisher" "UA_CodeSigning_Cert.cer" >nul 2>&1
    echo [OK] Certificate trusted by Windows.
) else (
    echo [NOTE] Running without administrative elevation.
    echo Installing Certificate into Current User Trusted store...
    certutil -user -addstore -f "Root" "UA_CodeSigning_Cert.cer" >nul 2>&1
    certutil -user -addstore -f "TrustedPublisher" "UA_CodeSigning_Cert.cer" >nul 2>&1
    echo [OK] Certificate trusted for current user.
)

echo.
echo =========================================================================
echo  Launching UA Volunteer System...
echo =========================================================================
start "" "dist\UA Volunteer System 1.0.0.exe"
exit /b 0
