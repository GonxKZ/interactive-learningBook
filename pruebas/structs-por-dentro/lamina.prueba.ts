/** La lámina dice dónde está cada byte. Aquí se compara con lo que imprimió el programa. */
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import lamina from '#contenido/laminas/lam-struct-en-bytes/lamina.ts';
import { DISPOSICIONES, INICIAL, montaje } from '#contenido/laminas/lam-struct-en-bytes/montaje.ts';
import type { Declaracion, Estado } from '#contenido/laminas/lam-struct-en-bytes/montaje.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';

const salida = readFileSync('ejemplos/structs-por-dentro/tres/resultados.json', 'utf8');
const DECLARACIONES = ['como-salio', 'ordenada', 'apretada'] as const satisfies readonly Declaracion[];

test('los datos forman una anatomía sin cabos sueltos', () => {
  expect(defectosDeAnatomia(lamina)).toEqual([]);
});

test('todo lo que se dibuja es una pieza, y todas las piezas con cuerpo se dibujan', () => {
  const dibujadas = new Set(montaje(INICIAL).solidos.map(({ pieza }) => pieza));
  const conPartes = new Set(lamina.piezas.map(({ padre }) => padre));
  for (const { id } of lamina.piezas)
    if (!conPartes.has(id) || id === 'regla') expect(dibujadas).toContain(id);
  for (const pieza of dibujadas) expect(lamina.piezas.map(({ id }) => id)).toContain(pieza);
});

describe.each(DECLARACIONES)('%s', (declaracion) => {
  const { orden, bytes } = DISPOSICIONES[declaracion];

  test('es lo que imprimió el programa', () => {
    const donde = (cual: string): number => orden.find(({ miembro }) => miembro === cual)?.desde ?? -1;
    const linea = `${declaracion.replace('-', '_').padEnd(10)}  ${String(bytes)} bytes, con a en ${String(donde('a'))}, b en ${String(donde('b'))} y c en ${String(donde('c'))}`;
    expect(salida).toContain(linea);
  });

  test('sus tramos cubren todos los bytes', () => {
    let siguiente = 0;
    for (const tramo of orden) {
      expect(tramo.desde).toBe(siguiente);
      siguiente += tramo.bytes;
    }
    expect(siguiente).toBe(bytes);
  });
});

describe('el montaje', () => {
  const estado = (cambios: Partial<Estado>): Estado => ({ ...INICIAL, ...cambios });
  const ids = (cual: Estado): readonly string[] => montaje(cual).solidos.map(({ id }) => id);

  test('los tres tacos están siempre, y al cambiar de declaración viajan', () => {
    for (const declaracion of DECLARACIONES)
      for (const puestos of [0, 1, 2, 3])
        expect(ids(estado({ declaracion, puestos }))).toEqual(
          expect.arrayContaining(['miembro-a', 'miembro-b', 'miembro-c']),
        );
  });

  test('el hueco de en medio aparece al colocar b, y el del final, al colocar c', () => {
    const huecos = (puestos: number): readonly string[] =>
      ids(estado({ puestos })).filter((id) => id.startsWith('relleno'));
    expect([0, 1, 2, 3].map(huecos)).toEqual([
      [],
      [],
      ['relleno-entre-medias'],
      ['relleno-entre-medias', 'relleno-final'],
    ]);
  });

  test('empaquetada no tiene huecos', () => {
    expect(ids(estado({ declaracion: 'apretada' })).filter((id) => id.startsWith('relleno'))).toEqual([]);
  });

  test('ningún identificador se repite', () => {
    for (const declaracion of DECLARACIONES) {
      const todos = ids(estado({ declaracion }));
      expect(new Set(todos).size).toBe(todos.length);
    }
  });

  test('dos tacos colocados no se pisan, ni pisan a los de la struct siguiente', () => {
    for (const declaracion of DECLARACIONES) {
      const tacos = montaje(estado({ declaracion }))
        .solidos.flatMap((solido) =>
          solido.forma === 'caja' && /^(miembro|siguiente)-/u.test(solido.id)
            ? [{ desde: solido.en[0] - solido.mide[0] / 2, hasta: solido.en[0] + solido.mide[0] / 2 }]
            : [],
        )
        .sort((uno, otro) => uno.desde - otro.desde);
      tacos.forEach(({ desde }, i) => {
        expect(desde).toBeGreaterThan(tacos[i - 1]?.hasta ?? -Infinity);
      });
    }
  });
});
