// Comprovante em imagem, no mesmo estilo do comprovante de saque da Connect.
// Mostra uma prévia e compartilha como PNG (WhatsApp, galeria etc.).
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BRAND, LOGO, LOGO_RATIO } from '../brand';

export type ReceiptRow = { k: string; v: string; mono?: boolean };
export type ReceiptData = {
  /** "Comprovante de" + destaque, ex.: "Pix recebido" ou "saque" */
  title: string;
  amount: string;
  amountLabel?: string;
  date: string;
  details: ReceiptRow[];
  /** Segundo bloco (Pagador / Destino) */
  partyTitle?: string;
  partyIcon?: keyof typeof Ionicons.glyphMap;
  party?: ReceiptRow[];
  ids: ReceiptRow[];
};

const W = 380; // largura da arte (a imagem sai em alta resolução)
const INK = '#14151A';
const MUTED = '#6B6F7B';
const LINE = '#E6E7EC';

function Wordmark({ size = 1 }: { size?: number }) {
  const parts = BRAND.name.toUpperCase().split(' ');
  const last = parts.length > 1 ? parts.pop() : null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 * size }}>
      <Image source={LOGO} style={{ width: 40 * size, height: (40 * size) / LOGO_RATIO }} contentFit="contain" />
      <View>
        <Text style={[r.word, { fontSize: 19 * size }]}>
          {parts.join(' ')}
          {last ? <Text style={{ color: BRAND.accent }}> {last}</Text> : null}
        </Text>
        <Text style={[r.slogan, { fontSize: 6.4 * size, letterSpacing: 2.6 * size }]}>PAGAMENTOS SEM LIMITES</Text>
      </View>
    </View>
  );
}

function IconBall({ name }: { name: keyof typeof Ionicons.glyphMap }) {
  return (
    <LinearGradient colors={[BRAND.accentLight, BRAND.accent, BRAND.accentDeep]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={r.ball}>
      <Ionicons name={name} size={20} color="#fff" />
    </LinearGradient>
  );
}

function Section({ icon, title, rows }: { icon: keyof typeof Ionicons.glyphMap; title: string; rows: ReceiptRow[] }) {
  return (
    <View style={r.card}>
      <View style={r.slashes}>
        <View style={[r.slash, { opacity: 0.18 }]} />
        <View style={[r.slash, { opacity: 0.3, marginLeft: 6 }]} />
        <View style={[r.slash, { opacity: 0.9, marginLeft: 6 }]} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <IconBall name={icon} />
        <View style={r.bar} />
        <Text style={r.cardTitle}>{title}</Text>
      </View>
      <View style={{ marginLeft: 56, marginTop: 6 }}>
        {rows.map((row, i) => (
          <View key={row.k} style={[r.row, i === rows.length - 1 && { borderBottomWidth: 0 }]}>
            <Text style={r.rowK}>{row.k}</Text>
            <Text style={[r.rowV, row.mono && r.mono]}>{row.v}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function ReceiptArt({ data }: { data: ReceiptData }) {
  return (
    <View style={r.page} collapsable={false}>
      {/* faixas diagonais do topo e do rodapé */}
      <View style={r.topDark} />
      <View style={r.topAccent} />
      <View style={r.topLine} />
      <View style={r.botDark} />
      <View style={r.botAccent} />

      <Wordmark />

      <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 22, gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Text style={r.h1}>
            Comprovante de <Text style={{ color: BRAND.accent }}>{data.title}</Text>
          </Text>
          <Text style={r.sub}>Transação realizada com sucesso</Text>
          <View style={r.underline} />
        </View>
        <View style={r.dateCard}>
          <View style={r.dateIcon}>
            <Ionicons name="calendar-outline" size={17} color={BRAND.accent} />
          </View>
          <View>
            <Text style={r.dateK}>Data e hora</Text>
            <Text style={r.dateV}>{data.date}</Text>
            <Text style={r.dateZ}>Horário de Brasília</Text>
          </View>
        </View>
      </View>

      <View style={r.valueCard}>
        <View style={r.valueEdge} />
        <IconBall name="cash-outline" />
        <View style={r.bar} />
        <Text style={r.cardTitle}>{data.amountLabel ?? 'Valor'}</Text>
        <View style={r.valueBox}>
          <Text style={r.value} numberOfLines={1} adjustsFontSizeToFit>
            {data.amount}
          </Text>
        </View>
      </View>

      <Section icon="document-text-outline" title="Detalhes da transação" rows={data.details} />
      {data.party?.length ? <Section icon={data.partyIcon ?? 'person-outline'} title={data.partyTitle ?? 'Pagador'} rows={data.party} /> : null}

      <View style={r.foot}>
        <View style={{ flexDirection: 'row' }}>
          <View style={{ width: 128, paddingRight: 10 }}>
            <Wordmark size={0.62} />
            <Text style={r.regK}>Registro eletrônico</Text>
            <Text style={r.regV}>Guarde os identificadores para consulta</Text>
          </View>
          <View style={r.footSplit} />
          <View style={{ flex: 1, paddingLeft: 10 }}>
            <Text style={r.footBrand}>{BRAND.name}</Text>
            {data.ids.map((row) => (
              <View key={row.k} style={r.idRow}>
                <Text style={r.idK}>{row.k}</Text>
                <Text style={r.idV}>{row.v}</Text>
              </View>
            ))}
          </View>
        </View>
        <View style={r.footLine} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
          <View style={r.info}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 11 }}>i</Text>
          </View>
          <Text style={r.disc}>
            Registro emitido pelo app {BRAND.name} com dados confirmados pelo gateway. Não substitui comprovante bancário oficial. Guarde para consultas.
          </Text>
        </View>
      </View>
      <Text style={r.copy}>© {BRAND.copyright}</Text>
    </View>
  );
}

/** Botão "Compartilhar comprovante": abre a prévia e envia a imagem */
export function useReceipt() {
  const [data, setData] = useState<ReceiptData | null>(null);
  const [busy, setBusy] = useState(false);
  const ref = useRef<View>(null);
  const ins = useSafeAreaInsets();

  const share = async () => {
    if (!ref.current) return;
    setBusy(true);
    try {
      const uri = await captureRef(ref, { format: 'png', quality: 1, result: 'tmpfile', width: 1140 });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: `Comprovante ${BRAND.name}` });
    } catch {
      Alert.alert('Não foi possível gerar o comprovante', 'Tente de novo em instantes.');
    } finally {
      setBusy(false);
    }
  };

  const node = (
    <Modal visible={!!data} transparent animationType="slide" onRequestClose={() => setData(null)} statusBarTranslucent>
      <View style={[r.modal, { paddingTop: ins.top + 10, paddingBottom: ins.bottom + 12 }]}>
        <ScrollView contentContainerStyle={{ alignItems: 'center', paddingVertical: 8 }} showsVerticalScrollIndicator={false}>
          <View ref={ref} collapsable={false} style={{ borderRadius: 18, overflow: 'hidden' }}>
            {data ? <ReceiptArt data={data} /> : null}
          </View>
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 18, paddingTop: 10 }}>
          <Pressable onPress={() => setData(null)} style={[r.btn, r.btnGhost]}>
            <Text style={r.btnGhostText}>Fechar</Text>
          </Pressable>
          <Pressable onPress={share} disabled={busy} style={[r.btn, { backgroundColor: BRAND.accent, flex: 1.6 }]}>
            {busy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="share-social" size={18} color="#fff" />
                <Text style={r.btnText}>Compartilhar imagem</Text>
              </>
            )}
          </Pressable>
        </View>
      </View>
    </Modal>
  );

  return { open: setData, node };
}

const r = StyleSheet.create({
  page: { width: W, backgroundColor: '#F6F7F9', padding: 18, paddingBottom: 14, overflow: 'hidden' },
  topDark: { position: 'absolute', right: -70, top: -40, width: 230, height: 90, backgroundColor: INK, transform: [{ rotate: '-28deg' }] },
  topAccent: { position: 'absolute', right: -50, top: 38, width: 200, height: 8, backgroundColor: BRAND.accent, transform: [{ rotate: '-28deg' }] },
  topLine: { position: 'absolute', right: 70, top: 20, width: 120, height: 1, backgroundColor: BRAND.accent, opacity: 0.35, transform: [{ rotate: '-28deg' }] },
  botDark: { position: 'absolute', left: -60, bottom: -40, width: 200, height: 70, backgroundColor: INK, transform: [{ rotate: '28deg' }] },
  botAccent: { position: 'absolute', right: -60, bottom: 10, width: 180, height: 6, backgroundColor: BRAND.accent, transform: [{ rotate: '-35deg' }] },
  word: { color: INK, fontWeight: '900', letterSpacing: 0.3 },
  slogan: { color: MUTED, fontWeight: '600', marginTop: 2 },
  h1: { color: INK, fontSize: 21, fontWeight: '900', letterSpacing: -0.4, lineHeight: 25 },
  sub: { color: MUTED, fontSize: 11.5, marginTop: 4 },
  underline: { width: 38, height: 3, borderRadius: 2, backgroundColor: BRAND.accent, marginTop: 8 },
  dateCard: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 12, padding: 9, shadowColor: '#000', shadowOpacity: 0.07, shadowRadius: 8, elevation: 2 },
  dateIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: BRAND.accent + '18', alignItems: 'center', justifyContent: 'center' },
  dateK: { color: INK, fontSize: 10.5 },
  dateV: { color: INK, fontSize: 10.5, fontWeight: '800', marginTop: 1 },
  dateZ: { color: MUTED, fontSize: 8.5, marginTop: 1 },
  valueCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 16, padding: 12, marginTop: 16, overflow: 'hidden' },
  valueEdge: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: BRAND.accent },
  valueBox: { marginLeft: 'auto', backgroundColor: BRAND.accent + '14', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 12, maxWidth: 170 },
  value: { color: BRAND.accent, fontSize: 21, fontWeight: '900' },
  ball: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  bar: { width: 2, height: 22, backgroundColor: BRAND.accent, borderRadius: 1 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 12, marginTop: 12, overflow: 'hidden' },
  cardTitle: { color: INK, fontSize: 15.5, fontWeight: '800' },
  slashes: { position: 'absolute', right: 14, top: 10, flexDirection: 'row' },
  slash: { width: 2, height: 26, backgroundColor: BRAND.accent, transform: [{ rotate: '40deg' }] },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: LINE, gap: 10 },
  rowK: { color: '#3A3D46', fontSize: 11.5, flexShrink: 0 },
  rowV: { color: INK, fontSize: 11.5, fontWeight: '800', textAlign: 'right', flex: 1 },
  mono: { fontFamily: 'monospace', fontSize: 10.5 },
  foot: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: BRAND.accent, padding: 12, marginTop: 14 },
  footSplit: { width: 1, backgroundColor: LINE },
  regK: { color: INK, fontSize: 9.5, fontWeight: '800', marginTop: 10 },
  regV: { color: MUTED, fontSize: 8, marginTop: 2 },
  footBrand: { color: BRAND.accent, fontSize: 12, fontWeight: '900', marginBottom: 4 },
  idRow: { borderBottomWidth: 1, borderBottomColor: LINE, paddingVertical: 4 },
  idK: { color: MUTED, fontSize: 8.5 },
  idV: { color: INK, fontSize: 9, fontFamily: 'monospace', marginTop: 1 },
  footLine: { height: 1, backgroundColor: BRAND.accent, opacity: 0.6, marginVertical: 9 },
  info: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#7A7E89', alignItems: 'center', justifyContent: 'center' },
  disc: { color: MUTED, fontSize: 8.5, flex: 1, lineHeight: 12 },
  copy: { color: MUTED, fontSize: 7.5, textAlign: 'center', marginTop: 9, letterSpacing: 0.8 },
  modal: { flex: 1, backgroundColor: 'rgba(0,0,0,0.88)' },
  btn: { flex: 1, height: 52, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  btnGhost: { backgroundColor: 'rgba(255,255,255,0.08)' },
  btnGhostText: { color: '#fff', fontSize: 15.5, fontWeight: '700' },
  btnText: { color: '#fff', fontSize: 15.5, fontWeight: '800' },
});
