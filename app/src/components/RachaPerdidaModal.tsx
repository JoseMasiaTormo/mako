import { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text } from "react-native";
import { formatoRestante, RachaRota } from "../racha";
import { Colors, useThemedStyles } from "../theme";
import FloatingCard from "./FloatingCard";
import RecuperarRachaAnuncio from "./RecuperarRachaAnuncio";
import { textoDias } from "./RachaChip";

type Props = {
  visible: boolean;
  rota: RachaRota | null;
  recuperacionDisponible: boolean;
  recuperacionVuelve: string | null;
  onRecuperar: () => void;
  onEmpezarDeCero: () => void;
  onClose: () => void;
};

/** Milisegundos que quedan hasta `limite`, recalculados cada 30 s mientras haya límite. */
export function useRestante(limite: Date | null) {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    if (!limite) return;
    const tic = () => setAhora(Date.now());
    const primero = setTimeout(tic, 0); // al momento, que el modal puede llevar horas montado
    const t = setInterval(tic, 30_000);
    return () => {
      clearTimeout(primero);
      clearInterval(t);
    };
  }, [limite]);
  return limite ? limite.getTime() - ahora : 0;
}

/** Aviso al abrir la app cuando la racha se ha roto y aún se puede recuperar. */
export default function RachaPerdidaModal(props: Props) {
  const { visible, rota, recuperacionDisponible, recuperacionVuelve, onRecuperar, onEmpezarDeCero, onClose } = props;
  const styles = useThemedStyles(makeStyles);
  const restante = useRestante(rota?.limite ?? null);

  return (
    <Modal visible={visible && !!rota} animationType="fade" transparent onRequestClose={onClose}>
      <FloatingCard>
        <Text style={styles.llama}>🔥</Text>
        <Text style={styles.title}>Has perdido tu racha de {textoDias(rota?.dias ?? 0)}</Text>
        <Text style={styles.text}>
          {restante > 0
            ? `Te quedan ${formatoRestante(restante)} para recuperarla.`
            : "Se ha acabado el tiempo para recuperarla."}
        </Text>

        {restante > 0 && (
          <RecuperarRachaAnuncio
            disponible={recuperacionDisponible}
            vuelve={recuperacionVuelve}
            onRecompensa={onRecuperar}
          />
        )}

        <Pressable onPress={onEmpezarDeCero} hitSlop={8} style={styles.link} accessibilityRole="button">
          <Text style={styles.linkText}>Empezar de cero</Text>
        </Pressable>
      </FloatingCard>
    </Modal>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    llama: { fontSize: 44, textAlign: "center", opacity: 0.5, marginBottom: 4 },
    title: { fontSize: 20, fontWeight: "700", color: colors.text, textAlign: "center" },
    text: { fontSize: 15, color: colors.muted, textAlign: "center", marginTop: 8, marginBottom: 18 },
    link: { alignSelf: "center", marginTop: 16, padding: 4 },
    linkText: { fontSize: 15, color: colors.muted, fontWeight: "600", textDecorationLine: "underline" },
  });
