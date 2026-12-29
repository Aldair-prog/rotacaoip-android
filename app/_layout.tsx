import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SessionProvider, useSession } from '../src/session';
import { LockScreen, PrivacyShield } from '../src/components/LockScreen';
import { Intro } from '../src/components/Intro';
import { C } from '../src/theme';
import { useNotificationWatcher } from '../src/lib/notify';

SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 200, fade: true });

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: C.bg, card: C.bg, primary: C.red, text: C.text, border: C.border },
};

function Gate() {
  const { status, locked, appActive, isAdmin } = useSession();
  useNotificationWatcher(status === 'signedIn');

  // Conta administrativa: abre o Painel Admin direto ao entrar (uma vez por abertura do app)
  const adminOpened = useRef(false);
  useEffect(() => {
    if (status !== 'signedIn') {
      adminOpened.current = false;
      return;
    }
    if (isAdmin && !locked && !adminOpened.current) {
      adminOpened.current = true;
      const t = setTimeout(() => router.push('/admin'), 1500); // deixa o app carregar antes
      return () => clearTimeout(t);
    }
  }, [status, isAdmin, locked]);

  // Abertura animada: entra no lugar da tela de abertura fixa e sai quando o app carregou
  const [intro, setIntro] = useState(true);
  const endIntro = useCallback(() => setIntro(false), []);
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  const loading = status === 'loading';
  const signedIn = status === 'signedIn';
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {loading ? null : (
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: C.bg },
          // arrastar da esquerda para a direita (em qualquer parte da tela) volta para a tela anterior
          animation: 'slide_from_right',
          gestureEnabled: true,
          fullScreenGestureEnabled: true,
        }}
      >
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="cobranca/[id]" />
          <Stack.Screen name="saque/[id]" />
          <Stack.Screen name="pagar-qr" />
          {/* painel web: só arrastar da borda esquerda, para não brigar com a rolagem da página */}
          <Stack.Screen name="admin" options={{ fullScreenGestureEnabled: false }} />
          <Stack.Screen name="avisos" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="login" options={{ animation: 'fade' }} />
        </Stack.Protected>
        {/* Páginas oficiais (recuperar senha, criar conta, termos): abrem logado ou não */}
        <Stack.Screen name="documento" />
      </Stack>
      )}
      {signedIn && locked ? <LockScreen /> : null}
      {signedIn && !locked && !appActive ? <PrivacyShield /> : null}
      {intro ? <Intro done={!loading} onFinish={endIntro} /> : null}
    </View>
  );
}

/** Se alguma tela der erro, mostra isto em vez de fechar o app */
export function ErrorBoundary({ retry }: { error: Error; retry: () => Promise<void> }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 30 }}>
      <Text style={{ color: C.text, fontSize: 22, fontWeight: '800', textAlign: 'center' }}>Algo não saiu como esperado</Text>
      <Text style={{ color: C.muted, fontSize: 15, marginTop: 10, textAlign: 'center' }}>
        Seus dados estão seguros. Toque abaixo para continuar.
      </Text>
      <Pressable
        onPress={() => retry()}
        style={({ pressed }) => ({ marginTop: 24, backgroundColor: C.red, borderRadius: 30, paddingVertical: 14, paddingHorizontal: 34, opacity: pressed ? 0.8 : 1 })}
      >
        <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>Tentar de novo</Text>
      </Pressable>
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider value={theme}>
        <SessionProvider>
          <StatusBar style="light" />
          <Gate />
        </SessionProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
