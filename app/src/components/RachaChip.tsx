import { Pressable, StyleSheet, Text } from "react-native";
import { Colors, useThemedStyles } from "../theme";

/** "1 día", "5 días". */
export const textoDias = (n: number) => `${n} ${n === 1 ? "día" : "días"}`;

/** Chip de la cabecera con la racha actual. Al tocarlo se abre el detalle. */
export default function RachaChip({ dias, onPress }: { dias: number; onPress: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const activa = dias > 0;

  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.chip, !activa && styles.apagada, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`Racha de ${textoDias(dias)}. Ver detalle`}
    >
      <Text style={[styles.llama, !activa && styles.llamaApagada]}>🔥</Text>
      <Text style={[styles.texto, !activa && styles.textoApagado]}>{textoDias(dias)}</Text>
    </Pressable>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingVertical: 5,
      paddingHorizontal: 10,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.streak,
      backgroundColor: colors.streakSoft,
    },
    apagada: { borderColor: colors.border, backgroundColor: colors.card },
    pressed: { opacity: 0.7 },
    llama: { fontSize: 15 },
    llamaApagada: { opacity: 0.4 },
    texto: { fontSize: 14, fontWeight: "700", color: colors.streakText },
    textoApagado: { color: colors.muted },
  });
