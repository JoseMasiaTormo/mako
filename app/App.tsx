import { useEffect, useState } from "react";
import { BackHandler, StyleSheet, View } from "react-native";
import { SQLiteProvider } from "expo-sqlite";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { migrate } from "./src/db";
import DayScreen from "./src/screens/DayScreen";
import PasosScreen from "./src/screens/PasosScreen";
import ObjetivosScreen from "./src/screens/ObjetivosScreen";
import TabBar, { Pestana } from "./src/components/TabBar";
import { ThemeProvider, useTheme } from "./src/theme";

function Pestanas() {
  const { colors } = useTheme();
  const [pestana, setPestana] = useState<Pestana>("dia");
  const [editorPedido, setEditorPedido] = useState(0);

  // El botón atrás de Android, fuera de Día, vuelve a Día en vez de cerrar la app.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (pestana === "dia") return false;
      setPestana("dia");
      return true;
    });
    return () => sub.remove();
  }, [pestana]);

  // Las tres pantallas se quedan montadas (solo se oculta la que no se ve) para no perder su
  // estado, como el día que estabas mirando.
  const pantalla = (p: Pestana) => [styles.pantalla, pestana !== p && styles.oculta];
  const editarObjetivos = () => {
    setPestana("objetivos");
    setEditorPedido((n) => n + 1);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <View style={pantalla("dia")}>
        <DayScreen
          activo={pestana === "dia"}
          onIrAPasos={() => setPestana("pasos")}
          onEditarObjetivos={editarObjetivos}
        />
      </View>
      <View style={pantalla("pasos")}>
        <PasosScreen activo={pestana === "pasos"} onEditarObjetivos={editarObjetivos} />
      </View>
      <View style={pantalla("objetivos")}>
        <ObjetivosScreen activo={pestana === "objetivos"} editorPedido={editorPedido} />
      </View>
      <TabBar actual={pestana} onChange={setPestana} />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SQLiteProvider databaseName="marcos.db" onInit={migrate}>
        <ThemeProvider>
          <Pestanas />
        </ThemeProvider>
      </SQLiteProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pantalla: { flex: 1 },
  oculta: { display: "none" },
});
