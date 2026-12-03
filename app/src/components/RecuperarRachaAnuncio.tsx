// src/components/RecuperarRachaAnuncio.tsx
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useRewardedAd } from "react-native-google-mobile-ads";
import {
  abrirOpcionesDePrivacidad,
  BLOQUE_BONIFICADO,
  hayOpcionesDePrivacidad,
  prepararAnuncios,
  prepararSiYaHayConsentimiento,
} from "../ads";
import { addDays, labelFor, todayKey } from "../utils/date";
import { Colors, useThemedStyles } from "../theme";

/** "mañana", "el lunes 7 de diciembre". */
export function textoVuelve(dia: string) {
  return dia === addDays(todayKey(), 1) ? "mañana" : `el ${labelFor(dia)}`;
}

type Props = {
  /** Si esta semana aún se puede usar. */
  disponible: boolean;
  /** Si no, el día en que vuelve a estarlo. */
  vuelve: string | null;
  /** Se llama una vez, cuando el usuario ha visto el anuncio entero. */
  onRecompensa: () => void;
};

/**
 * Botón para recuperar la racha viendo un anuncio bonificado. Usa el mismo bloque y el mismo
 * consentimiento que la recarga de análisis (ver RecargaAnuncio), pero la recompensa se da aquí,
 * en el móvil: la racha solo existe en SQLite. No se manda el ID del dispositivo, así que cuando
 * AdMob avisa al Worker, este no recarga análisis por este anuncio.
 */
export default function RecuperarRachaAnuncio({ disponible, vuelve, onRecompensa }: Props) {
  const styles = useThemedStyles(makeStyles);
  const [sdkListo, setSdkListo] = useState(false);
  const [pedido, setPedido] = useState(false);
  const [preparando, setPreparando] = useState(false);
  const [sinConsentimiento, setSinConsentimiento] = useState(false);
  const [privacidad, setPrivacidad] = useState(false);
  const recompensado = useRef(false);

  useEffect(() => {
    prepararSiYaHayConsentimiento().then((ok) => ok && setSdkListo(true));
    hayOpcionesDePrivacidad().then(setPrivacidad);
  }, []);

  const ad = useRewardedAd({
    adUnitId: disponible ? BLOQUE_BONIFICADO : null,
    autoLoad: sdkListo && disponible,
  });

  const { status, show, earnedReward } = ad;
  useEffect(() => {
    if (pedido && status === "loaded") show();
  }, [pedido, status, show]);

  useEffect(() => {
    if (status === "closed" && earnedReward && !recompensado.current) {
      recompensado.current = true;
      onRecompensa();
    }
  }, [status, earnedReward, onRecompensa]);

  if (!disponible) {
    return (
      <View style={styles.wrap}>
        <View style={[styles.button, styles.disabled]}>
          <Text style={styles.text}>Ver un anuncio y recuperarla</Text>
        </View>
        <Text style={styles.nota}>
          Ya la has recuperado esta semana. Vuelve a estar disponible {vuelve ? textoVuelve(vuelve) : "el lunes"}.
        </Text>
      </View>
    );
  }

  const verAnuncio = async () => {
    setPedido(true);
    setSinConsentimiento(false);
    if (!sdkListo) {
      setPreparando(true);
      const ok = await prepararAnuncios();
      setPreparando(false);
      setSdkListo(ok); // con autoLoad el anuncio empieza a cargarse solo
      setSinConsentimiento(!ok);
      if (!ok) setPedido(false);
      hayOpcionesDePrivacidad().then(setPrivacidad);
      return;
    }
    if (status === "closed" || status === "no-fill" || status === "error" || status === "idle") ad.retry();
  };

  const cargando = preparando || (pedido && (status === "loading" || status === "idle" || status === "loaded"));
  const ocupado = cargando || status === "showing" || (status === "closed" && earnedReward);

  let aviso: string | null = null;
  if (sinConsentimiento) aviso = "Para ver anuncios tienes que responder al aviso de privacidad.";
  else if (pedido && (status === "no-fill" || status === "error"))
    aviso = "Ahora mismo no hay anuncios disponibles. Prueba en un rato.";
  else if (status === "closed" && !earnedReward) aviso = "Tienes que ver el anuncio entero para recuperar tu racha.";

  return (
    <View style={styles.wrap}>
      <Pressable
        style={[styles.button, ocupado && styles.disabled]}
        onPress={verAnuncio}
        disabled={ocupado}
        accessibilityRole="button"
      >
        {ocupado ? (
          <View style={styles.row}>
            <ActivityIndicator color="#fff" />
            <Text style={styles.text}>Cargando anuncio…</Text>
          </View>
        ) : (
          <Text style={styles.text}>Ver un anuncio y recuperarla</Text>
        )}
      </Pressable>
      {aviso && <Text style={styles.aviso}>{aviso}</Text>}
      {privacidad && (
        <Pressable onPress={abrirOpcionesDePrivacidad} hitSlop={8}>
          <Text style={styles.privacidad}>Privacidad de los anuncios</Text>
        </Pressable>
      )}
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    wrap: { gap: 6 },
    button: {
      paddingVertical: 14,
      paddingHorizontal: 14,
      borderRadius: 12,
      alignItems: "center",
      backgroundColor: colors.streak,
    },
    row: { flexDirection: "row", alignItems: "center", gap: 8 },
    text: { color: "#fff", fontWeight: "700", fontSize: 16, textAlign: "center" },
    disabled: { opacity: 0.5 },
    nota: { fontSize: 13, color: colors.muted, textAlign: "center" },
    aviso: { fontSize: 13, color: colors.danger, textAlign: "center" },
    privacidad: { fontSize: 12, color: colors.muted, textDecorationLine: "underline", textAlign: "center" },
  });
