import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View, Platform } from 'react-native';
import { router } from 'expo-router';
import { WebView } from 'react-native-webview';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { impact } from '../src/components/ui';
import { C } from '../src/theme';
import { adoptRefreshToken, getDevice, getSession, setPanelOpen } from '../src/lib/api';
import { useSession } from '../src/session';
import { BRAND, LOGO } from '../src/brand';
import { openDoc } from '../src/lib/docs';

// Algumas opções são só do iPhone e não estão nos tipos do pacote
const WebViewAny = WebView as any;

const HOST = BRAND.host;
const ADMIN_URL = `https://${HOST}/admin/dashboard`;
const PANEL_BG = '#0E1015'; // fundo do painel, pra não aparecer "borda" de navegador

/**
 * Entra já logado: o app passa a própria sessão (mesmo formato que o painel guarda
 * no navegador) e, se o painel renovar o token, o app adota o novo pra não deslogar.
 * Também deixa a página com cara de app: sem zoom, sem seleção de texto, sem o "pulo" do Safari.
 */
function bridge(refreshToken: string | null, email: string, deviceId: string, fingerprint: string, accent: string) {
  const store = refreshToken ? JSON.stringify({ state: { refreshToken, otpSessionToken: null, email }, version: 0 }) : null;
  return `
(function () {
  try {
    if (${JSON.stringify(store)} && sessionStorage.getItem('cp_bridge') !== '1') {
      sessionStorage.setItem('cp_bridge', '1');
      localStorage.setItem('AuthenticationStore', ${JSON.stringify(store)});
      localStorage.setItem('vexa:device-id', ${JSON.stringify(deviceId)});
      localStorage.setItem('vexa:device-fingerprint', ${JSON.stringify(fingerprint)});
    }
  } catch (e) {}

  function nativeFeel() {
    try {
      var vp = document.querySelector('meta[name=viewport]');
      if (!vp) { vp = document.createElement('meta'); vp.name = 'viewport'; document.head.appendChild(vp); }
      vp.content = 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover';
      if (!document.getElementById('cp-native')) {
        var st = document.createElement('style');
        st.id = 'cp-native';
        st.textContent =
          '*{-webkit-tap-highlight-color:transparent!important;-webkit-touch-callout:none}' +
          'body{-webkit-user-select:none;user-select:none}' +
          'html,body,*{-webkit-overflow-scrolling:touch}' +
          'input,textarea,[contenteditable]{-webkit-user-select:text;user-select:text}' +
          '::-webkit-scrollbar{display:none}';
        document.head.appendChild(st);
      }
    } catch (e) {}
  }
  document.addEventListener('DOMContentLoaded', nativeFeel);
  nativeFeel();

  // Tocar na logo do painel (menu lateral / topo) volta pro app do usuário
  document.addEventListener('click', function (e) {
    try {
      var img = e.target && e.target.closest && e.target.closest('img');
      if (!img) return;
      var r = img.getBoundingClientRect();
      var looksLogo = /logo|uploads\/files/i.test((img.getAttribute('src') || '') + ' ' + (img.getAttribute('alt') || ''));
      if (looksLogo && r.top < 260) {
        e.preventDefault();
        e.stopPropagation();
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'exit' }));
      }
    } catch (err) {}
  }, true);

  // Puxar pra baixo pra recarregar o painel (funciona no Android e no iPhone)
  (function pullToRefresh() {
    var ACCENT = ${JSON.stringify(accent)};
    var startY = 0, pull = 0, active = false, el = null, spin = null;
    function scroller(t) {
      while (t && t !== document.body && t !== document.documentElement) {
        var cs = getComputedStyle(t);
        if (/(auto|scroll)/.test(cs.overflowY) && t.scrollHeight > t.clientHeight + 2) return t;
        t = t.parentElement;
      }
      return document.scrollingElement || document.documentElement;
    }
    function ui() {
      if (el) return;
      el = document.createElement('div');
      el.style.cssText = 'position:fixed;left:50%;top:0;z-index:2147483647;width:44px;height:44px;margin-left:-22px;border-radius:22px;background:#1E1F25;box-shadow:0 6px 20px rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;transform:translateY(-60px);opacity:0;pointer-events:none;border:1px solid rgba(255,255,255,.12)';
      spin = document.createElement('div');
      spin.style.cssText = 'width:22px;height:22px;border-radius:50%;border:3px solid rgba(255,255,255,.15);border-top-color:' + ACCENT;
      el.appendChild(spin);
      document.documentElement.appendChild(el);
      var k = document.createElement('style');
      k.textContent = '@keyframes cpspin{to{transform:rotate(360deg)}}';
      document.head.appendChild(k);
    }
    document.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      var sc = scroller(e.target);
      active = (sc.scrollTop || 0) <= 0 && (window.scrollY || 0) <= 0;
      startY = e.touches[0].clientY; pull = 0;
    }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      if (!active) return;
      pull = e.touches[0].clientY - startY;
      if (pull <= 0) { if (el) el.style.opacity = 0; return; }
      ui();
      var d = Math.min(pull * 0.5, 90);
      el.style.transition = 'none';
      el.style.opacity = Math.min(d / 50, 1);
      el.style.transform = 'translateY(' + (d - 20) + 'px)';
      spin.style.transform = 'rotate(' + (pull * 2) + 'deg)';
    }, { passive: true });
    document.addEventListener('touchend', function () {
      if (!active || !el) { active = false; return; }
      active = false;
      if (pull * 0.5 >= 70) {
        el.style.transition = 'transform .2s';
        el.style.transform = 'translateY(50px)';
        spin.style.animation = 'cpspin .7s linear infinite';
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'reload' }));
        setTimeout(function () { location.reload(); }, 350);
      } else {
        el.style.transition = 'transform .2s, opacity .2s';
        el.style.transform = 'translateY(-60px)';
        el.style.opacity = 0;
      }
    }, { passive: true });
  })();

  var last = ${JSON.stringify(refreshToken)};
  function sync() {
    try {
      var s = JSON.parse(localStorage.getItem('AuthenticationStore') || '{}');
      var rt = s && s.state && s.state.refreshToken;
      if (rt && rt !== last) {
        last = rt;
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'refreshToken', value: rt }));
      }
    } catch (e) {}
  }
  setInterval(sync, 1500);
  window.addEventListener('pagehide', sync);
})();
true;`;
}

export default function Admin() {
  const ins = useSafeAreaInsets();
  const web = useRef<WebView>(null);
  const [progress, setProgress] = useState(0);
  const { lastEmail } = useSession();
  const leave = () => {
    impact();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  useEffect(() => {
    setPanelOpen(true);
    return () => setPanelOpen(false);
  }, []);

  const injected = useMemo(() => {
    const d = getDevice();
    return bridge(getSession()?.refreshToken ?? null, lastEmail, d.id, d.fingerprint, BRAND.accent);
    // calcula uma vez ao abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: PANEL_BG, paddingTop: ins.top }}>
      {progress < 1 ? <View style={[st.progress, { top: ins.top, width: `${Math.max(progress, 0.08) * 100}%` }]} /> : null}

      <WebViewAny
        ref={web}
        source={{ uri: ADMIN_URL }}
        style={{ flex: 1, backgroundColor: PANEL_BG }}
        containerStyle={{ backgroundColor: PANEL_BG }}
        injectedJavaScriptBeforeContentLoaded={injected}
        onMessage={(e: any) => {
          try {
            const m = JSON.parse(e.nativeEvent.data);
            if (m?.type === 'refreshToken' && typeof m.value === 'string') adoptRefreshToken(m.value);
            if (m?.type === 'exit') leave();
            if (m?.type === 'reload') impact();
          } catch {}
        }}
        originWhitelist={['https://*']}
        sharedCookiesEnabled
        domStorageEnabled
        javaScriptEnabled
        // Opções que só existem no iPhone ficam separadas: no Android elas derrubavam o app
        {...((Platform.OS === 'ios'
          ? {
              bounces: true,
              decelerationRate: 'normal',
              contentInsetAdjustmentBehavior: 'never',
              automaticallyAdjustContentInsets: false,
              allowsLinkPreview: false,
              dataDetectorTypes: ['none'],
              textInteractionEnabled: true,
            }
          : { overScrollMode: 'never', setSupportMultipleWindows: false }) as any)}
        onLoadProgress={(e: any) => setProgress(e.nativeEvent.progress)}
        onShouldStartLoadWithRequest={(req: any) => {
          // Fica no painel; outros sites abrem dentro do app; WhatsApp, telefone e e-mail abrem no app certo
          if (req.url.startsWith('about:') || req.url.startsWith('blob:') || req.url.includes(HOST)) return true;
          if (/^https?:/i.test(req.url) && !/wa\.me|whatsapp\.com/i.test(req.url)) {
            openDoc(req.url, 'Página');
          } else {
            Linking.openURL(req.url).catch(() => {});
          }
          return false;
        }}
        startInLoadingState
        renderLoading={() => (
          <View style={st.loading}>
            <ActivityIndicator color={C.red} />
          </View>
        )}
      />

      {/* Logo no topo: toca pra voltar pro app do usuário (a logo do menu lateral faz o mesmo) */}
      <Pressable accessibilityLabel="Voltar para o app" onPress={leave} hitSlop={12} style={[st.logoBtn, { top: ins.top + 16 }]}>
        <Image source={LOGO} style={{ width: 38, height: 35 }} contentFit="contain" />
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  progress: { position: 'absolute', left: 0, height: 2, backgroundColor: C.red, zIndex: 5 },
  loading: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: PANEL_BG },
  logoBtn: { position: 'absolute', alignSelf: 'center', zIndex: 10, padding: 4 },
});
