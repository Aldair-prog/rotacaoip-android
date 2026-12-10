import { useEffect } from 'react';
import { View } from 'react-native';
import { Redirect } from 'expo-router';
import { E2E } from '../src/e2e';
import { useReceipt } from '../src/components/Receipt';
import { C } from '../src/theme';

// Tela técnica do teste automático: mostra um comprovante de exemplo para conferir o desenho
export default function TesteComprovante() {
  return E2E ? <Exemplo /> : <Redirect href="/" />;
}

function Exemplo() {
  const receipt = useReceipt();
  useEffect(() => {
    receipt.open({
      title: 'Pix recebido',
      amount: 'R$ 4.800,00',
      date: '10/12/2026, 16:30',
      details: [
        { k: 'Situação', v: 'Pago' },
        { k: 'Tipo de transferência', v: 'SISTEMA PIX (SPI)' },
        { k: 'Cobrança criada em', v: '10/12/2026 às 16:03' },
        { k: 'Pago em', v: '10/12/2026 às 16:30' },
        { k: 'Descrição', v: 'Depósito' },
      ],
      partyTitle: 'Pagador',
      partyIcon: 'person-outline',
      party: [{ k: 'Nome', v: 'Connect Pay' }],
      ids: [{ k: 'ID da transação', v: '3b98b9cd-a1da-4d7d-a950-8e6722f81793' }],
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <View style={{ flex: 1, backgroundColor: C.bg }}>{receipt.node}</View>;
}
