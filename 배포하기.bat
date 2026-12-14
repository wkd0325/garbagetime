@echo off
chcp 65001 >nul
setlocal DisableDelayedExpansion
title [가비지타임] 원클릭 GitHub 업로드 및 Render 자동 배포

:: 스크립트가 위치한 폴더(c:\가비지)로 작업 디렉토리 이동
cd /d "%~dp0"

echo ============================================================================
echo   🏀 [가비지타임] 원클릭 GitHub 자동 업로드 ^& Render 자동 배포 스크립트
echo ============================================================================
echo.

:: ----------------------------------------------------------------------------
:: 1. Git 설치 여부 자동 확인 및 자동 설치
:: ----------------------------------------------------------------------------
git --version >nul 2>&1
if not errorlevel 1 goto :GIT_READY

echo [안내] 기본 PATH에서 Git을 찾지 못해 표준 설치 경로를 탐색합니다...
if exist "C:\Program Files\Git\cmd\git.exe" set "PATH=%PATH%;C:\Program Files\Git\cmd"
if exist "C:\Program Files (x86)\Git\cmd\git.exe" set "PATH=%PATH%;C:\Program Files (x86)\Git\cmd"
if exist "%LOCALAPPDATA%\Programs\Git\cmd\git.exe" set "PATH=%PATH%;%LOCALAPPDATA%\Programs\Git\cmd"

git --version >nul 2>&1
if not errorlevel 1 goto :GIT_READY

echo.
echo [설치] PC에 Git이 설치되어 있지 않습니다.
echo        winget을 통해 Git 자동 설치를 시작합니다... ^(관리자 권한 창이 뜨면 '예'를 눌러주세요^)
echo.
winget install --id Git.Git -e --source winget

if exist "C:\Program Files\Git\cmd\git.exe" set "PATH=%PATH%;C:\Program Files\Git\cmd"
if exist "C:\Program Files (x86)\Git\cmd\git.exe" set "PATH=%PATH%;C:\Program Files (x86)\Git\cmd"
if exist "%LOCALAPPDATA%\Programs\Git\cmd\git.exe" set "PATH=%PATH%;%LOCALAPPDATA%\Programs\Git\cmd"

git --version >nul 2>&1
if not errorlevel 1 goto :GIT_READY

echo.
echo [오류] Git이 설치되지 않았거나 환경변수 적용을 위해 창을 다시 열어야 합니다.
echo        수동 설치 링크: https://git-scm.com/download/win
echo        설치 완료 후 이 [배포하기.bat] 파일을 다시 더블클릭 해주세요.
echo.
pause
exit /b 1

:GIT_READY
set "GIT_VER="
for /f "delims=" %%v in ('git --version') do set "GIT_VER=%%v"
echo [확인] Git 준비 완료 (%GIT_VER%)

:: ----------------------------------------------------------------------------
:: 2. 최초 1회 Git 저장소 초기화 및 사용자 정보 설정
:: ----------------------------------------------------------------------------
if not exist ".git" (
    echo [초기화] 로컬 Git 저장소^(.git^)를 최초 생성합니다...
    git init
    git branch -M main
) else (
    git branch -M main >nul 2>&1
)

set "GIT_USER="
for /f "delims=" %%u in ('git config user.name 2^>nul') do set "GIT_USER=%%u"
if "%GIT_USER%"=="" (
    git config user.name "GarbageTime Admin"
    echo [설정] 로컬 Git user.name 기본값 설정 완료 ^(GarbageTime Admin^)
)

set "GIT_EMAIL="
for /f "delims=" %%e in ('git config user.email 2^>nul') do set "GIT_EMAIL=%%e"
if "%GIT_EMAIL%"=="" (
    git config user.email "admin@garbagetime.local"
    echo [설정] 로컬 Git user.email 기본값 설정 완료 ^(admin@garbagetime.local^)
)

:: ----------------------------------------------------------------------------
:: 3. 원격 저장소(origin) 확인 및 최초 1회 등록
:: ----------------------------------------------------------------------------
set "ORIGIN_URL="
for /f "delims=" %%r in ('git remote get-url origin 2^>nul') do set "ORIGIN_URL=%%r"
if not "%ORIGIN_URL%"=="" goto :ORIGIN_READY

:ASK_REMOTE
echo.
echo ============================================================================
echo   🔗 [최초 1회 설정] 연결할 GitHub 저장소 주소를 입력해주세요.
echo   예시: https://github.com/내아이디/garbagetime.git
echo ============================================================================
set "INPUT_URL="
set /p "INPUT_URL=GitHub 저장소 주소 입력: "
if defined INPUT_URL (
    set "INPUT_URL=%INPUT_URL:"=%"
    set "INPUT_URL=%INPUT_URL: =%"
)

if "%INPUT_URL%"=="" (
    echo [경고] 주소가 비어 있습니다. 다시 입력해주세요.
    goto :ASK_REMOTE
)

git remote remove origin >nul 2>&1
git remote add origin "%INPUT_URL%"
if errorlevel 1 (
    echo [오류] 원격 저장소 등록에 실패했습니다. 주소를 다시 확인해주세요.
    goto :ASK_REMOTE
)
set "ORIGIN_URL=%INPUT_URL%"
echo [등록 완료] 원격 저장소가 연결되었습니다: %ORIGIN_URL%

:ORIGIN_READY
echo [원격 저장소] %ORIGIN_URL%
echo.

:: ----------------------------------------------------------------------------
:: 4. 원클릭 자동 스테이징 · 커밋 · 강제 푸시 (--force)
:: ----------------------------------------------------------------------------
echo [1/3] 배포 대상 핵심 파일을 스테이징^(git add^)합니다...
git add index.html admin.html server.py Procfile requirements.txt render.yaml icon.svg manifest.webmanifest sw.js .gitignore

echo [2/3] 변경사항 커밋^(git commit^)을 생성합니다...
git diff --cached --quiet
if not errorlevel 1 goto :CHECK_HEAD_COMMIT

git commit -m "Deploy GarbageTime update (%DATE% %TIME%)"
goto :DO_PUSH

:CHECK_HEAD_COMMIT
git rev-parse --verify HEAD >nul 2>&1
if not errorlevel 1 (
    echo [안내] 이전 커밋 이후 추가로 변경된 파일이 없습니다. 기존 최신 커밋을 그대로 푸시합니다.
) else (
    git commit --allow-empty -m "Initial deploy GarbageTime (%DATE% %TIME%)"
)

:DO_PUSH
echo.
echo [3/3] GitHub main 브랜치로 최신 코드를 업로드^(git push --force^)합니다...
echo       ^(최초 실행 시 GitHub 로그인 창이 뜨면 로그인을 진행해주세요^)
echo.
git push -u origin main --force
if errorlevel 1 goto :PUSH_ERROR

echo.
echo ============================================================================
echo   ✅ GitHub 업로드 완료! 약 1~2분 뒤 https://garbagetime.onrender.com 에 자동 반영됩니다.
echo ============================================================================
echo.
pause
exit /b 0

:PUSH_ERROR
echo.
echo ============================================================================
echo   ❌ [업로드 실패] GitHub 푸시 중 오류가 발생했습니다.
echo   - GitHub 로그인 인증 창이 닫혔거나 저장소 주소가 잘못되었을 수 있습니다.
echo   - 저장소 주소를 다시 입력하려면 아래에서 Y 를 입력해주세요.
echo ============================================================================
set "RETRY_URL="
set /p "RETRY_URL=저장소 주소를 새로 입력하시겠습니까? (Y/N): "
if /i "%RETRY_URL%"=="Y" (
    git remote remove origin >nul 2>&1
    goto :ASK_REMOTE
)
pause
exit /b 1
