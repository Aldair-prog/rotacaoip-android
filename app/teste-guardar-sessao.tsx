import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { E2E } from '../src/e2e';
import { C } from '../src/theme';

// Tela técnica do teste automático: guarda uma sessão de mentira, como a de quem já usava o app
// (usada para testar: abrir sem internet, atualizar por cima e sessão que venceu)
export default function TesteGuardarSessao() {
  return E2E ? <Guardar /> : <Redirect href="/" />;
}

function Guardar() {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    Promise.all([
      SecureStore.setItemAsync('cp_refresh_token', 'refresh-de-teste'),
      SecureStore.setItemAsync('cp_last_email', 'teste-automatico@exemplo.com'),
    ]).then(() => setOk(true));
  }, []);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: C.text, fontSize: 20 }}>{ok ? 'sessao-guardada' : 'guardando'}</Text>
    </View>
  );
}
