@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Apagando arquivos que sairam do projeto...
for %%f in ("LEIA-ME.txt" "commit-msg.txt" "msg-limpeza.txt" "limpar.bat" "img\capa.jpg" "ferramentas\dump.py") do if exist %%f del /q %%f
echo Pronto. Agora abra o GitHub Desktop, confira as mudancas e clique em Commit e Push.
pause
(goto) 2>nul & del "%~f0"
