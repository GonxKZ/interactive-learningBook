import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { contiene, seSolapan } from '#dominio/anatomia/geometria.ts';
import { componer } from './componer.ts';
import { piezasDe, rotulosDe } from './escena.ts';
import { Bloque, Lienzo } from './primitivas.tsx';

const NOMBRES = [
  'Caché L1 de datos',
  'Búfer de reordenación',
  'Predicción de saltos',
  'Unidad de enteros',
  'Cola de cargas',
  'Decodificador',
  'Planificador',
];
const NOMBRES_CORTOS = ['TLB', 'ALU', 'AGU', 'Puerto 0', '«rip»', 'L1i', 'ROB'];

interface Plano {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
  readonly rotulo: string;
  readonly llamada: boolean;
  readonly partes: readonly Plano[];
}

/**
 * Piezas repartidas en una cuadrícula de 3 × 2 casillas de 300 unidades, con sus partes en fila por
 * debajo del nombre: así no se montan por construcción, y lo que se pone a prueba son los rótulos.
 */
const fraccion = fc.integer({ min: 60, max: 98 }).map((n) => n / 100);
const planos = fc
  .array(
    fc.record({
      dx: fc.integer({ min: 0, max: 20 }),
      dy: fc.integer({ min: 0, max: 20 }),
      ancho: fc.integer({ min: 150, max: 270 }),
      alto: fc.integer({ min: 120, max: 270 }),
      rotulo: fc.constantFrom(...NOMBRES),
      llamada: fc.boolean(),
      partes: fc.array(
        fc.record({
          ancho: fraccion,
          alto: fraccion,
          rotulo: fc.constantFrom(...NOMBRES_CORTOS),
          llamada: fc.boolean(),
        }),
        { maxLength: 3 },
      ),
    }),
    { minLength: 1, maxLength: 6 },
  )
  .map((lista): readonly Plano[] =>
    lista.map((pieza, i) => {
      const casilla = (pieza.ancho - 20) / 3;
      return {
        id: `p${i}`,
        x: (i % 3) * 300 + pieza.dx,
        y: Math.floor(i / 3) * 300 + pieza.dy,
        ancho: pieza.ancho,
        alto: pieza.alto,
        rotulo: pieza.rotulo,
        llamada: pieza.llamada,
        partes: pieza.partes.map((parte, j) => ({
          id: `p${i}-h${j}`,
          x: 10 + j * casilla,
          y: 60,
          ancho: Math.floor(casilla * parte.ancho),
          alto: Math.floor((pieza.alto - 70) * parte.alto),
          rotulo: parte.rotulo,
          llamada: parte.llamada,
          partes: [],
        })),
      };
    }),
  );

const dibujar = (plano: Plano) => (
  <Bloque
    key={plano.id}
    pieza={plano.id}
    x={plano.x}
    y={plano.y}
    ancho={plano.ancho}
    alto={plano.alto}
    rotulo={plano.rotulo}
    llamada={plano.llamada}
  >
    {plano.partes.map(dibujar)}
  </Bloque>
);

const componerPlanos = (lista: readonly Plano[]) => {
  const ids = lista.flatMap((p) => [p.id, ...p.partes.map((h) => h.id)]);
  return componer(
    <Lienzo ancho={900} alto={600} titulo="Prueba" descripcion="Piezas al azar">
      {lista.map(dibujar)}
    </Lienzo>,
    { numeros: new Map(ids.map((id, i) => [id, i + 1])) },
  );
};

describe('leyes del juego de dibujo', () => {
  test.prop([planos], { numRuns: casos(400) })(
    'si no avisa de nada, ningún rótulo se sale, se pisa con otro ni tapa una pieza ajena',
    (lista) => {
      const { escena, problemas } = componerPlanos(lista);
      if (problemas.length > 0) return;
      const lienzo = { x: 0, y: 0, ancho: 900, alto: 600 };
      const rotulos = rotulosDe(escena.elementos);
      const piezas = piezasDe(escena.elementos);
      rotulos.forEach((a, i) => {
        expect(contiene(lienzo, a.caja)).toBe(true);
        for (const b of rotulos.slice(i + 1)) expect(seSolapan(a.caja, b.caja)).toBe(false);
        const suya = piezas.find((p) => p.id === a.para);
        expect(suya).toBeDefined();
        if (a.llamada === null) expect(suya !== undefined && contiene(suya.caja, a.caja)).toBe(true);
        // No tapa ninguna pieza salvo la suya y las que la contienen.
        const linaje = new Set<string>();
        let actual = suya;
        while (actual !== undefined) {
          linaje.add(actual.id);
          const madre = actual.dentroDe;
          actual = piezas.find((p) => p.id === madre);
        }
        for (const otra of piezas) {
          if (!linaje.has(otra.id)) expect(seSolapan(a.caja, otra.caja)).toBe(false);
        }
      });
    },
  );

  test.prop([planos])('cada pieza dibujada aparece una vez, dentro de la que la contiene', (lista) => {
    const { escena } = componerPlanos(lista);
    const ids = piezasDe(escena.elementos).map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    const esperadas = lista.flatMap((p) => [p.id, ...p.partes.map((h) => h.id)]);
    expect([...ids].sort()).toEqual([...esperadas].sort());
    for (const pieza of piezasDe(escena.elementos)) {
      const madre = lista.find((p) => p.partes.some((h) => h.id === pieza.id));
      expect(pieza.dentroDe).toBe(madre?.id ?? null);
    }
  });

  test.prop([planos])('componer dos veces da lo mismo', (lista) => {
    expect(componerPlanos(lista)).toEqual(componerPlanos(lista));
  });
});
