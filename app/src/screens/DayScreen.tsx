import { useCallback, useEffect, useState } from "react";
import { Alert, FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSQLiteContext } from "expo-sqlite";
import {
  actualizarFavoritoDesde,
  addFavorito,
  addMeal,
  addWater,
  claveFavorito,
  deleteFavorito,
  DEFAULT_GLASS_ML,
  deleteMeal,
  getClavesFavoritos,
  getGlassMl,
  getGoals,
  getIngredientes,
  Ingrediente,
  getMealsByDate,
  getPerfil,
  getWaterByDate,
  MAX_FAVORITAS,
  getSettings,
  Goals,
  Meal,
  NewMeal,
  removeLastWater,
  setGlassMl,
  setSettings,
  sumTotals,
  updateIngredientes,
  updateMealGrams,
} from "../db";
import { addDays, labelFor, todayKey } from "../utils/date";
import { initReminders, syncReminders } from "../reminders";
import TotalsCard from "../components/TotalsCard";
import MealItem from "../components/MealItem";
import AddMealModal from "../components/AddMealModal";
import type { Perfil } from "../utils/objetivos";
import EditGramsModal from "../components/EditGramsModal";
import Logo from "../components/Logo";
import WaterCard from "../components/WaterCard";
import PasosCard from "../components/PasosCard";
import { usePasos } from "../hooks/usePasos";
import {
  ALTURA_DEFECTO,
  getObjetivoPasos,
  getSumarKcalPasos,
  kcalDePasos,
  OBJETIVO_PASOS_DEFECTO,
  PESO_DEFECTO,
} from "../pasos";
import NovedadesModal from "../components/NovedadesModal";
import { getNovedadesPendientes, marcarNovedadesVistas, Novedad } from "../novedades";
import { useRacha } from "../hooks/useRacha";
import RachaChip from "../components/RachaChip";
import RachaSemanaCard from "../components/RachaSemanaCard";
import RachaDetalleModal from "../components/RachaDetalleModal";
import RachaPerdidaModal from "../components/RachaPerdidaModal";
import MedallaModal from "../components/MedallaModal";
import { Colors, useTheme, useThemedStyles } from "../theme";

type Props = {
  /** Si es la pestaña visible: al volver a ella se recargan objetivos y pasos. */
  activo: boolean;
  onIrAPasos: () => void;
  /** Lleva a la pestaña Objetivos con el editor abierto. */
  onEditarObjetivos: () => void;
};

export default function DayScreen({ activo, onIrAPasos, onEditarObjetivos }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { mode, toggleTheme } = useTheme();
  const db = useSQLiteContext();
  // Pantallas muy bajitas, como la exterior de un móvil plegable.
  const compacta = useWindowDimensions().height < 500;
  const [date, setDate] = useState(todayKey());
  const [meals, setMeals] = useState<Meal[]>([]);
  const [water, setWater] = useState(0);
  const [glassMl, setGlassMlState] = useState(DEFAULT_GLASS_ML);
  const [goals, setGoals] = useState<Goals | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [objetivoPasos, setObjetivoPasos] = useState(OBJETIVO_PASOS_DEFECTO);
  const [sumarPasos, setSumarPasos] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<{ meal: Meal; ingredientes: Ingrediente[] } | null>(null);
  const [novedades, setNovedades] = useState<Novedad[]>([]);
  const [favoritas, setFavoritas] = useState<Set<string>>(new Set());
  const racha = useRacha(db);
  const [detalleRacha, setDetalleRacha] = useState(false);

  const loadFavoritas = useCallback(() => {
    getClavesFavoritos(db)
      .then(setFavoritas)
      .catch(() => {});
  }, [db]);

  const load = useCallback(async () => {
    const [rows, ml] = await Promise.all([getMealsByDate(db, date), getWaterByDate(db, date)]);
    setMeals(rows);
    setWater(ml);
  }, [db, date]);

  useEffect(() => {
    load();
  }, [load]);

  const pasos = usePasos(date, activo);

  useEffect(() => {
    getGlassMl(db).then(setGlassMlState);
    loadFavoritas();
  }, [db, loadFavoritas]);

  // Objetivos, perfil y preferencias de pasos se cambian en otras pestañas: se releen al volver.
  useEffect(() => {
    if (!activo) return;
    getGoals(db).then(setGoals);
    getPerfil(db)
      .then(setPerfil)
      .catch(() => {});
    getObjetivoPasos(db).then(setObjetivoPasos);
    getSumarKcalPasos(db).then(setSumarPasos);
  }, [db, activo]);

  useEffect(() => {
    (async () => {
      // Pide permiso de notificaciones (solo la primera vez) y reprograma los recordatorios.
      const reminders = () => initReminders(db).catch(() => {});

      const seen = await getSettings(db, "aviso_visto");
      if (!seen) {
        // Primera vez que se abre la app: no hay nada "nuevo" que contar.
        marcarNovedadesVistas(db).catch(() => {});
        // Primero el aviso y luego el permiso, para no encadenar dos diálogos a la vez.
        Alert.alert(
          "Antes de empezar",
          "Las calorías y macros que calcula la IA son estimaciones aproximadas. Úsalas como orientación, no como un valor exacto.",
          [
            {
              text: "Entendido",
              onPress: async () => {
                await setSettings(db, "aviso_visto", "1");
                reminders();
              },
            },
          ],
          { cancelable: false },
        );
      } else {
        reminders();
        // Tras una actualización, las notas de la versión (una sola vez).
        getNovedadesPendientes(db)
          .then(setNovedades)
          .catch(() => {});
      }
    })();
  }, [db]);

  const handleAdd = async (meal: Omit<NewMeal, "date">) => {
    await addMeal(db, { ...meal, date });
    setModalVisible(false);
    load();
    loadFavoritas();
    racha.recargar();
    if (date === todayKey()) syncReminders(db).catch(() => {});
  };

  const handleAddWater = async () => {
    setWater((w) => w + glassMl); // respuesta inmediata
    await addWater(db, date, glassMl);
    load();
    if (date === todayKey()) syncReminders(db).catch(() => {});
  };

  const handleRemoveWater = async () => {
    await removeLastWater(db, date);
    load();
    if (date === todayKey()) syncReminders(db).catch(() => {});
  };

  const handleChangeGlass = (ml: number) => {
    setGlassMlState(ml);
    setGlassMl(db, ml);
  };

  const openEdit = async (meal: Meal) => {
    const ingredientes = await getIngredientes(db, meal.id).catch(() => []);
    setEditing({ meal, ingredientes });
  };

  const handleEditGrams = async (meal: Meal, grams: number) => {
    await updateMealGrams(db, meal, grams);
    setEditing(null);
    load();
    actualizarFavoritoDesde(db, meal.id).catch(() => {});
  };

  const handleEditIngredientes = async (meal: Meal, ingredientes: Ingrediente[]) => {
    await updateIngredientes(db, meal.id, ingredientes);
    setEditing(null);
    load();
    actualizarFavoritoDesde(db, meal.id).catch(() => {});
  };

  const handleToggleFavorita = async (meal: Meal) => {
    const clave = claveFavorito(meal.name);
    const era = favoritas.has(clave);
    if (!era && favoritas.size >= MAX_FAVORITAS) {
      Alert.alert(
        "Máximo de favoritas",
        `Puedes guardar hasta ${MAX_FAVORITAS} comidas favoritas. Quita alguna para añadir esta.`,
      );
      return;
    }
    // Respuesta inmediata; luego se recarga lo que haya quedado en la base de datos.
    setFavoritas((f) => {
      const n = new Set(f);
      if (era) n.delete(clave);
      else n.add(clave);
      return n;
    });
    try {
      if (era) await deleteFavorito(db, clave);
      else await addFavorito(db, meal);
    } catch {
      Alert.alert("Ups", "No se pudo guardar en favoritas.");
    }
    loadFavoritas();
  };

  const handleDelete = (meal: Meal) => {
    Alert.alert("Borrar comida", `¿Borrar "${meal.name}"?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Borrar",
        style: "destructive",
        onPress: async () => {
          await deleteMeal(db, meal.id);
          load();
          racha.recargar(); // si era la única comida del día, ese día deja de contar
          if (date === todayKey()) syncReminders(db).catch(() => {});
        },
      },
    ]);
  };

  const totals = sumTotals(meals);
  const isToday = date === todayKey();
  const kcalPasos = kcalDePasos(pasos.pasos ?? 0, perfil?.altura || ALTURA_DEFECTO, perfil?.peso || PESO_DEFECTO);
  // Si el usuario lo ha activado en la pestaña Pasos, lo que se gasta andando amplía el objetivo de kcal.
  const goalsDia = goals && sumarPasos && kcalPasos > 0 ? { ...goals, kcal: goals.kcal + kcalPasos } : goals;
  const conPasos = pasos.estado !== "no-disponible";
  // Un modal cada vez: primero las novedades, luego el aviso de racha perdida y luego las medallas.
  const avisoRacha = racha.avisoVisible && novedades.length === 0 && !detalleRacha;
  const celebracion = novedades.length === 0 && !avisoRacha && !detalleRacha ? racha.celebrar : [];

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <View style={[styles.topBar, compacta && styles.topBarCompacta]}>
        <Logo height={24} />
        <View style={styles.actions}>
          {racha.estado && <RachaChip dias={racha.estado.actual} onPress={() => setDetalleRacha(true)} />}
          <Pressable
            onPress={toggleTheme}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={mode === "dark" ? "Activar modo claro" : "Activar modo oscuro"}
          >
            <Text style={styles.gear}>{mode === "dark" ? "☀︎" : "☾"}</Text>
          </Pressable>
        </View>
      </View>

      <FlatList
        data={meals}
        extraData={favoritas}
        keyExtractor={(m) => String(m.id)}
        renderItem={({ item }) => (
          <MealItem
            meal={item}
            onPress={item.grams ? () => openEdit(item) : undefined}
            onLongPress={() => handleDelete(item)}
            favorita={favoritas.has(claveFavorito(item.name))}
            onToggleFavorita={() => handleToggleFavorita(item)}
          />
        )}
        // Todo lo de arriba va dentro de la lista para que haga scroll con ella: en pantallas
        // bajitas (p. ej. la exterior de un móvil plegable) las tarjetas fijas no dejaban
        // sitio a la lista y no se podía scrollear.
        ListHeaderComponent={
          <>
            <View style={styles.header}>
              <Pressable onPress={() => setDate((d) => addDays(d, -1))} hitSlop={12}>
                <Text style={styles.arrow}>‹</Text>
              </Pressable>
              <Pressable onPress={() => setDate(todayKey())} disabled={isToday}>
                <Text style={styles.dateLabel}>{labelFor(date)}</Text>
              </Pressable>
              <Pressable onPress={() => setDate((d) => addDays(d, 1))} hitSlop={12}>
                <Text style={styles.arrow}>›</Text>
              </Pressable>
            </View>

            {racha.estado && racha.datos && (
              <RachaSemanaCard estado={racha.estado} datos={racha.datos} onPress={() => setDetalleRacha(true)} />
            )}

            <View style={conPasos ? styles.fila : undefined}>
              <WaterCard
                ml={water}
                goal={goals?.water ?? 0}
                glassMl={glassMl}
                onAdd={handleAddWater}
                onRemoveLast={handleRemoveWater}
                onChangeGlass={handleChangeGlass}
                compacto={conPasos}
              />
              {conPasos ? (
                <PasosCard
                  estado={pasos.estado}
                  pasos={pasos.pasos}
                  objetivo={objetivoPasos}
                  kcal={kcalPasos}
                  onPress={onIrAPasos}
                  onConectar={pasos.conectar}
                />
              ) : null}
            </View>

            <TotalsCard totals={totals} goals={goalsDia} onSetGoals={onEditarObjetivos} />
          </>
        }
        ListHeaderComponentStyle={styles.listHeader}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>Sin comidas este día</Text>}
      />

      <Pressable style={styles.fab} onPress={() => setModalVisible(true)}>
        <Text style={styles.fabText}>+</Text>
      </Pressable>

      <AddMealModal
        visible={modalVisible}
        onClose={() => {
          setModalVisible(false);
          loadFavoritas(); // por si se ha borrado alguna desde la pestaña Favoritas
        }}
        onSave={handleAdd}
      />

      <EditGramsModal
        key={editing?.meal.id ?? "cerrado"}
        meal={editing?.meal ?? null}
        ingredientes={editing?.ingredientes ?? []}
        onClose={() => setEditing(null)}
        onSave={handleEditGrams}
        onSaveIngredientes={handleEditIngredientes}
      />

      <NovedadesModal
        novedades={novedades}
        onClose={() => {
          setNovedades([]);
          marcarNovedadesVistas(db).catch(() => {});
        }}
      />

      {racha.estado && racha.datos && (
        <RachaDetalleModal
          visible={detalleRacha}
          estado={racha.estado}
          datos={racha.datos}
          onRecuperar={racha.recuperar}
          onClose={() => setDetalleRacha(false)}
        />
      )}

      <RachaPerdidaModal
        visible={avisoRacha}
        rota={racha.estado?.rota ?? null}
        recuperacionDisponible={racha.estado?.recuperacionDisponible ?? false}
        recuperacionVuelve={racha.estado?.recuperacionVuelve ?? null}
        onRecuperar={racha.recuperar}
        onEmpezarDeCero={racha.empezarDeCero}
        onClose={racha.cerrarAviso}
      />

      <MedallaModal medallas={celebracion} onClose={racha.cerrarCelebracion} />

    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.bg },
    topBar: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 24,
      paddingTop: 8,
    },
    // Subimos la barra y le damos aire por debajo para que no quede pegada.
    topBarCompacta: { paddingTop: 0, paddingBottom: 8 },
    actions: { flexDirection: "row", alignItems: "center", gap: 20 },
    gear: { fontSize: 24, color: colors.text },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 24,
      paddingVertical: 12,
    },
    arrow: { fontSize: 32, color: colors.text, paddingHorizontal: 8 },
    dateLabel: { fontSize: 18, fontWeight: "600", color: colors.text, textTransform: "capitalize" },
    // Agua y pasos, uno al lado del otro.
    fila: { flexDirection: "row", gap: 10, marginHorizontal: 16, marginBottom: 12 },
    list: { paddingHorizontal: 16, paddingBottom: 100 },
    // Las tarjetas ya llevan su propio margen lateral: anulamos el padding de la lista.
    listHeader: { marginHorizontal: -16 },
    empty: { textAlign: "center", color: colors.muted, marginTop: 40, fontSize: 15 },
    fab: {
      position: "absolute",
      right: 24,
      bottom: 32,
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      elevation: 4,
      shadowColor: "#000",
      shadowOpacity: 0.2,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 3 },
    },
    fabText: { color: "#fff", fontSize: 32, lineHeight: 34 },
  });
