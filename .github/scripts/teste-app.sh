#!/bin/bash
# Instala os dois apps no emulador, abre, tira print e confere se não fechou sozinho.
set -u
OUT=resultados
mkdir -p "$OUT"
adb wait-for-device
sleep 45 # deixa o Android terminar de iniciar (Play Services)

testar() {
  local NOME=$1 PKG=$2 APK=$3
  echo "=== $NOME ($PKG) ===" | tee -a "$OUT/resumo.txt"
  adb install -r -g "$APK" >>"$OUT/resumo.txt" 2>&1 || { echo "FALHOU INSTALAR" | tee -a "$OUT/resumo.txt"; return; }
  adb logcat -c
  adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
  sleep 1.2; adb exec-out screencap -p >"$OUT/$NOME-abertura1.png"
  sleep 0.8; adb exec-out screencap -p >"$OUT/$NOME-abertura2.png"
  for t in 6 14 25; do
    sleep $([ $t = 6 ] && echo 6 || echo 9)
    adb exec-out screencap -p >"$OUT/$NOME-${t}s.png"
  done
  if adb shell pidof "$PKG" >/dev/null; then
    echo "app aberto: OK" | tee -a "$OUT/resumo.txt"
  else
    echo "APP FECHOU" | tee -a "$OUT/resumo.txt"
  fi
  adb logcat -d >"$OUT/$NOME-logcat.txt"
  grep -E "FATAL|AndroidRuntime|ReactNativeJS|AppPush" "$OUT/$NOME-logcat.txt" | head -60 >>"$OUT/resumo.txt"
  # volta e abre de novo (segunda abertura, sem tela de permissão)
  adb shell input keyevent KEYCODE_HOME
  sleep 2
  adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
  sleep 6
  adb exec-out screencap -p >"$OUT/$NOME-reaberto.png"
  # rola a tela de login para conferir o resto
  adb shell input swipe 540 1700 540 700 400
  sleep 2
  adb exec-out screencap -p >"$OUT/$NOME-rolado.png"
  adb shell dumpsys package "$PKG" | grep -E "versionCode|versionName" | head -2 >>"$OUT/resumo.txt"
}

testar connect br.com.connectmdcpay.app art/apk-connect/ConnectPay-emulador.apk
testar stratton br.com.strattonpay.app art/apk-stratton/Stratton-emulador.apk

echo "=== os dois apps instalados juntos ===" | tee -a "$OUT/resumo.txt"
adb shell pm list packages | grep -E "connectmdcpay|strattonpay" | tee -a "$OUT/resumo.txt"

pushtest() {
  local NOME=$1 PKG=$2 SCHEME=$3
  echo "=== push nativo $NOME ===" | tee -a "$OUT/resumo.txt"
  adb logcat -c
  adb shell am start -a android.intent.action.VIEW -d "$SCHEME://teste-push" "$PKG" >/dev/null 2>&1
  sleep 14
  adb exec-out screencap -p >"$OUT/$NOME-push.png"
  adb shell pidof "$PKG" >/dev/null && echo "app aberto depois do push: OK" | tee -a "$OUT/resumo.txt" || echo "APP FECHOU NO PUSH" | tee -a "$OUT/resumo.txt"
  adb shell dumpsys notification --noredact | grep -E "pkg=$PKG" | head -5 >>"$OUT/resumo.txt"
  adb logcat -d | grep -E "AppPush|FATAL|AndroidRuntime" | head -30 >>"$OUT/resumo.txt"
  adb shell cmd statusbar expand-notifications; sleep 2
  adb exec-out screencap -p >"$OUT/$NOME-notificacoes.png"
  adb shell cmd statusbar collapse
}
pushtest connect br.com.connectmdcpay.app connectpay
pushtest stratton br.com.strattonpay.app strattonpay

abas() {
  local NOME=$1 PKG=$2 SCHEME=$3
  echo "=== telas internas $NOME ===" | tee -a "$OUT/resumo.txt"
  adb shell am force-stop "$PKG"; adb logcat -c
  adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
  sleep 8
  adb shell am start -a android.intent.action.VIEW -d "$SCHEME://teste-abas" "$PKG" >/dev/null 2>&1
  sleep 10
  adb exec-out screencap -p >"$OUT/$NOME-inicio.png"
  # passa pelas abas (barra de baixo)
  for x in 324 540 756 972 108; do adb shell input tap $x 2280; sleep 3; adb exec-out screencap -p >"$OUT/$NOME-aba-$x.png"; done
  adb shell pidof "$PKG" >/dev/null && echo "telas internas: OK" | tee -a "$OUT/resumo.txt" || echo "APP FECHOU NAS TELAS" | tee -a "$OUT/resumo.txt"
  # Puxar para atualizar em cada aba: arrasta pra baixo devagar e confere se recarregou
  for x in 108 324 540 972; do
    adb shell input tap $x 2280; sleep 3
    adb logcat -c
    adb shell input swipe 540 650 540 1700 900
    sleep 0.3; adb exec-out screencap -p >"$OUT/$NOME-puxar-$x.png"
    sleep 2
    if adb logcat -d | grep -q PULL_REFRESH; then echo "puxar pra atualizar aba $x: OK" | tee -a "$OUT/resumo.txt"; else echo "PUXAR NÃO ATUALIZOU aba $x" | tee -a "$OUT/resumo.txt"; fi
  done
  # Comprovante em imagem (exemplo)
  adb shell am start -a android.intent.action.VIEW -d "$SCHEME://teste-comprovante" "$PKG" >/dev/null 2>&1
  sleep 6
  adb exec-out screencap -p >"$OUT/$NOME-comprovante.png"
  adb shell pidof "$PKG" >/dev/null && echo "comprovante: OK" | tee -a "$OUT/resumo.txt" || echo "APP FECHOU NO COMPROVANTE" | tee -a "$OUT/resumo.txt"
  adb shell input keyevent KEYCODE_BACK; sleep 1; adb shell input keyevent KEYCODE_BACK; sleep 1
  # Painel Admin (WebView) e telas de documento
  adb shell am start -a android.intent.action.VIEW -d "$SCHEME://admin" "$PKG" >/dev/null 2>&1
  sleep 12
  adb exec-out screencap -p >"$OUT/$NOME-admin.png"
  adb shell pidof "$PKG" >/dev/null && echo "painel admin: OK" | tee -a "$OUT/resumo.txt" || echo "APP FECHOU NO PAINEL ADMIN" | tee -a "$OUT/resumo.txt"
  adb shell input keyevent KEYCODE_BACK; sleep 2
  adb shell am start -a android.intent.action.VIEW -d "$SCHEME://documento?url=https%3A%2F%2Fexemplo-falso.com&title=Teste" "$PKG" >/dev/null 2>&1
  sleep 5
  adb exec-out screencap -p >"$OUT/$NOME-link-falso.png"
  adb shell pidof "$PKG" >/dev/null && echo "link falso bloqueado sem fechar: OK" | tee -a "$OUT/resumo.txt" || echo "APP FECHOU NO LINK" | tee -a "$OUT/resumo.txt"
  adb logcat -d | grep -E "FATAL|AndroidRuntime|Caused by|ReactNativeJS" | head -40 >>"$OUT/resumo.txt"
}
abas connect br.com.connectmdcpay.app connectpay
abas stratton br.com.strattonpay.app strattonpay

# ---------- utilidades para achar e tocar textos na tela ----------
tela() { adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml 2>/dev/null; }
tem() { tela | grep -qi "$1"; }
tocar() {
  local XY
  XY=$(tela | python3 -c "
import sys,re
x=sys.stdin.read(); alvo=sys.argv[1].lower(); fx=float(sys.argv[2])
for m in re.finditer(r'<node [^>]*>', x):
    n=m.group(0)
    t=(re.search(r'text=\"([^\"]*)\"',n) or [None,''])[1]+' '+(re.search(r'content-desc=\"([^\"]*)\"',n) or [None,''])[1]
    if alvo in t.lower():
        b=re.search(r'bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]\"',n)
        if b:
            a,c,d,e=map(int,b.groups()); print(int(a+(d-a)*fx),(c+e)//2); break
" "$1" "${2:-0.5}")
  [ -n "$XY" ] && adb shell input tap $XY && return 0
  return 1
}
vivo() { adb shell pidof "$1" >/dev/null; }
na_frente() { adb shell dumpsys window | grep -E "mCurrentFocus|mFocusedApp" | grep -q "$1"; }
garante_frente() { na_frente "$1" || { adb shell monkey -p "$1" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep 6; }; }
# toca no campo de texto número N (1 = primeiro) da tela
campo() {
  local XY
  XY=$(tela | python3 -c "
import sys,re
x=sys.stdin.read(); k=int(sys.argv[1]); i=0
for m in re.finditer(r'<node [^>]*class=\"android.widget.EditText\"[^>]*>', x):
    i+=1
    if i==k:
        a,c,d,e=map(int,re.search(r'bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]\"',m.group(0)).groups()); print((a+d)//2,(c+e)//2); break
" "$1")
  [ -n "$XY" ] && adb shell input tap $XY && return 0
  return 1
}
ok() { echo "$1: OK" | tee -a "$OUT/resumo.txt"; }
erro() { echo "ERRO: $1" | tee -a "$OUT/resumo.txt"; }
checa() { if eval "$2"; then ok "$1"; else erro "$1"; fi; }

completo() {
  local NOME=$1 PKG=$2 SCHEME=$3 APK=$4
  echo "=== teste completo $NOME ===" | tee -a "$OUT/resumo.txt"
  adb logcat -c

  # 1) Primeira vez / deslogado: tela de login e todos os botões dela
  adb shell pm clear "$PKG" >/dev/null
  adb shell pm grant "$PKG" android.permission.POST_NOTIFICATIONS 2>/dev/null
  adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
  sleep 10
  adb exec-out screencap -p >"$OUT/$NOME-c-login.png"
  checa "login aparece para quem não está logado" "tem 'Esqueceu a senha'"
  checa "teclado não abre sozinho no login" "! adb shell dumpsys input_method | grep -q 'mInputShown=true'"
  tocar "Entrar" ; sleep 2; adb exec-out screencap -p >"$OUT/$NOME-c-login-vazio.png"
  checa "Entrar sem preencher não fecha o app" "vivo $PKG"
  if tocar "Esqueceu a senha"; then sleep 5; adb exec-out screencap -p >"$OUT/$NOME-c-esqueceu.png"; checa "Esqueceu a senha abre dentro do app" "na_frente $PKG && tem 'android.webkit.WebView'"; adb shell input keyevent KEYCODE_BACK; sleep 2; garante_frente $PKG; else erro "botão Esqueceu a senha não encontrado"; fi
  if tocar "Criar conta"; then sleep 5; adb exec-out screencap -p >"$OUT/$NOME-c-criar.png"; checa "Criar conta abre dentro do app" "na_frente $PKG && tem 'android.webkit.WebView'"; adb shell input keyevent KEYCODE_BACK; sleep 2; garante_frente $PKG; else erro "botão Criar conta não encontrado"; fi
  # senha errada: tem que mostrar aviso e não fechar
  garante_frente $PKG
  campo 1 && adb shell input text "teste-automatico@exemplo.com"
  campo 2 && adb shell input text "SenhaErrada123"
  adb shell input keyevent KEYCODE_BACK; sleep 2
  adb exec-out screencap -p >"$OUT/$NOME-c-preenchido.png"
  adb logcat -d | grep LOGIN_STATE | tail -3 >>"$OUT/resumo.txt"
  tocar "Entrar" 0.5; sleep 14
  adb exec-out screencap -p >"$OUT/$NOME-c-senha-errada.png"
  checa "senha errada mostra aviso sem fechar" "vivo $PKG && na_frente $PKG && tem 'incorretos\|inválid\|Muitas tentativas\|não foi possível'"

  # 2) Sessão vencida: tem que voltar para o login sozinho
  adb shell am start -a android.intent.action.VIEW -d "$SCHEME://teste-sessao-vencida" "$PKG" >/dev/null 2>&1
  sleep 14
  adb exec-out screencap -p >"$OUT/$NOME-c-sessao-vencida.png"
  checa "sessão vencida volta para o login" "tem 'Esqueceu a senha'"

  # 3) Quem já usava abre o app SEM internet: não pode ser deslogado
  adb shell am start -a android.intent.action.VIEW -d "$SCHEME://teste-guardar-sessao" "$PKG" >/dev/null 2>&1
  sleep 5
  checa "sessão de teste guardada" "tem 'sessao-guardada'"
  # atualização por cima (mesmo APK instalado de novo, como uma versão nova)
  adb install -r -g "$APK" >/dev/null 2>&1 && ok "atualização por cima instalou" || erro "atualização por cima falhou"
  adb shell am force-stop "$PKG"
  adb shell cmd connectivity airplane-mode enable; adb shell svc wifi disable; adb shell svc data disable; sleep 4
  adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
  sleep 14
  adb exec-out screencap -p >"$OUT/$NOME-c-sem-internet.png"
  checa "sem internet: continua logado (não desloga)" "! tem 'Esqueceu a senha'"
  checa "sem internet: app aberto" "vivo $PKG"
  # internet volta: o token de teste é falso, então agora sim tem que voltar para o login
  adb shell cmd connectivity airplane-mode disable; adb shell svc wifi enable; adb shell svc data enable; sleep 12
  adb shell input swipe 540 650 540 1700 900; sleep 10
  adb exec-out screencap -p >"$OUT/$NOME-c-internet-voltou.png"
  checa "internet voltou e token inválido: volta para o login" "tem 'Esqueceu a senha'"

  # 4) Todas as telas internas (com sessão de teste)
  adb shell am start -a android.intent.action.VIEW -d "$SCHEME://teste-abas" "$PKG" >/dev/null 2>&1
  sleep 8
  for rota in avisos "cobranca/teste-1" "saque/teste-1" pagar-qr; do
    adb shell am start -a android.intent.action.VIEW -d "$SCHEME://$rota" "$PKG" >/dev/null 2>&1
    sleep 6
    f=$(echo "$rota" | tr '/' '-')
    adb exec-out screencap -p >"$OUT/$NOME-c-tela-$f.png"
    checa "tela $rota abre sem fechar" "vivo $PKG"
    adb shell input keyevent KEYCODE_BACK; sleep 2
  done

  # 5) Toques aleatórios em tudo (1.500 toques, rolagens e gestos)
  adb shell am start -a android.intent.action.VIEW -d "$SCHEME://teste-abas" "$PKG" >/dev/null 2>&1
  sleep 6
  adb logcat -c
  adb shell monkey -p "$PKG" --pct-syskeys 0 --pct-appswitch 0 --pct-anyevent 0 --throttle 200 -s 7 1500 >"$OUT/$NOME-monkey.txt" 2>&1
  adb exec-out screencap -p >"$OUT/$NOME-c-monkey-fim.png"
  if grep -q "CRASH\|Monkey aborted" "$OUT/$NOME-monkey.txt" || adb logcat -d | grep -q "FATAL EXCEPTION"; then erro "toques aleatórios derrubaram o app"; grep -A20 "CRASH\|FATAL" "$OUT/$NOME-monkey.txt" | head -40 >>"$OUT/resumo.txt"; else ok "1.500 toques aleatórios sem fechar"; fi
  adb logcat -d | grep -E "FATAL|ReactNativeJS.*(Error|error)" | head -20 >>"$OUT/resumo.txt"

  # 6) Tela pequena (celular simples)
  adb shell wm size 720x1280; adb shell wm density 300; sleep 3
  adb shell am force-stop "$PKG"
  adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
  sleep 9
  adb exec-out screencap -p >"$OUT/$NOME-p-login.png"
  adb shell am start -a android.intent.action.VIEW -d "$SCHEME://teste-abas" "$PKG" >/dev/null 2>&1
  sleep 8
  for i in 1 2 3 4 5; do
    x=$(( (i*2-1) * 72 )); adb shell input tap $x 1225; sleep 3
    adb exec-out screencap -p >"$OUT/$NOME-p-aba-$i.png"
  done
  checa "tela pequena sem fechar" "vivo $PKG"
  adb shell wm size reset; adb shell wm density reset; sleep 3
}

completo connect br.com.connectmdcpay.app connectpay art/apk-connect/ConnectPay-emulador.apk
completo stratton br.com.strattonpay.app strattonpay art/apk-stratton/Stratton-emulador.apk
cat "$OUT/resumo.txt"
exit 0
