// Tests de la lógica de rachas. Se ejecutan con `npm test` (vitest), en hora de Madrid
// (ver vitest.config.mts) para que los cambios de día sean siempre los mismos.
import { describe, expect, it } from "vitest";
import { addDays } from "./utils/date";
import {
  calcularRacha,
  calendarioDelMes,
  ComidaRacha,
  DatosRacha,
  diasRegistrados,
  lunesDe,
  semanaDe,
} from "./racha";

/** Hora local del móvil: "2026-12-03 10:00". */
const a = (fechaHora: string) => new Date(fechaHora.replace(" ", "T"));

/** Días seguidos que acaban en `ultimo`. */
const seguidos = (ultimo: string, n: number) => Array.from({ length: n }, (_, i) => addDays(ultimo, -i));

const datos = (registrados: string[], extra: Partial<DatosRacha> = {}): DatosRacha => ({
  registrados: new Set(registrados),
  recuperados: new Set(),
  usosRecuperacion: [],
  descartada: null,
  mejorGuardada: 0,
  medallas: [],
  ...extra,
});

describe("racha normal", () => {
  it("cuenta los días seguidos hasta hoy", () => {
    const r = calcularRacha(datos(seguidos("2026-12-03", 5)), a("2026-12-03 20:00"));
    expect(r.actual).toBe(5);
    expect(r.rota).toBeNull();
  });

  it("si hoy aún no has comido, la racha sigue viva hasta ayer", () => {
    const r = calcularRacha(datos(seguidos("2026-12-02", 4)), a("2026-12-03 09:00"));
    expect(r.actual).toBe(4);
    expect(r.rota).toBeNull();
  });

  it("sin comidas no hay racha", () => {
    const r = calcularRacha(datos([]), a("2026-12-03 09:00"));
    expect(r.actual).toBe(0);
    expect(r.rota).toBeNull();
  });

  it("los días recuperados cuentan como cumplidos", () => {
    const r = calcularRacha(
      datos(["2026-12-03", "2026-12-01"], { recuperados: new Set(["2026-12-02"]) }),
      a("2026-12-03 12:00"),
    );
    expect(r.actual).toBe(3);
  });

  it("la mejor racha es la más larga de la historia o la guardada", () => {
    const historia = [...seguidos("2026-11-10", 6), ...seguidos("2026-12-03", 2)];
    expect(calcularRacha(datos(historia), a("2026-12-03 12:00")).mejor).toBe(6);
    expect(calcularRacha(datos(historia, { mejorGuardada: 9 }), a("2026-12-03 12:00")).mejor).toBe(9);
  });
});

describe("corte a medianoche", () => {
  const diasHastaEl2 = seguidos("2026-12-02", 5);

  it("a las 23:59 del día 3 sin comer, la racha sigue viva", () => {
    const r = calcularRacha(datos(diasHastaEl2), a("2026-12-03 23:59"));
    expect(r.actual).toBe(5);
    expect(r.rota).toBeNull();
  });

  it("a las 00:00 del día 4 se ha roto", () => {
    const r = calcularRacha(datos(diasHastaEl2), a("2026-12-04 00:00"));
    expect(r.actual).toBe(0);
    expect(r.rota?.dias).toBe(5);
    expect(r.rota?.huecos).toEqual(["2026-12-03"]);
  });

  it("una comida apuntada a las 00:30 en el día anterior no lo rellena", () => {
    const comidas: ComidaRacha[] = [
      { date: "2026-12-02", created_at: "2026-12-02 11:00:00" }, // 12:00 en Madrid
      // La cena del día 3 apuntada a las 00:30 del día 4 (23:30 UTC): no cuenta.
      { date: "2026-12-03", created_at: "2026-12-03 23:30:00" },
      // Apuntada a las 23:30 del día 3 (22:30 UTC): sí cuenta.
      { date: "2026-12-01", created_at: "2026-12-01 22:30:00" },
    ];
    expect([...diasRegistrados(comidas)].sort()).toEqual(["2026-12-01", "2026-12-02"]);
  });

  it("una comida apuntada en un día pasado o futuro no cuenta", () => {
    const comidas: ComidaRacha[] = [
      { date: "2026-12-02", created_at: "2026-12-03 10:00:00" },
      { date: "2026-12-04", created_at: "2026-12-03 10:00:00" },
    ];
    expect(diasRegistrados(comidas).size).toBe(0);
  });
});

describe("ventana de 48 h", () => {
  const diasHastaEl2 = seguidos("2026-12-02", 5); // falta el día 3, cortado el 4 a las 00:00

  it("se puede recuperar justo antes de que pasen las 48 h", () => {
    const r = calcularRacha(datos(diasHastaEl2), a("2026-12-05 23:59"));
    expect(r.rota).not.toBeNull();
    expect(r.rota?.limite).toEqual(a("2026-12-06 00:00"));
    expect(r.rota?.restanteMs).toBe(60_000);
    // Ya han acabado dos días vacíos: se recuperan los dos.
    expect(r.rota?.huecos).toEqual(["2026-12-03", "2026-12-04"]);
  });

  it("a las 48 h justas se pierde para siempre", () => {
    const r = calcularRacha(datos(diasHastaEl2), a("2026-12-06 00:00"));
    expect(r.rota).toBeNull();
    expect(r.actual).toBe(0);
  });

  it("si hoy ya has comido, aún se puede recuperar el día que faltó", () => {
    const r = calcularRacha(datos([...diasHastaEl2, "2026-12-04"]), a("2026-12-04 10:00"));
    expect(r.actual).toBe(1);
    expect(r.rota?.dias).toBe(5);
    expect(r.rota?.huecos).toEqual(["2026-12-03"]);
  });

  it("tras recuperarla, la racha sigue como si no hubiera faltado", () => {
    const r = calcularRacha(
      datos([...diasHastaEl2, "2026-12-04"], { recuperados: new Set(["2026-12-03"]) }),
      a("2026-12-04 10:00"),
    );
    expect(r.rota).toBeNull();
    expect(r.actual).toBe(7);
  });

  it("con «Empezar de cero» deja de ofrecerse", () => {
    const r = calcularRacha(datos(diasHastaEl2, { descartada: "2026-12-03" }), a("2026-12-04 10:00"));
    expect(r.rota).toBeNull();
    expect(r.actual).toBe(0);
  });
});

describe("límite semanal del anuncio", () => {
  it("el lunes de un día es el de su semana", () => {
    expect(lunesDe("2026-12-03")).toBe("2026-11-30"); // jueves
    expect(lunesDe("2026-11-30")).toBe("2026-11-30"); // lunes
    expect(lunesDe("2026-12-06")).toBe("2026-11-30"); // domingo
  });

  it("si ya se ha usado esta semana, vuelve el lunes siguiente", () => {
    const r = calcularRacha(datos([], { usosRecuperacion: ["2026-11-30"] }), a("2026-12-06 22:00"));
    expect(r.recuperacionDisponible).toBe(false);
    expect(r.recuperacionVuelve).toBe("2026-12-07");
  });

  it("el lunes siguiente vuelve a estar disponible", () => {
    const r = calcularRacha(datos([], { usosRecuperacion: ["2026-12-06"] }), a("2026-12-07 00:00"));
    expect(r.recuperacionDisponible).toBe(true);
    expect(r.recuperacionVuelve).toBeNull();
  });
});

describe("borrado de comidas", () => {
  it("si borras la única comida de un día, ese día deja de contar", () => {
    const comidas: ComidaRacha[] = ["2026-12-01", "2026-12-02", "2026-12-03"].map((d) => ({
      date: d,
      created_at: `${d} 12:00:00`,
    }));
    const antes = calcularRacha(datos([...diasRegistrados(comidas)]), a("2026-12-03 20:00"));
    expect(antes.actual).toBe(3);

    const sinLaDelDia2 = comidas.filter((c) => c.date !== "2026-12-02");
    const despues = calcularRacha(datos([...diasRegistrados(sinLaDelDia2)]), a("2026-12-03 20:00"));
    expect(despues.actual).toBe(1);
  });

  it("si queda otra comida ese día, sigue contando", () => {
    const comidas: ComidaRacha[] = [
      { date: "2026-12-02", created_at: "2026-12-02 09:00:00" },
      { date: "2026-12-02", created_at: "2026-12-02 14:00:00" },
    ];
    expect(diasRegistrados(comidas.slice(1)).has("2026-12-02")).toBe(true);
  });
});

describe("cambio de mes", () => {
  it("la racha sigue de un mes a otro", () => {
    const r = calcularRacha(datos(seguidos("2026-12-02", 4)), a("2026-12-02 12:00"));
    expect(r.actual).toBe(4); // 29 y 30 de noviembre, 1 y 2 de diciembre
  });

  it("la semana que cruza el mes va de lunes a domingo", () => {
    const semana = semanaDe(datos(["2026-11-30", "2026-12-01"]), "2026-12-01");
    expect(semana.map((d) => d.fecha)).toEqual([
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
      "2026-12-06",
    ]);
    expect(semana.map((d) => d.estado).slice(0, 3)).toEqual(["registrado", "registrado", "vacio"]);
    expect(semana[1].esHoy).toBe(true);
    expect(semana[2].futuro).toBe(true);
  });

  it("el calendario empieza en lunes y distingue recuperados", () => {
    // Diciembre de 2026 empieza en martes: un hueco antes del día 1.
    const semanas = calendarioDelMes(
      datos(["2026-12-01"], { recuperados: new Set(["2026-12-02"]) }),
      2026,
      11,
      "2026-12-03",
    );
    expect(semanas[0][0]).toBeNull();
    expect(semanas[0][1]?.fecha).toBe("2026-12-01");
    expect(semanas[0][1]?.estado).toBe("registrado");
    expect(semanas[0][2]?.estado).toBe("recuperado");
    expect(semanas.flat().filter(Boolean)).toHaveLength(31);
    expect(semanas.every((s) => s.length === 7)).toBe(true);
  });

  it("febrero de un año bisiesto tiene 29 días", () => {
    const semanas = calendarioDelMes(datos([]), 2028, 1, "2028-02-10");
    expect(semanas.flat().filter(Boolean)).toHaveLength(29);
  });
});

describe("medallas", () => {
  it("se consiguen al llegar a 7, 30 y 100 días", () => {
    const r = calcularRacha(datos(seguidos("2026-12-03", 30)), a("2026-12-03 12:00"));
    expect(r.medallasNuevas).toEqual([7, 30]);
  });

  it("las ya conseguidas no se vuelven a celebrar", () => {
    const r = calcularRacha(datos(seguidos("2026-12-03", 8), { medallas: [7] }), a("2026-12-03 12:00"));
    expect(r.medallasNuevas).toEqual([]);
  });
});
