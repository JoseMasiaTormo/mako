import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, AppState } from "react-native";
import { EstadoPasos, getEstadoPasos, leerPasosDia, pedirPermisoPasos } from "../pasos";

/**
 * Estado de Health Connect y pasos del día `dia`. Vuelve a leer al cambiar de día, al volver
 * a la app y cuando la pantalla pasa a estar visible (`activo`).
 */
export function usePasos(dia: string, activo = true) {
  const [estado, setEstado] = useState<EstadoPasos | "cargando">("cargando");
  const [pasos, setPasos] = useState<number | null>(null);
  // Para no pisar el resultado de una lectura más nueva con el de una vieja.
  const lectura = useRef(0);

  const leer = useCallback(
    async (e: EstadoPasos) => {
      const n = ++lectura.current;
      setEstado(e);
      if (e !== "ok") return;
      try {
        const p = await leerPasosDia(dia);
        if (n === lectura.current) setPasos(p);
      } catch {
        // Si se ha quitado el permiso desde Health Connect, leer falla.
        if (n === lectura.current) setEstado(await getEstadoPasos());
      }
    },
    [dia],
  );

  const refrescar = useCallback(async () => leer(await getEstadoPasos()), [leer]);

  const conectar = useCallback(async () => {
    try {
      const e = await pedirPermisoPasos();
      await leer(e);
      return e;
    } catch {
      Alert.alert("No se pudo conectar", "Abre Health Connect y vuelve a intentarlo.");
      return "no-disponible" as const;
    }
  }, [leer]);

  useEffect(() => {
    if (!activo) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- solo cambia el estado tras leer Health Connect
    refrescar();
    const sub = AppState.addEventListener("change", (s) => s === "active" && refrescar());
    return () => sub.remove();
  }, [activo, refrescar]);

  return { estado, pasos: estado === "ok" ? pasos : null, refrescar, conectar };
}
