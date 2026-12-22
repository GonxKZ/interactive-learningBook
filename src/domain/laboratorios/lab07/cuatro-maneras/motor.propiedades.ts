import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { configurar, de, ejecutar, enMemoria, UNICOS } from './_pruebas/programas.ts';
import { impedimento } from './ambito.ts';
import { conjuntosDe } from './conjuntos.ts';
import { sujeta } from './ejecucion.ts';
import { mesaDeCuatroManeras } from './mesa.ts';
import { motorDeCuatroManeras as motor } from './motor.ts';
import type { Accion, CampoDeClase, Ejecucion, Instruccion, Lugar } from './tipos.ts';

const nombre = fc.constantFrom('a', 'b', 'c', 'p', 'q', 'if', 'Mal');
const campo = fc.constantFrom('sig', 'ant', 'izq', 'der');
const lugar: fc.Arbitrary<Lugar> = fc.oneof(
  fc.record({ variable: nombre }),
  fc.record({ variable: nombre, campo }),
);
const instruccion: fc.Arbitrary<Instruccion> = fc.oneof(
  fc.constantFrom<Instruccion>({ tipo: 'abrir' }, { tipo: 'cerrar' }, { tipo: 'recolectar' }),
  fc.record({
    tipo: fc.constant('crear' as const),
    variable: nombre,
    objeto: fc.constantFrom('a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'),
    vinculo: fc.constantFrom('unico' as const, 'compartido' as const),
    tamano: fc.constantFrom(1, 4, 30, 0, 2.5),
    archivo: fc.boolean(),
  }),
  fc.record({
    tipo: fc.constant('asignar' as const),
    hacia: lugar,
    de: nombre,
    paso: fc.constantFrom('mover' as const, 'compartir' as const, 'observar' as const, 'prestar' as const),
  }),
  fc.record({ tipo: fc.constantFrom('soltar' as const, 'usar' as const, 'liberar' as const), lugar }),
);

describe('lo que trae el lector', () => {
  const accion: fc.Arbitrary<Accion> = fc.oneof(
    { weight: 5, arbitrary: instruccion.map((suya) => ({ tipo: 'escribir', instruccion: suya }) as const) },
    fc.constantFrom<Accion>(
      { tipo: 'avanzar' },
      { tipo: 'instruccion-entera' },
      { tipo: 'pasa-el-recolector' },
    ),
  );
  probarAccionesDelLector(mesaDeCuatroManeras, accion, { historias: 60 });
});

/** Un programa que se puede escribir: de unas instrucciones al azar se quedan las que tienen sentido. */
const programaDe = (clase: readonly CampoDeClase[]): fc.Arbitrary<readonly Instruccion[]> =>
  fc
    .array(instruccion, { maxLength: 60 })
    .map((propuestas) =>
      propuestas.reduce<readonly Instruccion[]>(
        (programa, una) => (impedimento(clase, programa, una) === null ? [...programa, una] : programa),
        [],
      ),
    );
const COMPARTIDOS: readonly CampoDeClase[] = [
  { nombre: 'izq', vinculo: 'compartido' },
  { nombre: 'der', vinculo: 'debil' },
];
const conClase = fc
  .constantFrom(COMPARTIDOS, UNICOS)
  .chain((clase) => programaDe(clase).map((programa) => ({ clase, programa })));

/** Los objetos que se sujetan a sí mismos dando la vuelta, y los que cuelgan de ellos. */
function deUnCiclo({ lenguaje, objetos }: Ejecucion): ReadonlySet<string> {
  const siguientes = (id: string): readonly string[] =>
    (objetos.find((uno) => uno.id === id)?.campos ?? []).flatMap((puntero) =>
      puntero !== null && sujeta(lenguaje, puntero.vinculo) ? [puntero.objeto] : [],
    );
  const desde = (id: string): ReadonlySet<string> => {
    const vistos = new Set<string>();
    const porVer = [...siguientes(id)];
    for (let uno = porVer.pop(); uno !== undefined; uno = porVer.pop()) {
      if (vistos.has(uno)) continue;
      vistos.add(uno);
      porVer.push(...siguientes(uno));
    }
    return vistos;
  };
  const enCiclo = objetos.map(({ id }) => id).filter((id) => desde(id).has(id));
  return new Set(enCiclo.flatMap((id) => [...desde(id)]));
}

describe('en cualquier programa', () => {
  test.prop([conClase], { numRuns: casos(300) })(
    'lo que C++ y Rust dejan en memoria está en un ciclo o cuelga de uno',
    ({ clase, programa }) => {
      const final = ejecutar(configurar(['cpp', 'rust'], programa, { clase }));
      for (const lenguaje of ['cpp', 'rust'] as const) {
        const suya = de(final, lenguaje);
        if (suya.fallo !== null) continue;
        const ciclos = deUnCiclo(suya);
        expect(enMemoria(final, lenguaje).filter((id) => !ciclos.has(id))).toEqual([]);
      }
    },
  );

  test.prop([conClase], { numRuns: casos(300) })(
    'si se recolecta detrás de cada línea, Java y Python conservan lo mismo, y nunca lo que se va a usar',
    ({ clase, programa }) => {
      const conRecolector = programa.flatMap((una): readonly Instruccion[] => [una, { tipo: 'recolectar' }]);
      let estado = motor.iniciar(configurar(['java', 'python'], conRecolector, { clase }));
      while (!estado.terminado) {
        ({ estado } = motor.reducir(estado, { tipo: 'instruccion-entera' }));
        const java = de(estado, 'java');
        const python = de(estado, 'python');
        const { usara, alcanza, ocupan } = conjuntosDe(estado, java);
        expect(usara.filter((id) => ocupan.includes(id) && !alcanza.includes(id))).toEqual([]);
        if (java.fallo !== null || python.fallo !== null || estado.siguiente % 2 === 1) continue;
        if (estado.siguiente > conRecolector.length) continue;
        expect(enMemoria(estado, 'java')).toEqual(enMemoria(estado, 'python'));
      }
    },
  );

  test.prop([conClase], { numRuns: casos(300) })(
    'si Rust lo compila, hace con los objetos lo mismo que C++ y nunca falla',
    ({ clase, programa }) => {
      const final = ejecutar(configurar(['cpp', 'rust'], programa, { clase }));
      if (final.errores.length > 0) return;
      expect(de(final, 'rust').fallo).toBeNull();
      expect(de(final, 'cpp').fallo).toBeNull();
      expect(enMemoria(final, 'rust')).toEqual(enMemoria(final, 'cpp'));
    },
  );

  test.prop([conClase], { numRuns: casos(300) })(
    'C solo devuelve lo que se libera a mano',
    ({ clase, programa }) => {
      const final = ejecutar(configurar(['c'], programa, { clase }));
      const { trabajo, objetos } = de(final, 'c');
      expect(trabajo.liberadas).toBe(objetos.filter(({ ocupa }) => !ocupa).length);
      expect(trabajo.liberadas).toBeLessThanOrEqual(programa.filter(({ tipo }) => tipo === 'liberar').length);
    },
  );
});
