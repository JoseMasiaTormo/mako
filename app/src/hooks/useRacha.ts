// src/hooks/useRacha.ts
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { SQLiteDatabase } from "expo-sqlite";
import {
  getComidasParaRacha,
  getDiasRecuperados,
  getMedallas,
  getSettings,
  getUsosRecuperacion,
  guardarMedallas,
  guardarRecuperacion,
  setSettings,
} from "../db";
import { calcularRacha, DatosRacha, diasRegistrados, EstadoRacha } from "../racha";
import { todayKey } from "../utils/date";

const MEJOR_KEY = "racha_mejor";
const DESCARTADA_KEY = "racha_descartada";

export type Racha = {
  estado: EstadoRacha | null;
  /** Días registrados y recuperados, para pintar la semana y el calendario. */
  datos: DatosRacha | null;
  /** Si hay que enseñar el aviso de racha perdida. */
  avisoVisible: boolean;
  /** Medallas recién conseguidas que hay que celebrar. */
  celebrar: number[];
  /** Vuelve a leer todo (llámalo tras añadir o borrar una comida). */
  recargar: () => Promise<void>;
  /** Tras ver el anuncio entero: los días que faltaban pasan a "recuperados". */
  recuperar: () => Promise<void>;
  /** El usuario no quiere recuperarla: no se le vuelve a ofrecer. */
  empezarDeCero: () => Promise<void>;
  cerrarAviso: () => void;
  cerrarCelebracion: () => void;
};

/**
 * Estado de la racha leído de SQLite. Los cálculos están en racha.ts; aquí solo se leen los
 * datos, se guardan las medallas y la mejor racha, y se decide cuándo sale el aviso de racha
 * perdida (al abrir la app y al volver a ella).
 */
export function useRacha(db: SQLiteDatabase): Racha {
  const [estado, setEstado] = useState<EstadoRacha | null>(null);
  const [datos, setDatos] = useState<DatosRacha | null>(null);
  const [avisoVisible, setAvisoVisible] = useState(false);
  const [celebrar, setCelebrar] = useState<number[]>([]);
  // Para no pisar el resultado de una lectura más nueva con el de una vieja.
  const lectura = useRef(0);

  const cargar = useCallback(
    async (abrirAviso: boolean) => {
      const n = ++lectura.current;
      const [comidas, recuperados, usosRecuperacion, descartada, mejor, medallas] = await Promise.all([
        getComidasParaRacha(db),
        getDiasRecuperados(db),
        getUsosRecuperacion(db),
        getSettings(db, DESCARTADA_KEY),
        getSettings(db, MEJOR_KEY),
        getMedallas(db),
      ]);
      const d: DatosRacha = {
        registrados: diasRegistrados(comidas),
        recuperados,
        usosRecuperacion,
        descartada,
        mejorGuardada: Number(mejor) || 0,
        medallas,
      };
      if (n !== lectura.current) return;
      const e = calcularRacha(d, new Date());
      setDatos(d);
      setEstado(e);

      if (e.mejor > d.mejorGuardada) await setSettings(db, MEJOR_KEY, String(e.mejor));
      if (e.medallasNuevas.length) {
        await guardarMedallas(db, e.medallasNuevas, todayKey());
        setCelebrar((c) => [...new Set([...c, ...e.medallasNuevas])]);
      }
      if (!e.rota) setAvisoVisible(false);
      else if (abrirAviso) setAvisoVisible(true);
    },
    [db],
  );

  // Al abrir la app y cada vez que vuelve a primer plano (puede haber cambiado el día).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- solo cambia el estado tras leer SQLite
    cargar(true).catch(() => {});
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") cargar(true).catch(() => {});
    });
    return () => sub.remove();
  }, [cargar]);

  const recargar = useCallback(() => cargar(false).catch(() => {}), [cargar]);

  const recuperar = useCallback(async () => {
    if (!estado?.rota || !estado.recuperacionDisponible) return;
    await guardarRecuperacion(db, todayKey(), estado.rota.huecos);
    setAvisoVisible(false);
    await recargar();
  }, [db, estado, recargar]);

  const empezarDeCero = useCallback(async () => {
    if (!estado?.rota) return;
    await setSettings(db, DESCARTADA_KEY, estado.rota.huecos[0]);
    setAvisoVisible(false);
    await recargar();
  }, [db, estado, recargar]);

  return {
    estado,
    datos,
    avisoVisible,
    celebrar,
    recargar,
    recuperar,
    empezarDeCero,
    cerrarAviso: useCallback(() => setAvisoVisible(false), []),
    cerrarCelebracion: useCallback(() => setCelebrar([]), []),
  };
}
