@echo off
title Mastermind God-Tier System - Bootloader
color 0b

echo [1/3] Starting Backend (FastAPI)...
start "Backend" cmd /k "cd backend && ..\venv\Scripts\python.exe main.py"

echo [2/3] Starting Dashboard (React)...
start "Dashboard" cmd /k "cd dashboard && npm run dev"

echo [3/3] System Online!
echo Access Dashboard at http://localhost:5173
echo API Docs at http://localhost:8000/docs
echo Waiting for Unity Connection...
pause
