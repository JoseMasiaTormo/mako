import { useEffect, useState } from "react";
import { Animated, Modal, Pressable, StyleSheet, Text } from "react-native";
import { Colors, useThemedStyles } from "../theme";
import FloatingCard from "./FloatingCard";

const MENSAJES: Record<number, string> = {
  7: "Una semana entera apuntando lo que comes. ¡Así se hace!",
  30: "Un mes seguido. Esto ya es un hábito.",
  100: "Cien días seguidos. Eres imparable.",
};

/** Pequeña celebración la primera vez que se consigue una medalla. */
export default function MedallaModal({ medallas, onClose }: { medallas: number[]; onClose: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const [escala] = useState(() => new Animated.Value(0.3));
  const visible = medallas.length > 0;
  // Si llegan varias a la vez (p. ej. al estrenar la versión con una racha larga), la mayor.
  const meta = Math.max(0, ...medallas);

  useEffect(() => {
    if (!visible) return;
    escala.setValue(0.3);
    Animated.spring(escala, { toValue: 1, friction: 4, tension: 80, useNativeDriver: true }).start();
  }, [visible, escala]);

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <FloatingCard>
        <Animated.Text style={[styles.icono, { transform: [{ scale: escala }] }]}>🏅</Animated.Text>
        <Text style={styles.title}>¡Medalla de {meta} días!</Text>
        <Text style={styles.text}>{MENSAJES[meta] ?? "¡Sigue así!"}</Text>
        <Pressable style={styles.button} onPress={onClose}>
          <Text style={styles.buttonText}>¡Genial!</Text>
        </Pressable>
      </FloatingCard>
    </Modal>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    icono: { fontSize: 72, textAlign: "center", marginTop: 4 },
    title: { fontSize: 22, fontWeight: "800", color: colors.streakText, textAlign: "center", marginTop: 8 },
    text: { fontSize: 15, color: colors.text, textAlign: "center", lineHeight: 21, marginTop: 8 },
    button: {
      marginTop: 20,
      paddingVertical: 14,
      borderRadius: 12,
      alignItems: "center",
      backgroundColor: colors.streak,
    },
    buttonText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  });
