@echo off
echo =======================================
echo   GameStats Backend Server
echo =======================================
echo.
echo Iniciando servidor en http://localhost:8080
echo Presiona Ctrl+C para detener el servidor
echo.
cd cmd\server
go run main.go
pause

