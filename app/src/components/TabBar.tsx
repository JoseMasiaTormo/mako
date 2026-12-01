// Barra de pestañas de abajo: Día · Pasos · Objetivos.
// La pestaña elegida se marca con una pastilla de color que se desliza hasta ella (con un pequeño
// rebote) y su icono crece un poco. Solo usa Animated de React Native, sin librerías nativas.
import { useEffect, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors, useTheme, useThemedStyles } from "../theme";

export type Pestana = "dia" | "pasos" | "objetivos";

const PESTANAS: { key: Pestana; titulo: string; icono: string }[] = [
  { key: "dia", titulo: "Día", icono: "🍽️" },
  { key: "pasos", titulo: "Pasos", icono: "👟" },
  { key: "objetivos", titulo: "Objetivos", icono: "🎯" },
];

const PILL_W = 64;
const PILL_H = 32;
const ARRIBA = 8;

type Props = {
  actual: Pestana;
  onChange: (p: Pestana) => void;
};

export default function TabBar({ actual, onChange }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useTheme();
  const { bottom } = useSafeAreaInsets();
  const [ancho, setAncho] = useState(0);
  const indice = PESTANAS.findIndex((p) => p.key === actual);
  const [pos] = useState(() => new Animated.Value(indice));

  useEffect(() => {
    Animated.spring(pos, { toValue: indice, useNativeDriver: true, friction: 7, tension: 70 }).start();
  }, [indice, pos]);

  const tabW = ancho / PESTANAS.length;
  const translateX = pos.interpolate({
    inputRange: PESTANAS.map((_, i) => i),
    outputRange: PESTANAS.map((_, i) => i * tabW + (tabW - PILL_W) / 2),
  });
  // Dos pastillas superpuestas (verde y naranja) que se funden al pasar por Pasos.
  const opacidadPasos = pos.interpolate({ inputRange: [0, 1, 2], outputRange: [0, 1, 0], extrapolate: "clamp" });
  const opacidadVerde = pos.interpolate({ inputRange: [0, 1, 2], outputRange: [1, 0, 1], extrapolate: "clamp" });

  return (
    <View
      style={[styles.bar, { paddingBottom: bottom }]}
      onLayout={(e) => setAncho(e.nativeEvent.layout.width)}
      accessibilityRole="tablist"
    >
      {ancho > 0 && (
        <>
          <Animated.View
            pointerEvents="none"
            style={[styles.pill, { backgroundColor: colors.primarySoft, opacity: opacidadVerde, transform: [{ translateX }] }]}
          />
          <Animated.View
            pointerEvents="none"
            style={[styles.pill, { backgroundColor: colors.stepsTrack, opacity: opacidadPasos, transform: [{ translateX }] }]}
          />
        </>
      )}
      {PESTANAS.map((p) => (
        <Tab
          key={p.key}
          titulo={p.titulo}
          icono={p.icono}
          on={p.key === actual}
          color={p.key === "pasos" ? colors.stepsText : colors.primary}
          onPress={() => onChange(p.key)}
        />
      ))}
    </View>
  );
}

function Tab({
  titulo,
  icono,
  on,
  color,
  onPress,
}: {
  titulo: string;
  icono: string;
  on: boolean;
  color: string;
  onPress: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useTheme();
  const [activo] = useState(() => new Animated.Value(on ? 1 : 0));

  useEffect(() => {
    Animated.spring(activo, { toValue: on ? 1 : 0, useNativeDriver: true, friction: 5, tension: 90 }).start();
  }, [on, activo]);

  const scale = activo.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] });
  const translateY = activo.interpolate({ inputRange: [0, 1], outputRange: [0, -1] });
  const opacity = activo.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });

  return (
    <Pressable
      style={styles.tab}
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: on }}
      accessibilityLabel={titulo}
    >
      <Animated.View style={[styles.icono, { opacity, transform: [{ scale }, { translateY }] }]}>
        <Text style={styles.emoji}>{icono}</Text>
      </Animated.View>
      <Text style={[styles.titulo, { color: on ? color : colors.muted }, on && styles.tituloOn]}>{titulo}</Text>
    </Pressable>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    bar: {
      flexDirection: "row",
      backgroundColor: colors.card,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    pill: {
      position: "absolute",
      top: ARRIBA,
      left: 0,
      width: PILL_W,
      height: PILL_H,
      borderRadius: PILL_H / 2,
    },
    tab: { flex: 1, alignItems: "center", paddingTop: ARRIBA, paddingBottom: 6, gap: 2 },
    icono: { height: PILL_H, justifyContent: "center" },
    emoji: { fontSize: 20 },
    titulo: { fontSize: 12, fontWeight: "500" },
    tituloOn: { fontWeight: "700" },
  });
