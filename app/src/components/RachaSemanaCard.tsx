import { Pressable, StyleSheet, Text, View } from "react-native";
import { DatosRacha, EstadoRacha, semanaDe } from "../racha";
import { todayKey } from "../utils/date";
import { Colors, useThemedStyles } from "../theme";
import RachaDia from "./RachaDia";
import { textoDias } from "./RachaChip";

export const INICIALES = ["L", "M", "X", "J", "V", "S", "D"];

type Props = { estado: EstadoRacha; datos: DatosRacha; onPress: () => void };

/** Tarjeta con la racha y los 7 días de esta semana (de lunes a domingo). */
export default function RachaSemanaCard({ estado, datos, onPress }: Props) {
  const styles = useThemedStyles(makeStyles);
  const semana = semanaDe(datos, todayKey());

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`Racha de ${textoDias(estado.actual)}. Ver detalle`}
    >
      <View style={styles.cabecera}>
        <Text style={styles.titulo}>
          <Text style={estado.actual === 0 && styles.apagada}>🔥</Text> Tu racha
        </Text>
        <Text style={styles.dias}>{textoDias(estado.actual)}</Text>
      </View>
      <Text style={styles.mejor}>
        {estado.actual > 0 ? `Mejor racha: ${textoDias(estado.mejor)}` : "Apunta una comida hoy para empezar tu racha"}
      </Text>

      <View style={styles.semana}>
        {semana.map((dia, i) => (
          <View key={dia.fecha} style={styles.dia}>
            <Text style={[styles.inicial, dia.esHoy && styles.inicialHoy]}>{INICIALES[i]}</Text>
            <RachaDia dia={dia} size={28} texto={dia.estado !== "vacio" ? "✓" : undefined} />
          </View>
        ))}
      </View>
    </Pressable>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      marginHorizontal: 16,
      marginBottom: 12,
      paddingVertical: 14,
      paddingHorizontal: 16,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    pressed: { opacity: 0.7 },
    cabecera: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    titulo: { fontSize: 15, fontWeight: "700", color: colors.text },
    apagada: { opacity: 0.4 },
    dias: { fontSize: 15, fontWeight: "700", color: colors.streakText },
    mejor: { fontSize: 13, color: colors.muted, marginTop: 2, marginBottom: 12 },
    semana: { flexDirection: "row", justifyContent: "space-between" },
    dia: { alignItems: "center", gap: 6 },
    inicial: { fontSize: 12, fontWeight: "600", color: colors.muted },
    inicialHoy: { color: colors.streakText, fontWeight: "800" },
  });
