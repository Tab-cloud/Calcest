@echo off
echo ============================================
echo Calcest - 安装依赖
echo ============================================
echo.
echo 检查管理员权限...

net session >nul 2>&1
if %errorLevel% == 0 (
    echo [OK] 已有管理员权限
) else (
    echo [错误] 请以管理员身份运行此脚本!
    echo 右键点击此文件，选择"以管理员身份运行"
    pause
    exit /b 1
)

echo.
echo 删除旧的 node_modules...
rmdir /s /q node_modules 2>nul
rmdir /s /q apps\api\node_modules 2>nul
rmdir /s /q apps\admin\node_modules 2>nul

echo.
echo 安装依赖 (使用 bun)...
bun install

if %errorLevel% == 0 (
    echo.
    echo ============================================
    echo [成功] 依赖安装完成!
    echo ============================================
) else (
    echo.
    echo [错误] 安装失败，请检查错误信息
)

pause
