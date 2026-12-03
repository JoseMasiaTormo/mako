import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { calendarioDelMes, DatosRacha, EstadoRacha, formatoRestante, METAS_MEDALLAS } from "../racha";
import { MONTHS, todayKey } from "../utils/date";
import { Colors, useThemedStyles } from "../theme";
import FloatingCard from "./FloatingCard";
import RachaDia from "./RachaDia";
import { textoDias } from "./RachaChip";
import { INICIALES } from "./RachaSemanaCard";
import RecuperarRachaAnuncio, { textoVuelve } from "./RecuperarRachaAnuncio";
import { useRestante } from "./RachaPerdidaModal";

type Props = {
  visible: boolean;
  estado: EstadoRacha;
  datos: DatosRacha;
  onRecuperar: () => void;
  onClose: () => void;
};

const mesActual = () => ({ anio: new Date().getFullYear(), mes: new Date().getMonth() });

/** Detalle de la racha: actual y mejor, calendario del mes, medallas y recuperación. */
export default function RachaDetalleModal({ visible, estado, datos, onRecuperar, onClose }: Props) {
  const styles = useThemedStyles(makeStyles);
  const hoy = todayKey();
  const [mes, setMes] = useState(mesActual);
  const restante = useRestante(estado.rota?.limite ?? null);

  // Al cerrarlo vuelve al mes actual, para la próxima vez que se abra.
  const cerrar = () => {
    setMes(mesActual());
    onClose();
  };

  const esMesActual = mes.anio === mesActual().anio && mes.mes === mesActual().mes;
  const moverMes = (n: number) =>
    setMes(({ anio, mes: m }) => {
      const d = new Date(anio, m + n, 1);
      return { anio: d.getFullYear(), mes: d.getMonth() };
    });

  const semanas = calendarioDelMes(datos, mes.anio, mes.mes, hoy);
  const conseguidas = new Set([...datos.medallas, ...estado.medallasNuevas]);

  let recuperacion: string;
  if (!estado.recuperacionDisponible)
    recuperacion = `Ya has recuperado tu racha esta semana. Vuelve a estar disponible ${textoVuelve(estado.recuperacionVuelve ?? hoy)}.`;
  else if (estado.rota) recuperacion = `Tu racha de ${textoDias(estado.rota.dias)} se ha roto. Te quedan ${formatoRestante(restante)} para recuperarla.`;
  else recuperacion = "Si un día se te olvida apuntar, esta semana puedes recuperar tu racha viendo un anuncio.";

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={cerrar}>
      <FloatingCard>
        <View style={styles.cabecera}>
          <Text style={styles.title}>Tu racha</Text>
          <Pressable onPress={cerrar} hitSlop={12} accessibilityRole="button" accessibilityLabel="Cerrar">
            <Text style={styles.cerrar}>✕</Text>
          </Pressable>
        </View>

        <View style={styles.grande}>
          <Text style={styles.llama}>🔥</Text>
          <Text style={styles.numero}>{estado.actual}</Text>
        </View>
        <Text style={styles.subtitulo}>{estado.actual === 1 ? "día seguido" : "días seguidos"}</Text>
        <Text style={styles.mejor}>Mejor racha: {textoDias(estado.mejor)}</Text>

        <View style={styles.mesFila}>
          <Pressable onPress={() => moverMes(-1)} hitSlop={12} accessibilityLabel="Mes anterior">
            <Text style={styles.flecha}>‹</Text>
          </Pressable>
          <Text style={styles.mes}>
            {MONTHS[mes.mes]} {mes.anio}
          </Text>
          <Pressable
            onPress={() => moverMes(1)}
            hitSlop={12}
            disabled={esMesActual}
            accessibilityLabel="Mes siguiente"
          >
            <Text style={[styles.flecha, esMesActual && styles.flechaOff]}>›</Text>
          </Pressable>
        </View>

        <View style={styles.semana}>
          {INICIALES.map((l) => (
            <Text key={l} style={styles.inicial}>
              {l}
            </Text>
          ))}
        </View>
        {semanas.map((semana, i) => (
          <View key={i} style={styles.semana}>
            {semana.map((dia, j) => (
              <View key={j} style={styles.celda}>
                {dia && <RachaDia dia={dia} size={32} texto={String(Number(dia.fecha.slice(8)))} />}
              </View>
            ))}
          </View>
        ))}
        <View style={styles.leyenda}>
          <View style={[styles.punto, styles.puntoRegistrado]} />
          <Text style={styles.leyendaTexto}>Apuntado</Text>
          <View style={[styles.punto, styles.puntoRecuperado]} />
          <Text style={styles.leyendaTexto}>Recuperado</Text>
        </View>

        <Text style={styles.seccion}>Medallas</Text>
        <View style={styles.medallas}>
          {METAS_MEDALLAS.map((m) => {
            const ok = conseguidas.has(m);
            return (
              <View key={m} style={[styles.medalla, ok && styles.medallaOk]}>
                <Text style={[styles.medallaIcono, !ok && styles.apagado]}>🏅</Text>
                <Text style={[styles.medallaDias, !ok && styles.medallaDiasOff]}>{m} días</Text>
                <Text style={styles.medallaNota}>{ok ? "¡Conseguida!" : `Faltan ${m - estado.actual}`}</Text>
              </View>
            );
          })}
        </View>

        <Text style={styles.seccion}>Recuperar con un anuncio</Text>
        <Text style={styles.recuperacion}>{recuperacion}</Text>
        {estado.rota && estado.recuperacionDisponible && restante > 0 && (
          <RecuperarRachaAnuncio disponible vuelve={null} onRecompensa={onRecuperar} />
        )}
      </FloatingCard>
    </Modal>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    cabecera: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    title: { fontSize: 20, fontWeight: "700", color: colors.text },
    cerrar: { fontSize: 20, color: colors.muted },
    grande: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 12 },
    llama: { fontSize: 40 },
    numero: { fontSize: 56, fontWeight: "800", color: colors.streakText },
    subtitulo: { fontSize: 15, color: colors.muted, textAlign: "center" },
    mejor: { fontSize: 14, fontWeight: "600", color: colors.text, textAlign: "center", marginTop: 6 },
    mesFila: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 20,
      marginBottom: 8,
    },
    flecha: { fontSize: 28, color: colors.text, paddingHorizontal: 8 },
    flechaOff: { color: colors.border },
    mes: { fontSize: 16, fontWeight: "600", color: colors.text, textTransform: "capitalize" },
    semana: { flexDirection: "row", marginBottom: 6 },
    celda: { flex: 1, alignItems: "center" },
    inicial: { flex: 1, textAlign: "center", fontSize: 12, fontWeight: "600", color: colors.muted },
    leyenda: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 4 },
    punto: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: colors.streak },
    puntoRegistrado: { backgroundColor: colors.streak },
    puntoRecuperado: { backgroundColor: colors.streakSoft, marginLeft: 10 },
    leyendaTexto: { fontSize: 12, color: colors.muted },
    seccion: { fontSize: 16, fontWeight: "700", color: colors.text, marginTop: 22, marginBottom: 10 },
    medallas: { flexDirection: "row", gap: 8 },
    medalla: {
      flex: 1,
      alignItems: "center",
      paddingVertical: 10,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.bg,
    },
    medallaOk: { borderColor: colors.streak, backgroundColor: colors.streakSoft },
    medallaIcono: { fontSize: 30 },
    apagado: { opacity: 0.25 },
    medallaDias: { fontSize: 14, fontWeight: "700", color: colors.text, marginTop: 4 },
    medallaDiasOff: { color: colors.muted },
    medallaNota: { fontSize: 12, color: colors.muted, marginTop: 2 },
    recuperacion: { fontSize: 14, color: colors.muted, lineHeight: 20, marginBottom: 12 },
  });
