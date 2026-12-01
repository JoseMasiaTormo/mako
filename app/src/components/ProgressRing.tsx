// Anillo de progreso hecho solo con Views (sin react-native-svg, que es nativo y obligaría a
// hacer otro build). Cada mitad del anillo es un círculo con dos bordes de color (un arco de
// 180°) girado y recortado por la mitad que le toca.
import { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

type Props = {
  size: number;
  stroke: number;
  /** 0–1 (lo que pase de 1 se ve como anillo completo). */
  progress: number;
  color: string;
  track: string;
  children?: ReactNode;
};

export default function ProgressRing({ size, stroke, progress, color, track, children }: Props) {
  const angulo = Math.max(0, Math.min(progress, 1)) * 360;
  const half = size / 2;
  const circulo = { width: size, height: size, borderRadius: half, borderWidth: stroke };
  // Arco con el borde de arriba y el de la derecha (de -45° a 135°) girado para que acabe en `fin`.
  const arco = (fin: number, left: number) => (
    <View
      style={[
        styles.abs,
        circulo,
        {
          left,
          borderTopColor: color,
          borderRightColor: color,
          borderBottomColor: "transparent",
          borderLeftColor: "transparent",
          transform: [{ rotate: `${fin - 135}deg` }],
        },
      ]}
    />
  );

  return (
    <View style={{ width: size, height: size }}>
      <View style={[styles.abs, circulo, { borderColor: track }]} />
      {angulo > 0 && (
        // Mitad derecha: de 0° a min(ángulo, 180°).
        <View style={[styles.abs, { left: half, width: half, height: size, overflow: "hidden" }]}>
          {arco(Math.min(angulo, 180), -half)}
        </View>
      )}
      {angulo > 180 && (
        // Mitad izquierda: de 180° al ángulo.
        <View style={[styles.abs, { left: 0, width: half, height: size, overflow: "hidden" }]}>
          {arco(angulo, 0)}
        </View>
      )}
      <View style={[styles.abs, styles.centro, { width: size, height: size }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  abs: { position: "absolute", top: 0, left: 0 },
  centro: { alignItems: "center", justifyContent: "center" },
});
