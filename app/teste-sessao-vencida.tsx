import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { E2E } from '../src/e2e';
import { setSession } from '../src/lib/api';
import { useSession } from '../src/session';
import { C } from '../src/theme';

// Tela técnica do teste automático: simula uma sessão vencida (tokens inválidos)
// O app tem que perceber e voltar para o login, sem fechar
export default function TesteSessaoVencida() {
  return E2E ? <Vencida /> : <Redirect href="/" />;
}

function Vencida() {
  const { testSignIn } = useSession();
  useEffect(() => {
    setSession({ accessToken: 'token-vencido', refreshToken: 'refresh-vencido', expiresAt: null });
    testSignIn();
    setTimeout(() => router.replace('/(tabs)'), 300);
  }, [testSignIn]);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Text style={{ color: C.text }}>sessao-vencida</Text>
    </View>
  );
}
