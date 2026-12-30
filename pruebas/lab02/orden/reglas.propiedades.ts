/**
 * Las siete reglas de Sewell y otros (2010, §3.1), escritas aquí tal como están allí y sin mirar el modelo de
 * la mesa. Con programas al azar, las dos máquinas tienen que llegar a los mismos finales.
 *
 * La diferencia está en las instrucciones con `lock`. Aquí un núcleo toma el cerrojo aunque tenga escrituras en
 * el búfer, los demás no pueden leer ni vaciar mientras lo tiene, y lo suelta cuando su búfer está vacío.
 */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { finalesAlcanzables } from '#dominio/laboratorios/lab02/orden/modelo.ts';
import type { Configuracion, Instruccion } from '#dominio/laboratorios/lab02/orden/tipos.ts';

interface Hilo {
  /** La instrucción por la que va. */
  readonly pc: number;
  /** Dentro de una instrucción con `lock`: por dónde va. */
  readonly fase: 'fuera' | 'con-cerrojo' | 'ha-leido' | 'ha-escrito';
  readonly bufer: readonly (readonly [variable: number, valor: number])[];
  readonly registros: Readonly<Record<string, number>>;
}

interface Todo {
  readonly memoria: readonly number[];
  readonly cerrojo: number | null;
  readonly hilos: readonly Hilo[];
}

function siguientes({ programas }: Configuracion, todo: Todo): readonly Todo[] {
  const salidas: Todo[] = [];
  todo.hilos.forEach((hilo, p) => {
    const parado = todo.cerrojo !== null && todo.cerrojo !== p;
    const queda = (cambios: Partial<Hilo>, resto: Partial<Todo> = {}): void => {
      const hilos = todo.hilos.map((otro, cual) => (cual === p ? { ...otro, ...cambios } : otro));
      salidas.push({ ...todo, hilos, ...resto });
    };
    // Reglas 1 y 2: lee lo más nuevo de su búfer o, si no hay nada, la memoria.
    const lee = (variable: number): number =>
      hilo.bufer.findLast(([suya]) => suya === variable)?.[1] ?? todo.memoria[variable] ?? 0;

    // Regla 4: la escritura más antigua llega a la memoria.
    const [vieja, ...demas] = hilo.bufer;
    if (!parado && vieja !== undefined) {
      const [variable, valor] = vieja;
      queda({ bufer: demas }, { memoria: todo.memoria.map((v, i) => (i === variable ? valor : v)) });
    }

    const instruccion = programas[p]?.[hilo.pc];
    if (instruccion === undefined) return;
    switch (instruccion.tipo) {
      case 'escribir':
        // Regla 3: en cualquier momento, también con el cerrojo en otras manos.
        queda({ pc: hilo.pc + 1, bufer: [...hilo.bufer, [instruccion.variable, instruccion.valor]] });
        return;
      case 'leer':
        if (parado) return;
        queda({
          pc: hilo.pc + 1,
          registros: { ...hilo.registros, [instruccion.registro]: lee(instruccion.variable) },
        });
        return;
      case 'barrera':
        // Regla 5.
        if (hilo.bufer.length === 0) queda({ pc: hilo.pc + 1 });
        return;
      case 'intercambiar': {
        const { variable, valor, registro } = instruccion;
        if (hilo.fase === 'fuera') {
          // Regla 6.
          if (todo.cerrojo === null) queda({ fase: 'con-cerrojo' }, { cerrojo: p });
        } else if (hilo.fase === 'con-cerrojo') {
          const registros =
            registro === null ? hilo.registros : { ...hilo.registros, [registro]: lee(variable) };
          queda({ fase: 'ha-leido', registros });
        } else if (hilo.fase === 'ha-leido') {
          queda({ fase: 'ha-escrito', bufer: [...hilo.bufer, [variable, valor]] });
        } else if (hilo.bufer.length === 0) {
          // Regla 7.
          queda({ fase: 'fuera', pc: hilo.pc + 1 }, { cerrojo: null });
        }
      }
    }
  });
  return salidas;
}

function finalesPorLasReglas(configuracion: Configuracion): readonly string[] {
  const { programas, variables, alFinal } = configuracion;
  const nombres = programas.map((programa) => [
    ...new Set(programa.flatMap((una) => ('registro' in una && una.registro !== null ? [una.registro] : []))),
  ]);
  const inicio: Todo = {
    memoria: variables.map(() => 0),
    cerrojo: null,
    hilos: programas.map(() => ({ pc: 0, fase: 'fuera', bufer: [], registros: {} })),
  };
  const vistos = new Set([JSON.stringify(inicio)]);
  const pendientes = [inicio];
  const finales = new Set<string>();
  for (let todo = pendientes.pop(); todo !== undefined; todo = pendientes.pop()) {
    const despues = siguientes(configuracion, todo);
    if (despues.length === 0) {
      const { hilos, memoria } = todo;
      const leido = nombres.flatMap((suyos, p) => suyos.map((nombre) => hilos[p]?.registros[nombre] ?? 0));
      finales.add([...leido, ...alFinal.map((variable) => memoria[variable] ?? 0)].join());
    }
    for (const uno of despues) {
      const clave = JSON.stringify(uno);
      if (vistos.has(clave)) continue;
      vistos.add(clave);
      pendientes.push(uno);
    }
  }
  return [...finales].sort();
}

const variable = fc.nat({ max: 1 });
const valor = fc.integer({ min: 1, max: 2 });
/** El registro se nombra después, para que no haya dos iguales. */
const instruccion: fc.Arbitrary<Instruccion> = fc.oneof(
  { weight: 4, arbitrary: fc.record({ tipo: fc.constant('escribir' as const), variable, valor }) },
  {
    weight: 4,
    arbitrary: fc.record({ tipo: fc.constant('leer' as const), variable, registro: fc.constant('r') }),
  },
  { weight: 1, arbitrary: fc.constant({ tipo: 'barrera' as const }) },
  {
    weight: 2,
    arbitrary: fc.record({
      tipo: fc.constant('intercambiar' as const),
      variable,
      valor,
      registro: fc.constantFrom('r', null),
    }),
  },
);

const configuracion: fc.Arbitrary<Configuracion> = fc
  .array(fc.array(instruccion, { minLength: 1, maxLength: 3 }), { minLength: 2, maxLength: 3 })
  .map((programas) => ({
    modelo: 'tso',
    variables: ['x', 'y'],
    programas: programas.map((programa, p) =>
      programa.map((una, i) =>
        'registro' in una && una.registro !== null ? { ...una, registro: `r${p}${i}` } : una,
      ),
    ),
    alFinal: [0, 1],
    conCaches: false,
    guion: [],
  }));

describe('la máquina de la mesa y las reglas publicadas', () => {
  it('llegan a los mismos finales con cualquier programa', () => {
    fc.assert(
      fc.property(configuracion, (una) => {
        const suyos = finalesAlcanzables(una)
          .map((final) => final.join())
          .sort();
        expect(suyos).toEqual(finalesPorLasReglas(una));
      }),
      { numRuns: 300 },
    );
  }, 60_000);
});
