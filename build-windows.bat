@echo off
chcp 65001 >nul
title PawnBook Desktop Builder

echo.
echo ============================================================
echo   PawnBook Desktop - Windows Build Script
echo   Builds installer (.exe) and portable (.exe)
echo ============================================================
echo.

REM Check Node.js
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js not found!
    echo Please install Node.js 18+ from https://nodejs.org/
    echo.
    pause
    exit /b 1
)

echo [OK] Node.js version: & node --version
echo [OK] npm version: & npm --version
echo.

REM Install dependencies
echo [STEP 1/4] Installing dependencies...
npm install
if %errorlevel% neq 0 (
    echo [ERROR] npm install failed
    pause
    exit /b 1
)
echo.

REM Generate icons
echo [STEP 2/4] Generating application icons...
npm run create-icons
if %errorlevel% neq 0 (
    echo [WARN] Icon generation had issues (continuing anyway...)
)
echo.

REM Build
echo [STEP 3/4] Building Windows executables...
echo This may take 1-3 minutes...
npm run dist
if %errorlevel% neq 0 (
    echo [ERROR] Build failed
    pause
    exit /b 1
)
echo.

REM Show results
echo [STEP 4/4] Build complete!
echo.
echo ============================================================
echo   OUTPUT FILES (in dist/ folder):
echo ============================================================
dir dist\*.exe 2>nul
echo.
echo ============================================================
echo   NEXT STEPS:
echo ============================================================
echo 1. Test: Double-click dist\PawnBook-Portable-*.exe
echo 2. Install: Run dist\PawnBook-Setup-*.exe
echo 3. Distribute: Share the Setup or Portable exe with users
echo.
echo To rebuild after changes: just run this script again
echo ============================================================
echo.

pause