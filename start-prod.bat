@echo off
title Villa Talenta - Server & Link Publik Demo
cd /d "%~dp0"
echo Menjalankan server lokal Villa Talenta di port 3000...
start "Villa Talenta Server" cmd /k "set TRUST_PROXY=1&& node server.js"
timeout /t 2 /nobreak >nul
echo Membuka link publik HTTPS Cloudflare Tunnel...
"C:\Program Files (x86)\cloudflared\cloudflared.exe" tunnel --url http://127.0.0.1:3000
pause
