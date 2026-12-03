import { StyleSheet, Text, View } from "react-native";
import { DiaCalendario } from "../racha";
import { Colors, useThemedStyles } from "../theme";

/**
 * El círculo de un día, para la semana y el calendario: relleno naranja si se apuntó algo,
 * borde naranja si se recuperó con un anuncio y gris si no.
 */
export default function RachaDia({ dia, texto, size }: { dia: DiaCalendario; texto?: string; size: number }) {
  const styles = useThemedStyles(makeStyles);

  return (
    <View
      style={[
        styles.circulo,
        { width: size, height: size, borderRadius: size / 2 },
        dia.estado === "registrado" && styles.registrado,
        dia.estado === "recuperado" && styles.recuperado,
        dia.futuro && styles.futuro,
        dia.esHoy && dia.estado === "vacio" && styles.hoy,
      ]}
    >
      {texto ? (
        <Text
          style={[
            styles.texto,
            dia.estado === "registrado" && styles.textoRegistrado,
            dia.estado === "recuperado" && styles.textoRecuperado,
          ]}
        >{texto}</Text>
      ) : null}
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    circulo: {
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.border,
      borderWidth: 2,
      borderColor: colors.border,
    },
    registrado: { backgroundColor: colors.streak, borderColor: colors.streak },
    recuperado: { backgroundColor: colors.streakSoft, borderColor: colors.streak },
    futuro: { opacity: 0.45 },
    // Hoy aún se puede apuntar algo: borde punteado en vez de gris sin más.
    hoy: { borderColor: colors.streak, borderStyle: "dashed", backgroundColor: colors.card },
    texto: { fontSize: 13, fontWeight: "600", color: colors.text },
    textoRegistrado: { color: "#fff" },
    textoRecuperado: { color: colors.streakText },
  });
