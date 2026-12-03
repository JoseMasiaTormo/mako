// src/racha.ts
// Lógica de las rachas, sin React ni SQLite: solo funciones que reciben datos y devuelven
// resultados. Así se puede probar con tests sin móvil (ver racha.test.ts).
import { addDays, fromKey, toKey } from "./utils/date";

/** Días seguidos que dan medalla. */
export const METAS_MEDALLAS = [7, 30, 100] as const;

/** Desde que se rompe la racha (las 00:00 del día que faltó), días que hay para recuperarla. */
const DIAS_PARA_RECUPERAR = 2;

/** Lo que hace falta saber de una comida guardada para la racha. */
export type ComidaRacha = {
  /** Día al que se apuntó la comida ("2026-12-03"). */
  date: string;
  /** Cuándo se guardó, en UTC como lo escribe SQLite ("2026-12-03 18:30:00"). */
  created_at: string;
};

export type DatosRacha = {
  /** Días con alguna comida apuntada ese mismo día. */
  registrados: Set<string>;
  /** Días recuperados viendo un anuncio. */
  recuperados: Set<string>;
  /** Días (locales) en que se ha usado una recuperación. */
  usosRecuperacion: string[];
  /** Primer día que faltó de una racha rota que el usuario decidió no recuperar. */
  descartada: string | null;
  /** Mejor racha guardada (no baja aunque se borren comidas antiguas). */
  mejorGuardada: number;
  /** Medallas ya conseguidas (7, 30, 100). */
  medallas: number[];
};

export type RachaRota = {
  /** Días que tenía la racha antes de romperse. */
  dias: number;
  /** Días que faltan (1 o 2) y que se rellenarían al recuperarla. */
  huecos: string[];
  /** Hasta cuándo se puede recuperar. */
  limite: Date;
  /** Milisegundos que quedan para recuperarla. */
  restanteMs: number;
};

export type EstadoDia = "registrado" | "recuperado" | "vacio";

export type EstadoRacha = {
  actual: number;
  mejor: number;
  /** Si la racha está rota y aún se puede recuperar. null si no. */
  rota: RachaRota | null;
  /** Si esta semana (lunes a domingo) aún se puede usar la recuperación con anuncio. */
  recuperacionDisponible: boolean;
  /** Si no está disponible, el día (lunes) en que vuelve a estarlo. */
  recuperacionVuelve: string | null;
  /** Medallas que se acaban de conseguir y aún no están guardadas. */
  medallasNuevas: number[];
};

/**
 * El día local (en el móvil) en que se guardó algo. SQLite guarda `datetime('now')` en UTC y
 * sin zona: "2026-12-03 23:30:00" son las 00:30 del día 4 en España (invierno).
 */
export function diaLocalDe(createdAt: string) {
  return toKey(new Date(createdAt.replace(" ", "T") + "Z"));
}

/**
 * Días que cuentan para la racha: los que tienen una comida apuntada ese mismo día.
 * Una comida que se apunta hoy en el día de ayer no lo rellena: para eso está el anuncio.
 */
export function diasRegistrados(comidas: ComidaRacha[]) {
  const dias = new Set<string>();
  for (const c of comidas) {
    if (diaLocalDe(c.created_at) === c.date) dias.add(c.date);
  }
  return dias;
}

/** Lunes de la semana de un día ("2026-12-03", jueves → "2026-11-30"). */
export function lunesDe(dia: string) {
  const d = fromKey(dia).getDay(); // 0 = domingo
  return addDays(dia, d === 0 ? -6 : 1 - d);
}

/** Días seguidos cumplidos que acaban en `ultimo` (incluido). */
function contarHaciaAtras(cumplido: (d: string) => boolean, ultimo: string) {
  let n = 0;
  let d = ultimo;
  while (cumplido(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/** La racha más larga de toda la historia. */
function rachaMasLarga(dias: Set<string>) {
  const ordenados = [...dias].sort();
  let mejor = 0;
  let actual = 0;
  let anterior: string | null = null;
  for (const d of ordenados) {
    actual = anterior !== null && addDays(anterior, 1) === d ? actual + 1 : 1;
    mejor = Math.max(mejor, actual);
    anterior = d;
  }
  return mejor;
}

/** Calcula todo el estado de la racha en el momento `ahora`. */
export function calcularRacha(datos: DatosRacha, ahora: Date): EstadoRacha {
  const cumplidos = new Set([...datos.registrados, ...datos.recuperados]);
  const cumplido = (d: string) => cumplidos.has(d);
  const hoy = toKey(ahora);
  const ayer = addDays(hoy, -1);

  // Hoy aún no ha acabado: si no hay nada, la racha sigue viva hasta las 00:00 y se cuenta
  // hasta ayer.
  const actual = contarHaciaAtras(cumplido, cumplido(hoy) ? hoy : ayer);

  // ¿Está rota pero aún se puede recuperar? Solo si ayer no se cumplió y antes sí había racha
  // (aunque hoy ya se haya apuntado algo: al recuperarla, la racha sigue hasta hoy).
  // El primer día que faltó se cerró a las 00:00 del día siguiente; desde ahí hay 48 h.
  let rota: RachaRota | null = null;
  if (!cumplido(ayer)) {
    for (let atras = 0; atras < DIAS_PARA_RECUPERAR; atras++) {
      const falta = addDays(ayer, -atras); // ayer, anteayer
      const ultimoCumplido = addDays(falta, -1);
      if (!cumplido(ultimoCumplido)) continue;
      const limite = fromKey(addDays(falta, 1 + DIAS_PARA_RECUPERAR));
      const restanteMs = limite.getTime() - ahora.getTime();
      if (restanteMs > 0 && datos.descartada !== falta) {
        const huecos: string[] = [];
        for (let d = falta; d <= ayer; d = addDays(d, 1)) huecos.push(d);
        rota = { dias: contarHaciaAtras(cumplido, ultimoCumplido), huecos, limite, restanteMs };
      }
      break;
    }
  }

  // Una recuperación por semana, de lunes a domingo.
  const lunes = lunesDe(hoy);
  const usadaEstaSemana = datos.usosRecuperacion.some((u) => lunesDe(u) === lunes);

  const mejor = Math.max(datos.mejorGuardada, rachaMasLarga(cumplidos), actual);
  const medallasNuevas = METAS_MEDALLAS.filter((m) => actual >= m && !datos.medallas.includes(m));

  return {
    actual,
    mejor,
    rota,
    recuperacionDisponible: !usadaEstaSemana,
    recuperacionVuelve: usadaEstaSemana ? addDays(lunes, 7) : null,
    medallasNuevas,
  };
}

export type DiaCalendario = {
  fecha: string;
  estado: EstadoDia;
  esHoy: boolean;
  futuro: boolean;
};

function estadoDe(datos: Pick<DatosRacha, "registrados" | "recuperados">, fecha: string): EstadoDia {
  if (datos.registrados.has(fecha)) return "registrado";
  if (datos.recuperados.has(fecha)) return "recuperado";
  return "vacio";
}

/** Los 7 días de la semana de `hoy`, de lunes a domingo. */
export function semanaDe(datos: Pick<DatosRacha, "registrados" | "recuperados">, hoy: string): DiaCalendario[] {
  const lunes = lunesDe(hoy);
  return Array.from({ length: 7 }, (_, i) => {
    const fecha = addDays(lunes, i);
    return { fecha, estado: estadoDe(datos, fecha), esHoy: fecha === hoy, futuro: fecha > hoy };
  });
}

/**
 * Las semanas de un mes para pintar el calendario, de lunes a domingo. Los huecos antes del
 * día 1 y después del último son null. `mes` va de 0 (enero) a 11, como en Date.
 */
export function calendarioDelMes(
  datos: Pick<DatosRacha, "registrados" | "recuperados">,
  anio: number,
  mes: number,
  hoy: string,
): (DiaCalendario | null)[][] {
  const primero = toKey(new Date(anio, mes, 1));
  const diasEnMes = new Date(anio, mes + 1, 0).getDate();
  const antes = (new Date(anio, mes, 1).getDay() + 6) % 7; // huecos hasta el lunes

  const celdas: (DiaCalendario | null)[] = Array(antes).fill(null);
  for (let i = 0; i < diasEnMes; i++) {
    const fecha = addDays(primero, i);
    celdas.push({ fecha, estado: estadoDe(datos, fecha), esHoy: fecha === hoy, futuro: fecha > hoy });
  }
  while (celdas.length % 7) celdas.push(null);

  const semanas: (DiaCalendario | null)[][] = [];
  for (let i = 0; i < celdas.length; i += 7) semanas.push(celdas.slice(i, i + 7));
  return semanas;
}

/** "23 h 15 min", "45 min"… para el tiempo que queda. */
export function formatoRestante(ms: number) {
  const min = Math.max(0, Math.floor(ms / 60000));
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}
