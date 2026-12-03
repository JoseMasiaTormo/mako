import { SQLiteDatabase } from "expo-sqlite";
import { getSettings, setSettings } from "./db";

export type Novedad = {
  version: string;
  cambios: string[];
};

/**
 * Notas de cada versión, la más reciente primero. Al publicar una versión con novedades,
 * añade su entrada arriba: quien actualice verá el modal una vez al abrir la app.
 */
export const NOVEDADES: Novedad[] = [
  {
    version: "1.9.0",
    cambios: [
      "Llegan las rachas 🔥: cada día que apuntes al menos una comida suma un día a tu racha. Arriba verás cuántos días llevas y cómo va tu semana.",
      "Si un día se te olvida, tienes 48 horas para recuperar tu racha viendo un anuncio (una vez por semana).",
      "Consigue medallas a los 7, 30 y 100 días seguidos. Toca la llama para ver tu calendario y tus medallas.",
    ],
  },
  {
    version: "1.8.1",
    cambios: [
      "Debajo del desglose de una comida puede salir una pequeña tarjeta de anuncio. Así Mako sigue siendo gratis. No interrumpe nada y lo que comes no se usa para elegir el anuncio.",
    ],
  },
  {
    version: "1.8.0",
    cambios: [
      "Mako cuenta tus pasos: en la nueva pestaña Pasos, conecta Health Connect y verás tus pasos de hoy, las kcal que gastas andando, los km y tu semana. En Android 14 o más, el móvil los cuenta solo aunque Mako esté cerrada.",
      "Si quieres, las kcal de tus pasos se pueden sumar a tu objetivo del día. Viene desactivado, porque tu objetivo ya cuenta con tu actividad.",
      "Nueva barra abajo con Día, Pasos y Objetivos. Tus objetivos, tus datos y los recordatorios están ahora en Objetivos, donde también puedes apuntar tu peso de cada día.",
    ],
  },
  {
    version: "1.7.0",
    cambios: [
      "Mako ya puede calcular tus objetivos: en Objetivos, elige «Con mis datos» y dinos tu sexo, edad, altura, peso, cuánto te mueves y qué quieres conseguir. Te dice tus kcal, proteína, carbos y grasa, y de dónde sale cada número.",
      "Puedes cambiar tus datos cuando quieras. Si cambias tu peso, los objetivos se recalculan solos.",
      "¿Prefieres poner tus números? En «A mano» siguen tus objetivos de siempre, tal cual los tenías.",
    ],
  },
  {
    version: "1.6.1",
    cambios: [
      "Ahora la pantalla del día hace scroll entera: el agua, las calorías y tus comidas se mueven juntas. Así se ve bien también en pantallas pequeñas, como la exterior de los móviles plegables.",
      "El límite diario de análisis con IA pasa a ser de 5. Si te quedas sin ellos, puedes seguir viendo un anuncio para conseguir 5 más.",
      "Puedes guardar hasta 5 comidas favoritas. Si ya tienes 5, quita alguna para añadir otra nueva.",
    ],
  },
  {
    version: "1.6.0",
    cambios: [
      "Comidas favoritas: pulsa la estrella ☆ de cualquier comida del día para guardarla. La próxima vez, en Añadir comida › Favoritas, la apuntas con un toque, con los mismos valores y sin gastar análisis de IA.",
      "Nuevo recordatorio para apuntar tus comidas: actívalo en Objetivos y te avisará a las 10:00, a las 15:00 y a las 22:00. Si ya has apuntado algo desde el aviso anterior, no te molesta.",
      "Los avisos que salen cuando falta un dato (como las kcal en Objetivos o el nombre de una comida) ahora son más compactos y explican qué falta.",
    ],
  },
  {
    version: "1.5.0",
    cambios: [
      "Mako estrena logo: un nuevo icono con los colores de siempre.",
      "Ahora puedes dictar lo que has comido: en el modo Automático, pulsa el micrófono, dilo en voz alta y el texto aparecerá solo. Revísalo y pulsa Analizar. La primera vez te pedirá permiso para usar el micrófono.",
      "El límite diario de análisis con IA pasa a ser de 8. Si te quedas sin ellos, puedes ver un anuncio para conseguir 5 más. Cuando los gastes, podrás volver a ver otro.",
    ],
  },
  {
    version: "1.4.0",
    cambios: [
      "Ahora puedes contar por unidades: pulsa + o − para cambiar cuántos te has comido (2 huevos, 3 galletas…) y los gramos, las kcal y las macros se ajustan solos. Funciona al añadir una comida y al editarla, también en cada ingrediente.",
      "Al escribir cantidades como «2 huevos», el modo Automático ya entiende que son 2 unidades.",
      "Después de cada actualización verás estas notas con las novedades de la versión.",
      "Las notificaciones para beber agua ahora llevan el icono de Mako.",
    ],
  },
];

const CLAVE = "novedades_vistas";

/**
 * Las novedades que el usuario aún no ha visto, de la más reciente a la más antigua
 * (si se ha saltado versiones, las ve todas juntas). Lista vacía si no hay nada nuevo.
 */
export async function getNovedadesPendientes(db: SQLiteDatabase): Promise<Novedad[]> {
  const vista = await getSettings(db, CLAVE);
  const i = NOVEDADES.findIndex((n) => n.version === vista);
  // Si la versión vista no está en la lista (muy antigua), enseñamos solo la última.
  return i === -1 ? NOVEDADES.slice(0, 1) : NOVEDADES.slice(0, i);
}

/** Marca las últimas novedades como vistas (también al instalar, para no enseñarlas a quien acaba de llegar). */
export async function marcarNovedadesVistas(db: SQLiteDatabase) {
  const ultima = NOVEDADES[0];
  if (ultima) await setSettings(db, CLAVE, ultima.version);
}
