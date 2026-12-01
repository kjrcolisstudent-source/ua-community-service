@echo off
title University of the Assumption - Volunteer Management System
color 0B
echo =========================================================================
echo   UNIVERSITY OF THE ASSUMPTION (UA)
echo   Campus Volunteer Matching and Community Service Management System
echo   Community Extension and Volunteer Services Office (CEVSO)
echo =========================================================================
echo.

set PATH=C:\Program Files\nodejs;%PATH%

echo [1/2] Verifying Node.js runtime...
node -v
if %errorlevel% neq 0 (
    echo [ERROR] Node.js was not detected in C:\Program Files\nodejs or PATH.
    pause
    exit /b 1
)

echo [2/2] Starting Unified Server (Backend API + Built React Frontend)...
echo.
echo =========================================================================
echo   APPLICATION URL : http://localhost:5000
echo =========================================================================
echo.
echo   DEMO CREDENTIALS:
echo   - Student:      student@ua.edu.ph       Password123!
echo   - Coordinator:  coordinator@ua.edu.ph   CoordPassword123!
echo   - Administrator: admin@ua.edu.ph        AdminPassword123!
echo.
echo   Press Ctrl+C to shut down the server.
echo.

node backend/server.js

pause
