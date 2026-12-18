@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [LOI] Khong tim thay Node.js trong PATH. Vui long cai dat Node.js ^>= 22 truoc khi mo AI Forge.
  exit /b 1
)

where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo [LOI] Khong tim thay npm.cmd trong PATH. Vui long kiem tra cai dat Node.js.
  exit /b 1
)

REM 1. Kiem tra cong TCP 3000 truoc khi khoi chay:
REM    - Exit 10: AI Forge da chay san tren http://127.0.0.1:3000 -> mo tab, khong chay chong
REM    - Exit 20: Cong 3000 dang bi tien trinh khac chiem -> bao PID/ten, khong kill, khong mo nham app
REM    - Exit 0 : Cong 3000 trong -> tiep tuc khoi chay production build
node -e "const http=require('node:http'),net=require('node:net'),{execFileSync}=require('node:child_process');function checkHttp(){return new Promise(res=>{const req=http.get({host:'127.0.0.1',port:3000,path:'/dashboard',agent:false,timeout:2500},r=>{let b='';r.setEncoding('utf8');r.on('data',c=>{if(b.length<65536)b+=c;});r.on('end',()=>res(r.statusCode===200&&(b.includes('AI Forge')||b.includes('AIForge'))));});req.on('timeout',()=>{req.destroy();res(false);});req.on('error',()=>res(false));});}(async()=>{if(await checkHttp()){process.exitCode=10;return;}const listeners=[];try{const ns=execFileSync('netstat.exe',['-ano','-p','TCP'],{encoding:'utf8',timeout:3000});const seen=new Set();for(const line of ns.split(/\r?\n/)){const parts=line.trim().split(/\s+/);if(parts.length>=5&&parts[0]==='TCP'&&parts[1].endsWith(':3000')&&parts[3]==='LISTENING'){const pid=parts[4];if(seen.has(pid))continue;seen.add(pid);let pname='unknown';try{const tl=execFileSync('tasklist.exe',['/FI','PID eq '+pid,'/FO','CSV','/NH'],{encoding:'utf8',timeout:2000}).trim();if(tl&&!tl.startsWith('INFO:'))pname=tl.split(',')[0].replace(/[^a-zA-Z0-9._-]/g,'');}catch{}listeners.push('PID='+pid+' Name='+pname+' Local='+parts[1]);}}}catch{}if(listeners.length===0){const busy=await new Promise(res=>{const s=net.createConnection({host:'127.0.0.1',port:3000});s.setTimeout(1000);s.on('connect',()=>{s.destroy();res(true);});s.on('error',()=>res(false));s.on('timeout',()=>{s.destroy();res(false);});});if(busy)listeners.push('127.0.0.1:3000 (occupied)');}if(listeners.length>0){console.error('[LOI] Cong TCP 3000 dang bi chiem boi tien trinh khac (khong phai AI Forge):');for(const l of listeners)console.error('      '+l);console.error('[AN TOAN] START_AI_FORGE.cmd KHONG tu dong tat tien trinh la va KHONG mo trinh duyet vao nham ung dung.');console.error('[GOI Y] Hay dong ung dung dang dung cong 3000 roi mo lai START_AI_FORGE.cmd.');process.exitCode=20;return;}process.exitCode=0;})();"
set "PROBE_RC=%ERRORLEVEL%"

if "%PROBE_RC%"=="10" (
  echo [AI Forge] Ung dung AI Forge da chay san tai http://127.0.0.1:3000 ^(khong khoi chay chong server moi^).
  echo [AI Forge] Cach dung server: Mo cua so "AI Forge Server (127.0.0.1:3000)", nhan Ctrl + C ^(go Y neu duoc hoi^) hoac dong cua so do.
  if not "%AI_FORGE_NO_BROWSER%"=="1" (
    start "" "http://127.0.0.1:3000"
  )
  exit /b 0
)

if "%PROBE_RC%"=="20" (
  exit /b 1
)

if not "%PROBE_RC%"=="0" (
  echo [LOI] Khong the kiem tra trang thai cong 3000 ^(ma loi: %PROBE_RC%^).
  exit /b 1
)

REM 2. Uu tien production build da xac minh tai "%~dp0.next\BUILD_ID"; neu thieu thi build bang script repo
if not exist "%~dp0.next\BUILD_ID" (
  echo [AI Forge] Chua co ban production build ^(.next\BUILD_ID^). Dang chay npm.cmd run build...
  call npm.cmd run build
  if errorlevel 1 (
    echo [LOI] Build production that bai. Vui long kiem tra thong bao loi phia tren va thu lai.
    exit /b 1
  )
  if not exist "%~dp0.next\BUILD_ID" (
    echo [LOI] Khong tim thay .next\BUILD_ID sau khi build. Dung khoi chay.
    exit /b 1
  )
)

title AI Forge Server (127.0.0.1:3000)
echo ============================================================================
echo  AI FORGE - XUONG HOC LAP TRINH LOCAL-FIRST ^(http://127.0.0.1:3000^)
echo  Thu muc chay : "%~dp0"
echo  Dia chi hoc  : http://127.0.0.1:3000  ^(giu nguyen 127.0.0.1 de bao toan IndexedDB^)
echo  Cach dung    : Nhan Ctrl + C ^(go Y neu duoc hoi^) hoac dong cua so nay khi nghi hoc.
echo ============================================================================

REM 3. Mo trinh duyet mac dinh SAU KHI http://127.0.0.1:3000 san sang (HTTP 200 AI Forge)
if not "%AI_FORGE_NO_BROWSER%"=="1" (
  start /b "" node -e "const http=require('node:http'),{spawn}=require('node:child_process');function checkHttp(){return new Promise(res=>{const req=http.get({host:'127.0.0.1',port:3000,path:'/dashboard',agent:false,timeout:1500},r=>{let b='';r.setEncoding('utf8');r.on('data',c=>{if(b.length<65536)b+=c;});r.on('end',()=>res(r.statusCode===200&&(b.includes('AI Forge')||b.includes('AIForge'))));});req.on('timeout',()=>{req.destroy();res(false);});req.on('error',()=>res(false));});}(async()=>{const deadline=Date.now()+60000;while(Date.now()<deadline){if(await checkHttp()){const c=spawn('cmd.exe',['/c','start','','http://127.0.0.1:3000'],{detached:true,stdio:'ignore'});c.unref();return;}await new Promise(r=>setTimeout(r,300));}})();"
)

call npm.cmd run start
set "START_RC=%ERRORLEVEL%"
if not "%START_RC%"=="0" (
  echo [LOI] AI Forge server dung voi ma loi %START_RC%.
  exit /b %START_RC%
)
exit /b 0
