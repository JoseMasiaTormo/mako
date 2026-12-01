// Pasos leídos de Health Connect (solo Android).
//
// En Android 14+ el propio móvil cuenta los pasos y los guarda en Health Connect en cuanto alguna
// app tiene el permiso READ_STEPS, así que Mako no necesita ejecutarse en segundo plano: al abrir
// la app pedimos el total del día. Se usa el agregado (COUNT_TOTAL) y no los registros sueltos
// porque Health Connect ya quita duplicados entre fuentes (móvil + reloj + Samsung Health...).
import { Platform } from "react-native";
import { SQLiteDatabase } from "expo-sqlite";
import {
  aggregateRecord,
  getGrantedPermissions,
  getSdkStatus,
  initialize,
  openHealthConnectSettings,
  requestPermission,
  SdkAvailabilityStatus,
} from "react-native-health-connect";
import { getSettings, setSettings } from "./db";
import { addDays, fromKey, toKey } from "./utils/date";

export type EstadoPasos =
  /** No es Android o Health Connect no está en el móvil. */
  | "no-disponible"
  /** Health Connect está instalado pero hay que actualizarlo desde Play. */
  | "actualizar"
  /** Disponible, pero el usuario no ha dado (o ha quitado) el permiso. */
  | "sin-permiso"
  | "ok";

/** Android 14 (API 34) es el primero en el que el móvil cuenta pasos por sí solo. */
export const MOVIL_CUENTA_PASOS = Platform.OS === "android" && Number(Platform.Version) >= 34;

const PERMISO_PASOS = { accessType: "read", recordType: "Steps" } as const;

let inicializado = false;

async function prepararCliente(): Promise<Exclude<EstadoPasos, "sin-permiso" | "ok"> | null> {
  if (Platform.OS !== "android") return "no-disponible";
  const status = await getSdkStatus();
  if (status === SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) return "actualizar";
  if (status !== SdkAvailabilityStatus.SDK_AVAILABLE) return "no-disponible";
  if (!inicializado) inicializado = await initialize();
  return inicializado ? null : "no-disponible";
}

const tienePermiso = (permisos: { accessType: string; recordType?: string }[]) =>
  permisos.some((p) => p.accessType === "read" && p.recordType === "Steps");

/** Mira el estado sin abrir ningún diálogo. */
export async function getEstadoPasos(): Promise<EstadoPasos> {
  try {
    const problema = await prepararCliente();
    if (problema) return problema;
    return tienePermiso(await getGrantedPermissions()) ? "ok" : "sin-permiso";
  } catch {
    return "no-disponible";
  }
}

/** Abre el diálogo de permisos de Health Connect. */
export async function pedirPermisoPasos(): Promise<EstadoPasos> {
  const problema = await prepararCliente();
  if (problema) return problema;
  return tienePermiso(await requestPermission([PERMISO_PASOS])) ? "ok" : "sin-permiso";
}

/** Total de pasos entre dos momentos. */
async function leerPasos(desde: Date, hasta: Date): Promise<number> {
  if (hasta <= desde) return 0;
  const res = await aggregateRecord({
    recordType: "Steps",
    timeRangeFilter: { operator: "between", startTime: desde.toISOString(), endTime: hasta.toISOString() },
  });
  return Math.round(res.COUNT_TOTAL ?? 0);
}

/** Pasos de un día (clave "AAAA-MM-DD"); si es hoy, hasta ahora mismo. Los días futuros dan 0. */
export function leerPasosDia(dia: string): Promise<number> {
  const desde = fromKey(dia);
  const fin = fromKey(addDays(dia, 1));
  const ahora = new Date();
  return leerPasos(desde, fin < ahora ? fin : ahora);
}

/** Los 7 días (lunes a domingo) de la semana en la que cae `dia`. Los días futuros vienen con null. */
export async function leerSemana(dia: string): Promise<{ dia: string; pasos: number | null }[]> {
  const d = fromKey(dia);
  const lunes = addDays(dia, -((d.getDay() + 6) % 7));
  const hoy = toKey(new Date());
  const dias = Array.from({ length: 7 }, (_, i) => addDays(lunes, i));
  return Promise.all(dias.map(async (k) => ({ dia: k, pasos: k > hoy ? null : await leerPasosDia(k) })));
}

export { openHealthConnectSettings as abrirAjustesHealthConnect };

// --- Cálculos a partir de los pasos ---

/** Datos por defecto si el usuario no ha rellenado su perfil. */
export const ALTURA_DEFECTO = 170;
export const PESO_DEFECTO = 70;

/** Zancada aproximada al andar, en metros: ~41,5 % de la altura. */
export function zancada(alturaCm: number) {
  return (alturaCm * 0.415) / 100;
}

export function kmDePasos(pasos: number, alturaCm: number) {
  return (pasos * zancada(alturaCm)) / 1000;
}

/**
 * Kcal gastadas andando, por encima de lo que se gasta en reposo: unas 0,5 kcal por kg y km.
 * Es una estimación: depende del ritmo, la pendiente, etc.
 */
export function kcalDePasos(pasos: number, alturaCm: number, pesoKg: number) {
  return Math.round(kmDePasos(pasos, alturaCm) * pesoKg * 0.5);
}

/** Minutos andando, a un ritmo normal de unos 110 pasos por minuto. */
export function minutosDePasos(pasos: number) {
  return Math.round(pasos / 110);
}

// --- Preferencias ---

export const OBJETIVO_PASOS_DEFECTO = 10000;
const OBJETIVO_KEY = "pasos_objetivo";
const SUMAR_KEY = "pasos_sumar_kcal";

export async function getObjetivoPasos(db: SQLiteDatabase) {
  const v = Number(await getSettings(db, OBJETIVO_KEY));
  return v > 0 ? v : OBJETIVO_PASOS_DEFECTO;
}

export function setObjetivoPasos(db: SQLiteDatabase, pasos: number) {
  return setSettings(db, OBJETIVO_KEY, String(Math.round(pasos)));
}

/** Si las kcal de los pasos se suman al objetivo de kcal del día (por defecto no). */
export async function getSumarKcalPasos(db: SQLiteDatabase) {
  return (await getSettings(db, SUMAR_KEY)) === "1";
}

export function setSumarKcalPasos(db: SQLiteDatabase, on: boolean) {
  return setSettings(db, SUMAR_KEY, on ? "1" : "0");
}
