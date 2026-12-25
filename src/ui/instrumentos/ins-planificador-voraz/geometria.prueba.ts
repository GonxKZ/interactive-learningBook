import { describe, expect, it } from 'vitest';
import { NOMBRES_DE_GRAFO, tareasDe } from '#dominio/instrumentos/ins-planificador-voraz/grafos.ts';
import {
  cadenaDe,
  cuentasDe,
  mesaDelVoraz,
} from '#dominio/instrumentos/ins-planificador-voraz/instrumento.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-planificador-voraz/instrumento.ts';
import {
  lineaDe,
  lineasDe,
  medidasDelPlano,
  ranurasDe,
  sitiosDe,
  tareasDibujadas,
  viajesDe,
} from './geometria.ts';
import type { Ranura } from './geometria.ts';

const { motor } = mesaDelVoraz;

/** Los estados por los que se pasa dando siempre la primera tarea que esté lista. */
function historia(configuracion: Configuracion): readonly Estado[] {
  const estados = [motor.iniciar(configuracion)];
  for (;;) {
    const estado = estados.at(-1);
    const accion = estado === undefined ? null : motor.siguiente(estado);
    if (estado === undefined || accion === null) return estados;
    estados.push(motor.reducir(estado, accion).estado);
  }
}

const CON_CUANTOS = [1, 2, 3, 5, 8];
const partidas = NOMBRES_DE_GRAFO.flatMap((grafo) =>
  CON_CUANTOS.map((trabajadores): Configuracion => ({ grafo, trabajadores })),
);

const dar = (configuracion: Configuracion, tareas: readonly number[]): Estado =>
  tareas.reduce<Estado>(
    (estado, tarea) => motor.reducir(estado, { tarea }).estado,
    motor.iniciar(configuracion),
  );

describe('el sitio de cada tarea', () => {
  it.each(NOMBRES_DE_GRAFO)('en «%s», cada una va a la derecha de las que espera', (grafo) => {
    const sitios = sitiosDe(grafo);
    for (const { numero, espera } of tareasDe(grafo))
      for (const otra of espera)
        expect(sitios[numero - 1]?.columna).toBeGreaterThan(sitios[otra - 1]?.columna ?? Infinity);
  });

  it.each(NOMBRES_DE_GRAFO)('en «%s», no hay dos que se pisen', (grafo) => {
    const sitios = sitiosDe(grafo);
    for (const [lugar, uno] of sitios.entries())
      for (const otro of sitios.slice(lugar + 1))
        expect(uno.columna !== otro.columna || Math.abs(uno.renglon - otro.renglon) >= 1).toBe(true);
  });

  it('hay tantas columnas como tareas en la cadena más larga', () => {
    expect(NOMBRES_DE_GRAFO.map((grafo) => medidasDelPlano(sitiosDe(grafo)))).toEqual([
      { columnas: 7, renglones: 4 },
      { columnas: 4, renglones: 2 },
      { columnas: 4, renglones: 3 },
      { columnas: 7, renglones: 4 },
    ]);
    for (const grafo of NOMBRES_DE_GRAFO)
      expect(medidasDelPlano(sitiosDe(grafo)).columnas).toBe(
        cuentasDe(motor.iniciar({ grafo, trabajadores: 1 })).profundidad,
      );
  });
});

describe('las tareas', () => {
  it('llevan un punto por cada una que falta, y cuando están hechas, su turno', () => {
    const antes = dar({ grafo: 'ordenar-cuatro', trabajadores: 2 }, [1]);
    expect(tareasDibujadas(antes)[0]).toMatchObject({ numero: 1, como: 'en-marcha', turno: null });
    expect(tareasDibujadas(antes)[4]).toMatchObject({ numero: 5, como: 'espera', leFaltan: 2 });
    const cerrado = dar({ grafo: 'ordenar-cuatro', trabajadores: 2 }, [1, 3]);
    expect(tareasDibujadas(cerrado)[2]).toMatchObject({ numero: 3, como: 'hecha', turno: 1 });
    expect(tareasDibujadas(cerrado)[4]).toMatchObject({ numero: 5, como: 'espera', leFaltan: 1 });
  });
});

describe('las líneas', () => {
  it('hay una por cada espera, de derecha a izquierda nunca', () => {
    for (const grafo of NOMBRES_DE_GRAFO)
      expect(lineasDe(motor.iniciar({ grafo, trabajadores: 2 }))).toHaveLength(
        tareasDe(grafo).reduce((suma, { espera }) => suma + espera.length, 0),
      );
  });

  it('en el mismo renglón es recta, y si no, sale y llega de lado', () => {
    expect(lineaDe({ columna: 1, renglon: 2 }, { columna: 2, renglon: 2 })).toBe('M0.5 1.5H1.5');
    expect(lineaDe({ columna: 1, renglon: 1 }, { columna: 2, renglon: 2 })).toBe(
      'M0.5 0.5C1 0.5 1 1.5 1.5 1.5',
    );
  });

  it.each(partidas)('con «$grafo» y $trabajadores, las subrayadas son las de la cadena que queda', (cual) => {
    for (const estado of historia(cual)) {
      const cadena = cadenaDe(estado);
      const subrayadas = lineasDe(estado).filter(({ enCadena }) => enCadena);
      expect(
        subrayadas.map(({ desde, hasta }) => [desde, hasta]).toSorted(([a = 0], [b = 0]) => a - b),
      ).toEqual(cadena.slice(1).map((hasta, lugar) => [cadena[lugar], hasta]));
    }
  });
});

const lleva = (ranuras: readonly Ranura[]): number => ranuras.filter(({ turno }) => turno !== null).length;
const mide = (ranuras: readonly Ranura[]): number => ranuras.reduce((suma, { ancho }) => suma + ancho, 0);

describe('los turnos, donde caben', () => {
  it.each(partidas)('con «$grafo» y $trabajadores, cada turno tiene su hueco', (cual) => {
    for (const estado of historia(cual)) {
      const { trabajo, profundidad, llenos, sinLlenar, tope } = cuentasDe(estado);
      const ranuras = ranurasDe(estado);
      expect(mide(ranuras.llenas)).toBeCloseTo(trabajo / estado.trabajadores);
      expect(mide(ranuras.sinLlenar)).toBe(profundidad);
      expect(mide(ranuras.llenas) + mide(ranuras.sinLlenar)).toBeCloseTo(tope);
      // Si un turno no cupiera en su sitio, no se vería.
      expect(lleva(ranuras.llenas)).toBe(llenos);
      expect(lleva(ranuras.sinLlenar)).toBe(sinLlenar);
    }
  });

  it('el último hueco de los llenos se queda en lo que sobra', () => {
    const { llenas } = ranurasDe(motor.iniciar({ grafo: 'ordenar-cuatro', trabajadores: 5 }));
    expect(llenas.map(({ ancho }) => Math.round(ancho * 10) / 10)).toEqual([1, 1, 0.4]);
  });

  it('en un turno sin llenar se ve quién se quedó parado', () => {
    const estado = dar({ grafo: 'fila-y-sueltas', trabajadores: 3 }, [5, 1, 2, 3, 4, 6, 7]);
    const { llenas, sinLlenar } = ranurasDe(estado);
    expect(llenas.map(({ tareas }) => tareas)).toEqual([[5, 1, 2], [3, 4, 6], []]);
    expect(sinLlenar[0]).toEqual({ ancho: 1, turno: 3, tareas: [7, null, null], guardada: false });
  });

  it.each(partidas)(
    'con «$grafo» y $trabajadores, a la cadena que queda le cabe un hueco por tarea',
    (cual) => {
      for (const estado of historia(cual)) {
        const { llenas, sinLlenar } = ranurasDe(estado);
        // Si no cupieran todos, la demostración sería falsa.
        expect(sinLlenar.filter(({ guardada }) => guardada)).toHaveLength(cadenaDe(estado).length);
        expect([...llenas, ...sinLlenar].some(({ guardada, turno }) => guardada && turno !== null)).toBe(
          false,
        );
        expect(llenas.some(({ guardada }) => guardada)).toBe(false);
      }
    },
  );

  it('un turno sin llenar gasta un hueco de la cadena, y uno lleno que la acorta deja uno libre para siempre', () => {
    const guardados = (tareas: readonly number[]): readonly boolean[] =>
      ranurasDe(dar({ grafo: 'fila-y-sueltas', trabajadores: 2 }, tareas)).sinLlenar.map(
        ({ guardada }) => guardada,
      );
    expect(guardados([])).toEqual([true, true, true, true]);
    // Lleno, con la primera de la fila: la cadena baja a tres.
    expect(guardados([5, 1])).toEqual([true, true, true, false]);
    // Lleno, sin tocar la fila: sigue midiendo cuatro.
    expect(guardados([1, 2])).toEqual([true, true, true, true]);
    // Con las sueltas ya hechas, el siguiente se queda sin llenar.
    expect(guardados([1, 2, 3, 4, 5])).toEqual([false, true, true, true]);
  });
});

describe('lo que viaja', () => {
  it('la tarea va de su sitio a quien la hace', () => {
    const estado = dar({ grafo: 'ordenar-cuatro', trabajadores: 2 }, [1]);
    expect(viajesDe(motor.reducir(estado, { tarea: 2 }).sucesos)).toEqual([
      { desde: 'tarea-2', hacia: 'trabajador-2', que: '2' },
    ]);
  });

  it('si no se le puede dar a nadie, no viaja nada', () => {
    const estado = motor.iniciar({ grafo: 'ordenar-cuatro', trabajadores: 2 });
    expect(viajesDe(motor.reducir(estado, { tarea: 5 }).sucesos)).toEqual([]);
  });
});
