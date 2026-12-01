// Pestaña Objetivos: tu peso, tus datos y tus objetivos diarios. Para editar se abre el GoalsModal.
import { useCallback, useEffect, useState } from "react";
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSQLiteContext } from "expo-sqlite";
import {
  getGoals,
  getModoObjetivos,
  getPerfil,
  Goals,
  ModoObjetivos,
  saveGoals,
  savePerfil,
  setModoObjetivos,
} from "../db";
import { getRemindersEnabled, setRemindersEnabled, syncReminders, TipoRecordatorio } from "../reminders";
import { getObjetivoPasos } from "../pasos";
import { ACTIVIDADES, calcularObjetivos, LIMITES, METAS, Perfil, RITMOS } from "../utils/objetivos";
import { todayKey } from "../utils/date";
import { Colors, useTheme, useThemedStyles } from "../theme";
import GoalsModal, { GuardarObjetivos } from "../components/GoalsModal";
import FloatingCard from "../components/FloatingCard";

type Props = {
  activo: boolean;
  /** Cambia cada vez que otra pantalla pide abrir el editor (p. ej. «Pon tus objetivos» en Día). */
  editorPedido: number;
};

const miles = (n: number) => Math.round(n).toLocaleString("es-ES");
const decimal = (n: number) => n.toLocaleString("es-ES", { maximumFractionDigits: 1 });

export default function ObjetivosScreen({ activo, editorPedido }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const [goals, setGoals] = useState<Goals | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [modo, setModo] = useState<ModoObjetivos>("manual");
  const [pasos, setPasos] = useState(0);
  const [reminders, setReminders] = useState<Record<TipoRecordatorio, boolean>>({ agua: false, comidas: false });
  const [editor, setEditor] = useState(false);
  const [pesando, setPesando] = useState(false);

  const cargar = useCallback(async () => {
    const [g, p, m, o, agua, comidas] = await Promise.all([
      getGoals(db),
      getPerfil(db).catch(() => null),
      getModoObjetivos(db).catch(() => "manual" as const),
      getObjetivoPasos(db),
      getRemindersEnabled(db, "agua").catch(() => false),
      getRemindersEnabled(db, "comidas").catch(() => false),
    ]);
    setGoals(g);
    setPerfil(p);
    setModo(m);
    setPasos(o);
    setReminders({ agua, comidas });
  }, [db]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- solo cambia el estado tras leer la base de datos
    if (activo) cargar();
  }, [activo, cargar]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- abre el editor cuando lo pide otra pestaña
    if (editorPedido > 0) setEditor(true);
  }, [editorPedido]);

  const handleSave = async ({ goals: g, perfil: p, modo: m }: GuardarObjetivos) => {
    await saveGoals(db, g);
    if (p) await savePerfil(db, p, todayKey());
    await setModoObjetivos(db, m);
    setGoals(g);
    if (p) setPerfil(p);
    setModo(m);
    setEditor(false);
    syncReminders(db).catch(() => {});
  };

  const handleToggleReminders = async (tipo: TipoRecordatorio, on: boolean) => {
    setReminders((r) => ({ ...r, [tipo]: on }));
    const ok = await setRemindersEnabled(db, tipo, on).catch(() => false);
    setReminders((r) => ({ ...r, [tipo]: ok }));
    if (on && !ok) {
      Alert.alert(
        "Notificaciones desactivadas",
        "Para recibir los recordatorios, permite las notificaciones de Mako en los ajustes del móvil.",
      );
    }
  };

  const apuntarPeso = async (kg: number) => {
    if (!perfil) return;
    const nuevo = { ...perfil, peso: kg };
    await savePerfil(db, nuevo, todayKey());
    setPerfil(nuevo);
    // Con objetivos calculados, cambiar el peso los recalcula (el agua se queda como estaba).
    if (modo === "auto" && goals) {
      const c = calcularObjetivos(nuevo);
      const g = { kcal: c.kcal, protein: c.protein, carbs: c.carbs, fat: c.fat, water: goals.water };
      await saveGoals(db, g);
      setGoals(g);
    }
    setPesando(false);
  };

  const actividad = ACTIVIDADES.find((a) => a.value === perfil?.actividad)?.titulo;
  const metaTexto = () => {
    if (!perfil) return "";
    if (perfil.meta === "mantener") return "Mantener";
    const kg = RITMOS.find((r) => r.value === perfil.ritmo)?.kgSemana ?? 0.5;
    const titulo = METAS.find((m) => m.value === perfil.meta)?.titulo ?? "";
    return `${titulo} ${decimal(kg)} kg/sem`;
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Objetivos</Text>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Peso</Text>
          <Text style={styles.peso}>
            {perfil ? decimal(perfil.peso) : "—"} <Text style={styles.pesoUnidad}>kg</Text>
          </Text>
          <Pressable
            style={({ pressed }) => [styles.botonBorde, pressed && styles.pressed]}
            onPress={() => (perfil ? setPesando(true) : setEditor(true))}
            accessibilityRole="button"
          >
            <Text style={styles.botonBordeText}>{perfil ? "Apuntar peso de hoy" : "Pon tus datos"}</Text>
          </Pressable>
          {perfil && modo === "auto" ? (
            <Text style={styles.hint}>Al cambiar tu peso, tus objetivos se recalculan solos.</Text>
          ) : null}
        </View>

        <View style={[styles.card, styles.lista]}>
          <Text style={[styles.cardLabel, styles.listaLabel]}>Tus datos</Text>
          {perfil ? (
            <>
              <Fila
                titulo="Sexo · Edad · Altura"
                valor={`${perfil.sexo === "hombre" ? "H" : "M"} · ${perfil.edad} · ${perfil.altura} cm`}
                onPress={() => setEditor(true)}
              />
              <Fila titulo="Actividad" valor={actividad ?? ""} onPress={() => setEditor(true)} />
              <Fila titulo="Meta" valor={metaTexto()} onPress={() => setEditor(true)} ultima />
            </>
          ) : (
            <Fila titulo="Rellena tus datos" valor="" onPress={() => setEditor(true)} ultima />
          )}
        </View>

        <View style={styles.card}>
          <View style={styles.objHeader}>
            <Text style={styles.cardLabel}>Objetivos diarios</Text>
            {goals ? <Text style={styles.badge}>{modo === "auto" ? "Con mis datos" : "A mano"}</Text> : null}
          </View>
          {goals ? (
            <>
              <View style={styles.macros}>
                <Macro valor={miles(goals.kcal)} label="kcal" color={colors.text} />
                <Macro valor={miles(goals.protein)} label="prot. g" color={colors.protein} />
                <Macro valor={miles(goals.carbs)} label="carbos g" color={colors.carbs} />
                <Macro valor={miles(goals.fat)} label="grasa g" color={colors.fat} />
              </View>
              <Text style={styles.hint}>
                {goals.water ? `Agua ${decimal(goals.water / 1000)} L · ` : ""}Pasos {miles(pasos)}
                {reminders.agua || reminders.comidas ? " · Recordatorios activados" : ""}
              </Text>
            </>
          ) : (
            <Text style={styles.hint}>Aún no tienes objetivos. Calcúlalos con tus datos o ponlos a mano.</Text>
          )}
          <Pressable
            style={({ pressed }) => [styles.boton, pressed && styles.pressed]}
            onPress={() => setEditor(true)}
            accessibilityRole="button"
          >
            <Text style={styles.botonText}>{goals ? "Editar objetivos y recordatorios" : "Pon tus objetivos"}</Text>
          </Pressable>
        </View>
      </ScrollView>

      <GoalsModal
        visible={editor}
        initial={goals}
        perfil={perfil}
        modo={modo}
        onClose={() => setEditor(false)}
        onSave={handleSave}
        reminders={reminders}
        onToggleReminders={handleToggleReminders}
      />

      <PesoModal
        visible={pesando}
        initial={perfil?.peso ?? 0}
        onClose={() => setPesando(false)}
        onSave={(kg) => apuntarPeso(kg).catch(() => Alert.alert("Ups", "No se pudo guardar el peso."))}
      />
    </SafeAreaView>
  );
}

function Fila({
  titulo,
  valor,
  onPress,
  ultima,
}: {
  titulo: string;
  valor: string;
  onPress: () => void;
  ultima?: boolean;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      style={({ pressed }) => [styles.fila, !ultima && styles.filaBorde, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
    >
      <Text style={styles.filaTitulo}>{titulo}</Text>
      <Text style={styles.filaValor} numberOfLines={1}>
        {valor} ›
      </Text>
    </Pressable>
  );
}

function Macro({ valor, label, color }: { valor: string; label: string; color: string }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.macro}>
      <Text style={[styles.macroValor, { color }]}>{valor}</Text>
      <Text style={styles.macroLabel}>{label}</Text>
    </View>
  );
}

function PesoModal({
  visible,
  initial,
  onClose,
  onSave,
}: {
  visible: boolean;
  initial: number;
  onClose: () => void;
  onSave: (kg: number) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useTheme();
  const [valor, setValor] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- rellena el campo al abrir
    if (visible) setValor(initial ? String(initial).replace(".", ",") : "");
  }, [visible, initial]);

  const guardar = () => {
    const kg = Math.round(parseFloat(valor.replace(",", ".")) * 10) / 10;
    if (!Number.isFinite(kg) || kg < LIMITES.peso.min || kg > LIMITES.peso.max) {
      Alert.alert("Peso no válido", `Pon tu peso en kg, entre ${LIMITES.peso.min} y ${LIMITES.peso.max}.`);
      return;
    }
    onSave(kg);
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <FloatingCard>
        <Text style={styles.modalTitle}>Peso de hoy</Text>
        <View style={styles.inputBox}>
          <TextInput
            style={styles.input}
            value={valor}
            onChangeText={setValor}
            keyboardType="decimal-pad"
            placeholderTextColor={colors.muted}
            selectTextOnFocus
            autoFocus
            accessibilityLabel="Peso de hoy en kilos"
          />
          <Text style={styles.unidad}>kg</Text>
        </View>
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
    title: { fontSize: 26, fontWeight: "700", color: colors.text, marginHorizontal: 4 },
    card: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      padding: 16,
      gap: 10,
    },
    cardLabel: { fontSize: 13, color: colors.muted },
    peso: { fontSize: 30, fontWeight: "700", color: colors.text },
    pesoUnidad: { fontSize: 16, fontWeight: "500", color: colors.muted },
    hint: { fontSize: 12, color: colors.muted, lineHeight: 17 },
    pressed: { opacity: 0.6 },
    botonBorde: {
      minHeight: 44,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    botonBordeText: { fontSize: 15, fontWeight: "700", color: colors.primary },
    boton: {
      minHeight: 44,
      borderRadius: 12,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 4,
    },
    botonText: { fontSize: 15, fontWeight: "700", color: "#fff" },
    lista: { padding: 0, gap: 0, overflow: "hidden" },
    listaLabel: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
    fila: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 13,
    },
    filaBorde: { borderBottomWidth: 1, borderBottomColor: colors.border },
    filaTitulo: { fontSize: 16, color: colors.text },
    filaValor: { flexShrink: 1, fontSize: 15, color: colors.muted },
    objHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    badge: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.text,
      backgroundColor: colors.bg,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 8,
      overflow: "hidden",
    },
    macros: { flexDirection: "row", gap: 6 },
    macro: { flex: 1, alignItems: "center" },
    macroValor: { fontSize: 18, fontWeight: "700" },
    macroLabel: { fontSize: 11, color: colors.muted },

    modalTitle: { fontSize: 20, fontWeight: "700", color: colors.text, marginBottom: 16 },
    inputBox: {
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      paddingHorizontal: 12,
    },
    input: { flex: 1, paddingVertical: 10, fontSize: 18, color: colors.text },
    unidad: { fontSize: 15, color: colors.muted, marginLeft: 4 },
    modalBotones: { flexDirection: "row", gap: 10, marginTop: 20 },
    modalBoton: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: "center" },
    cancelar: { backgroundColor: colors.bg },
    guardar: { backgroundColor: colors.primary },
    cancelarText: { color: colors.text, fontWeight: "600", fontSize: 16 },
    guardarText: { color: "#fff", fontWeight: "600", fontSize: 16 },
  });
