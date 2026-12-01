// Pestaña Pasos: anillo con los pasos de hoy, kcal/km/minutos, la semana y cómo se calcula.
import { useCallback, useEffect, useState } from "react";
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSQLiteContext } from "expo-sqlite";
import { getPerfil } from "../db";
import { usePasos } from "../hooks/usePasos";
import {
  abrirAjustesHealthConnect,
  ALTURA_DEFECTO,
  getObjetivoPasos,
  getSumarKcalPasos,
  kcalDePasos,
  kmDePasos,
  leerSemana,
  minutosDePasos,
  MOVIL_CUENTA_PASOS,
  OBJETIVO_PASOS_DEFECTO,
  PESO_DEFECTO,
  setObjetivoPasos,
  setSumarKcalPasos,
  zancada,
} from "../pasos";
import type { Perfil } from "../utils/objetivos";
import { fromKey, todayKey } from "../utils/date";
import { Colors, useTheme, useThemedStyles } from "../theme";
import ProgressRing from "../components/ProgressRing";
import FloatingCard from "../components/FloatingCard";

type Props = {
  activo: boolean;
  /** Lleva a Objetivos con el editor abierto, para cambiar peso y altura. */
  onEditarObjetivos: () => void;
};

const LETRAS = ["L", "M", "X", "J", "V", "S", "D"];
const miles = (n: number) => Math.round(n).toLocaleString("es-ES");
const decimal = (n: number, d = 1) => n.toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });

export default function PasosScreen({ activo, onEditarObjetivos }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const hoy = todayKey();
  const { estado, pasos, conectar } = usePasos(hoy, activo);
  const [objetivo, setObjetivo] = useState(OBJETIVO_PASOS_DEFECTO);
  const [sumar, setSumar] = useState(false);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [semana, setSemana] = useState<{ dia: string; pasos: number | null }[]>([]);
  const [editando, setEditando] = useState(false);

  const cargar = useCallback(async () => {
    const [o, s, p] = await Promise.all([getObjetivoPasos(db), getSumarKcalPasos(db), getPerfil(db).catch(() => null)]);
    setObjetivo(o);
    setSumar(s);
    setPerfil(p);
  }, [db]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- solo cambia el estado tras leer la base de datos
    if (activo) cargar();
  }, [activo, cargar]);

  // La semana se vuelve a leer cada vez que cambian los pasos de hoy.
  useEffect(() => {
    if (estado !== "ok" || !activo) return;
    leerSemana(hoy)
      .then(setSemana)
      .catch(() => {});
  }, [estado, pasos, activo, hoy]);

  const altura = perfil?.altura || ALTURA_DEFECTO;
  const peso = perfil?.peso || PESO_DEFECTO;
  const n = pasos ?? 0;
  const kcal = kcalDePasos(n, altura, peso);
  const faltan = objetivo - n;

  const toggleSumar = (on: boolean) => {
    setSumar(on);
    setSumarKcalPasos(db, on).catch(() => {});
  };

  const guardarObjetivo = (v: number) => {
    setObjetivo(v);
    setObjetivoPasos(db, v).catch(() => {});
    setEditando(false);
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Pasos</Text>
          <Text style={styles.headerHoy}>Hoy</Text>
        </View>

        {estado === "cargando" ? null : estado === "no-disponible" ? (
          <Aviso
            titulo="Health Connect no está disponible"
            texto="Para contar tus pasos, Mako usa Health Connect, de Google. Este móvil no lo tiene o no es compatible."
          />
        ) : estado === "actualizar" ? (
          <Aviso
            titulo="Actualiza Health Connect"
            texto="Hace falta una versión más nueva de Health Connect. Actualízala desde Google Play y vuelve aquí."
          />
        ) : estado === "sin-permiso" ? (
          <View style={styles.card}>
            <Text style={styles.avisoTitulo}>Cuenta tus pasos</Text>
            <Text style={styles.avisoTexto}>
              Mako lee tus pasos de Health Connect, de Google.{" "}
              {MOVIL_CUENTA_PASOS
                ? "Tu móvil los cuenta solo, aunque Mako esté cerrada, en cuanto le des permiso."
                : "En tu versión de Android hace falta otra app que cuente los pasos y los guarde en Health Connect (por ejemplo, Google Fit o Samsung Health)."}
            </Text>
            <Text style={styles.avisoTexto}>Tus pasos solo se leen; no salen de tu móvil.</Text>
            <Pressable style={styles.boton} onPress={conectar} accessibilityRole="button">
              <Text style={styles.botonText}>Conectar Health Connect</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={[styles.card, styles.ringCard]}>
              <ProgressRing
                size={210}
                stroke={18}
                progress={objetivo > 0 ? n / objetivo : 0}
                color={colors.steps}
                track={colors.stepsTrack}
              >
                <Text style={styles.ringPasos}>{miles(n)}</Text>
                <Pressable onPress={() => setEditando(true)} hitSlop={8} accessibilityRole="button">
                  <Text style={styles.ringObjetivo}>de {miles(objetivo)} pasos ✎</Text>
                </Pressable>
                <Text style={styles.ringFaltan}>
                  {faltan > 0 ? `Te faltan ${miles(faltan)}` : "¡Objetivo cumplido!"}
                </Text>
              </ProgressRing>

              <View style={styles.stats}>
                <Stat valor={miles(kcal)} label="kcal quemadas" destacado />
                <Stat valor={decimal(kmDePasos(n, altura))} label="km" />
                <Stat valor={miles(minutosDePasos(n))} label="min andando" />
              </View>
            </View>

            {semana.length === 7 && <Semana semana={semana} objetivo={objetivo} hoy={hoy} />}

            <View style={styles.card}>
              <Text style={styles.cardLabel}>{perfil ? "Calculado con tus datos" : "Calculado con datos de ejemplo"}</Text>
              <View style={styles.datosRow}>
                <Text style={styles.datosText}>
                  Peso {decimal(peso)} kg · Zancada {Math.round(zancada(altura) * 100)} cm
                </Text>
                <Pressable onPress={onEditarObjetivos} hitSlop={8} accessibilityRole="button">
                  <Text style={styles.enlace}>{perfil ? "Cambiar" : "Poner mis datos"}</Text>
                </Pressable>
              </View>

              <View style={styles.sumar}>
                <View style={styles.sumarText}>
                  <Text style={styles.sumarTitulo}>Sumar estas kcal a mi objetivo</Text>
                  <Text style={styles.hint}>
                    {sumar
                      ? `Hoy sumas ${miles(kcal)} kcal a tu objetivo del día.`
                      : "Tu objetivo ya cuenta con tu actividad. Actívalo si elegiste «Poco o nada» o pones tus kcal a mano."}
                  </Text>
                </View>
                <Switch
                  value={sumar}
                  onValueChange={toggleSumar}
                  trackColor={{ true: colors.steps, false: colors.border }}
                  thumbColor="#fff"
                />
              </View>
            </View>

            {!MOVIL_CUENTA_PASOS && n === 0 && (
              <Aviso
                titulo="¿No ves tus pasos?"
                texto="En tu versión de Android el móvil no los cuenta solo: hace falta una app como Google Fit o Samsung Health que los guarde en Health Connect."
              />
            )}
          </>
        )}

        {estado !== "no-disponible" && estado !== "cargando" && (
          <Pressable onPress={abrirAjustesHealthConnect} hitSlop={8} style={styles.ajustes}>
            <Text style={styles.ajustesText}>Ajustes de Health Connect</Text>
          </Pressable>
        )}
      </ScrollView>

      <ObjetivoModal
        visible={editando}
        initial={objetivo}
        onClose={() => setEditando(false)}
        onSave={guardarObjetivo}
      />
    </SafeAreaView>
  );
}

function Aviso({ titulo, texto }: { titulo: string; texto: string }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.card}>
      <Text style={styles.avisoTitulo}>{titulo}</Text>
      <Text style={styles.avisoTexto}>{texto}</Text>
    </View>
  );
}

function Stat({ valor, label, destacado }: { valor: string; label: string; destacado?: boolean }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={[styles.stat, destacado && styles.statDestacado]}>
      <Text style={[styles.statValor, destacado && styles.statValorDestacado]}>{valor}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const ALTO_BARRAS = 110;

function Semana({
  semana,
  objetivo,
  hoy,
}: {
  semana: { dia: string; pasos: number | null }[];
  objetivo: number;
  hoy: string;
}) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useTheme();
  const pasados = semana.filter((d) => d.pasos != null) as { dia: string; pasos: number }[];
  const media = pasados.length ? pasados.reduce((s, d) => s + d.pasos, 0) / pasados.length : 0;
  const cumplidos = pasados.filter((d) => d.pasos >= objetivo).length;
  // La escala llega al menos un poco por encima del objetivo, para que se vea la línea.
  const max = Math.max(objetivo * 1.25, ...pasados.map((d) => d.pasos));
  const alto = (v: number) => Math.max(4, (v / max) * ALTO_BARRAS);

  return (
    <View style={styles.card}>
      <View style={styles.semanaHeader}>
        <Text style={styles.cardLabel}>Esta semana</Text>
        <Text style={styles.cardLabel}>media {miles(media)}</Text>
      </View>
      <View style={styles.barras}>
        <View style={[styles.lineaObjetivo, { bottom: alto(objetivo), borderColor: colors.stepsTrack }]} />
        {semana.map((d) => {
          const esHoy = d.dia === hoy;
          const cumplido = d.pasos != null && d.pasos >= objetivo;
          return (
            <View key={d.dia} style={styles.barraCol}>
              {d.pasos != null && (
                <View
                  style={[
                    styles.barra,
                    { height: alto(d.pasos), backgroundColor: cumplido ? colors.steps : colors.stepsTrack },
                    esHoy && { borderWidth: 2, borderColor: colors.stepsText },
                  ]}
                />
              )}
            </View>
          );
        })}
      </View>
      <View style={styles.letras}>
        {semana.map((d) => {
          const i = (fromKey(d.dia).getDay() + 6) % 7;
          return (
            <Text key={d.dia} style={[styles.letra, d.dia === hoy && styles.letraHoy]}>
              {LETRAS[i]}
            </Text>
          );
        })}
      </View>
      <Text style={styles.hint}>
        Oscuro = objetivo cumplido ({cumplidos} de {pasados.length} {pasados.length === 1 ? "día" : "días"})
      </Text>
    </View>
  );
}

function ObjetivoModal({
  visible,
  initial,
  onClose,
  onSave,
}: {
  visible: boolean;
  initial: number;
  onClose: () => void;
  onSave: (v: number) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useTheme();
  const [valor, setValor] = useState(String(initial));

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- rellena el campo al abrir
    if (visible) setValor(String(initial));
  }, [visible, initial]);

  const guardar = () => {
    const v = Math.round(Number(valor.replace(/\D/g, "")));
    if (!v || v < 1000 || v > 50000) {
      Alert.alert("Objetivo no válido", "Pon un objetivo entre 1.000 y 50.000 pasos.");
      return;
    }
    onSave(v);
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <FloatingCard>
        <Text style={styles.modalTitle}>Objetivo de pasos</Text>
        <View style={styles.presets}>
          {[6000, 8000, 10000, 12000].map((p) => {
            const on = valor === String(p);
            return (
              <Pressable key={p} style={[styles.preset, on && styles.presetOn]} onPress={() => setValor(String(p))}>
                <Text style={[styles.presetText, on && styles.presetTextOn]}>{miles(p)}</Text>
              </Pressable>
            );
          })}
        </View>
        <TextInput
          style={styles.input}
          value={valor}
          onChangeText={setValor}
          keyboardType="number-pad"
          placeholderTextColor={colors.muted}
          selectTextOnFocus
          accessibilityLabel="Objetivo de pasos al día"
        />
        <View style={styles.modalBotones}>
          <Pressable style={[styles.modalBoton, styles.cancelar]} onPress={onClose}>
            <Text style={styles.cancelarText}>Cancelar</Text>
          </Pressable>
          <Pressable style={[styles.modalBoton, styles.guardar]} onPress={guardar}>
            <Text style={styles.guardarText}>Guardar</Text>
          </Pressable>
        </View>
      </FloatingCard>
    </Modal>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.bg },
    content: { padding: 16, paddingTop: 20, gap: 12 },
    header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 4 },
    title: { fontSize: 26, fontWeight: "700", color: colors.text },
    headerHoy: { fontSize: 15, color: colors.muted },
    card: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      padding: 16,
      gap: 10,
    },
    ringCard: { alignItems: "center", gap: 16, paddingVertical: 20 },
    ringPasos: { fontSize: 40, fontWeight: "700", color: colors.text },
    ringObjetivo: { fontSize: 14, color: colors.muted },
    ringFaltan: { fontSize: 13, fontWeight: "600", color: colors.stepsText, marginTop: 4 },
    stats: { flexDirection: "row", gap: 8, alignSelf: "stretch" },
    stat: { flex: 1, backgroundColor: colors.bg, borderRadius: 14, paddingVertical: 10, alignItems: "center" },
    statDestacado: { backgroundColor: colors.stepsSoft },
    statValor: { fontSize: 20, fontWeight: "700", color: colors.text },
    statValorDestacado: { color: colors.stepsText },
    statLabel: { fontSize: 12, color: colors.muted },
    cardLabel: { fontSize: 13, color: colors.muted },
    semanaHeader: { flexDirection: "row", justifyContent: "space-between" },
    barras: { height: ALTO_BARRAS, flexDirection: "row", alignItems: "flex-end", gap: 10 },
    lineaObjetivo: { position: "absolute", left: 0, right: 0, borderTopWidth: 1.5, borderStyle: "dashed" },
    barraCol: { flex: 1, height: "100%", justifyContent: "flex-end" },
    barra: { borderRadius: 6 },
    letras: { flexDirection: "row", gap: 10 },
    letra: { flex: 1, textAlign: "center", fontSize: 12, color: colors.muted },
    letraHoy: { color: colors.text, fontWeight: "700" },
    hint: { fontSize: 12, color: colors.muted, lineHeight: 17 },
    datosRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
    datosText: { flex: 1, fontSize: 15, color: colors.text },
    enlace: { fontSize: 15, fontWeight: "700", color: colors.stepsText },
    sumar: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 4 },
    sumarText: { flex: 1, gap: 2 },
    sumarTitulo: { fontSize: 15, fontWeight: "600", color: colors.text },
    avisoTitulo: { fontSize: 17, fontWeight: "700", color: colors.text },
    avisoTexto: { fontSize: 14, color: colors.muted, lineHeight: 20 },
    boton: {
      backgroundColor: colors.steps,
      borderRadius: 12,
      paddingVertical: 14,
      alignItems: "center",
      marginTop: 4,
    },
    botonText: { color: "#fff", fontWeight: "700", fontSize: 16 },
    ajustes: { alignItems: "center", paddingVertical: 8 },
    ajustesText: { fontSize: 14, color: colors.muted, textDecorationLine: "underline" },

    modalTitle: { fontSize: 20, fontWeight: "700", color: colors.text, marginBottom: 16 },
    presets: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
    preset: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.steps,
    },
    presetOn: { backgroundColor: colors.steps },
    presetText: { color: colors.stepsText, fontWeight: "600" },
    presetTextOn: { color: "#fff" },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 16,
      color: colors.text,
    },
    modalBotones: { flexDirection: "row", gap: 10, marginTop: 20 },
    modalBoton: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: "center" },
    cancelar: { backgroundColor: colors.bg },
    guardar: { backgroundColor: colors.steps },
    cancelarText: { color: colors.text, fontWeight: "600", fontSize: 16 },
    guardarText: { color: "#fff", fontWeight: "600", fontSize: 16 },
  });
