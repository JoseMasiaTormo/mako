// Tarjeta estrecha de pasos en la pantalla del día, al lado del agua. Al pulsarla se va a la pestaña Pasos.
import { Pressable, StyleSheet, Text } from "react-native";
import { Colors, useTheme, useThemedStyles } from "../theme";
import type { EstadoPasos } from "../pasos";
import ProgressRing from "./ProgressRing";

type Props = {
  estado: EstadoPasos | "cargando";
  pasos: number | null;
  objetivo: number;
  kcal: number;
  onPress: () => void;
  onConectar: () => void;
};

const miles = (n: number) => Math.round(n).toLocaleString("es-ES");

export default function PasosCard({ estado, pasos, objetivo, kcal, onPress, onConectar }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useTheme();
  const sinPermiso = estado === "sin-permiso" || estado === "actualizar";

  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      onPress={sinPermiso ? onConectar : onPress}
      accessibilityRole="button"
      accessibilityLabel={
        sinPermiso
          ? "Conectar Health Connect para contar tus pasos"
          : `${miles(pasos ?? 0)} de ${miles(objetivo)} pasos. Ver detalles`
      }
    >
      <Text style={styles.label}>👟 Pasos</Text>
      {sinPermiso ? (
        <>
          <Text style={styles.conectarText}>Cuenta tus pasos</Text>
          <Text style={styles.conectarBoton}>Conectar ›</Text>
        </>
      ) : (
        <>
          <ProgressRing
            size={78}
            stroke={8}
            progress={objetivo > 0 ? (pasos ?? 0) / objetivo : 0}
            color={colors.steps}
            track={colors.stepsTrack}
          >
            <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>
              {pasos == null ? "—" : miles(pasos)}
            </Text>
            <Text style={styles.objetivo} numberOfLines={1} adjustsFontSizeToFit>
              / {miles(objetivo)}
            </Text>
          </ProgressRing>
          <Text style={styles.kcal} numberOfLines={1}>
            {pasos ? `${kcal} kcal` : " "}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    card: {
      flex: 1,
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: colors.stepsSoft,
      paddingVertical: 12,
      paddingHorizontal: 10,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.steps,
      gap: 6,
    },
    pressed: { opacity: 0.7 },
    label: { alignSelf: "flex-start", fontSize: 13, fontWeight: "600", color: colors.stepsText },
    amount: { maxWidth: 60, fontSize: 16, fontWeight: "700", color: colors.text },
    objetivo: { maxWidth: 56, fontSize: 10, color: colors.muted },
    kcal: { fontSize: 12, fontWeight: "600", color: colors.stepsText },
    conectarText: { fontSize: 14, color: colors.text, textAlign: "center", lineHeight: 19 },
    conectarBoton: { fontSize: 14, fontWeight: "700", color: colors.stepsText },
  });
