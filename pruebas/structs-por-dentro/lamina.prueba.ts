/** La lámina dice dónde está cada byte. Aquí se compara con lo que imprimió el programa. */
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import lamina from '#contenido/laminas/lam-struct-en-bytes/lamina.ts';
import {
  DISPOSICIONES,
  REPOSO,
  estadoDelPaso,
  montaje,
} from '#contenido/laminas/lam-struct-en-bytes/montaje.ts';
import type { Declaracion, Estado } from '#contenido/laminas/lam-struct-en-bytes/montaje.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import { por, suma } from '#dominio/montaje/algebra.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import { letrasQueSeSalen } from '../laminas/solidos.ts';

const salida = readFileSync('ejemplos/structs-por-dentro/tres/resultados.json', 'utf8');
const DECLARACIONES = ['como-salio', 'ordenada', 'apretada'] as const satisfies readonly Declaracion[];

test('los datos forman una anatomía sin cabos sueltos', () => {
  expect(defectosDeAnatomia(lamina)).toEqual([]);
});

test('todo lo que se dibuja es una pieza, y todas las piezas con cuerpo se dibujan', () => {
  const dibujadas = new Set(montaje(REPOSO).solidos.map(({ pieza }) => pieza));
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
  const estado = (cambios: Partial<Estado>): Estado => ({ ...REPOSO, ...cambios });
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

  test('en un array se ve entera la `a` de la struct siguiente', () => {
    const siguiente = montaje(REPOSO).solidos.find(({ id }) => id === 'siguiente-a');
    expect(siguiente).toMatchObject({ mide: [expect.closeTo(1, 0), 0.5, expect.any(Number)] });
  });

  test('cada letrero cabe en su papel', () => {
    for (const declaracion of DECLARACIONES)
      expect(letrasQueSeSalen(montaje(estado({ declaracion })).solidos)).toEqual([]);
  });

  test('dos tacos de la misma fila no se pisan, ni colocados ni mientras esperan', () => {
    for (const declaracion of DECLARACIONES)
      for (const puestos of [0, 1, 2, 3]) {
        const tacos = montaje(estado({ declaracion, puestos }))
          .solidos.flatMap((solido) =>
            solido.forma === 'caja' && /^(miembro|siguiente)-/u.test(solido.id)
              ? [
                  {
                    fila: solido.en[2],
                    desde: solido.en[0] - solido.mide[0] / 2,
                    hasta: solido.en[0] + solido.mide[0] / 2,
                  },
                ]
              : [],
          )
          .sort((uno, otro) => uno.fila - otro.fila || uno.desde - otro.desde);
        tacos.forEach(({ fila, desde }, i) => {
          const anterior = tacos[i - 1];
          if (anterior?.fila === fila) expect(desde).toBeGreaterThan(anterior.hasta);
        });
      }
  });
});

describe('los recorridos', () => {
  const recorridos = lamina.recorridos.map(({ id, pasos }) => ({ id, pasos }));
  const enElPaso = (recorrido: string, paso: number) => montaje(estadoDelPaso(recorrido, paso)).solidos;

  test.each(recorridos)('en «$id», cada paso enseña la pieza de la que habla', ({ id, pasos }) => {
    pasos.forEach(({ pieza }, paso) => {
      expect(enElPaso(id, paso).map((solido) => solido.pieza)).toContain(pieza);
    });
  });

  test('al colocarlos uno a uno no hay todavía ningún array', () => {
    const puestos = [0, 1, 2, 3, 4, 5].map((paso) => estadoDelPaso('uno-a-uno', paso));
    expect(puestos.map((cual) => cual.puestos)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(puestos.some(({ enArray }) => enArray)).toBe(false);
  });

  test('sin el relleno del final, la siguiente empieza en el 17 y su `b`, en el 25', () => {
    const empieza = (paso: number, id: string): number | undefined => {
      const solidos = enElPaso('el-array', paso);
      const cero = solidos.find((solido) => solido.id === 'marca-0')?.en[0] ?? 0;
      const cual = solidos.find((solido) => solido.id === id);
      return cual?.forma === 'caja' ? Math.round(cual.en[0] - cual.mide[0] / 2 - cero) : undefined;
    };
    expect([0, 1, 2].map((paso) => empieza(paso, 'siguiente-a'))).toEqual([24, 17, 24]);
    expect(empieza(1, 'siguiente-b')).toBe(25);
  });

  test('un paso que no existe es un error, y no otro dibujo', () => {
    expect(() => estadoDelPaso('otro', 0)).toThrow('no conoce el paso 1 de «otro»');
    expect(() => estadoDelPaso('el-array', 3)).toThrow('no conoce el paso 4');
  });
});

/** Las esquinas de una caja sin girar, contando sus copias, con el despiece puesto o sin poner. */
function esquinasDe(solido: Solido, suelto: number): readonly V3[] {
  if (solido.forma !== 'caja' || solido.giro !== undefined) throw new Error(`no sé medir ${solido.id}`);
  const [ancho, alto, fondo] = solido.mide;
  const { cuantas, paso } = solido.copias ?? { cuantas: [1, 1, 1], paso: [0, 0, 0] };
  const ultima: V3 = [(cuantas[0] - 1) * paso[0], (cuantas[1] - 1) * paso[1], (cuantas[2] - 1) * paso[2]];
  const en = suma(solido.en, por(solido.aparte ?? [0, 0, 0], suelto));
  return [en, suma(en, ultima)].flatMap((base) =>
    [-0.5, 0.5].flatMap((i) =>
      [0, 1].flatMap((j) => [-0.5, 0.5].map((k) => suma(base, [i * ancho, j * alto, k * fondo]))),
    ),
  );
}

test.each([
  ['4 × 3', { ancho: 4, alto: 3 }],
  ['un teléfono de 390 píxeles', { ancho: 390, alto: 520 }],
])('cabe entera en %s, junta y separada, en todos los estados', (_, marco) => {
  const camara = camaraDe(montaje(REPOSO).pose, marco);
  const fuera = DECLARACIONES.flatMap((declaracion) =>
    [0, 1, 2, 3].flatMap((puestos) =>
      [0, 1].flatMap((suelto) =>
        [false, true].flatMap((sinFinal) =>
          montaje({ declaracion, puestos, enArray: true, sinFinal }).solidos.flatMap((solido) =>
            esquinasDe(solido, suelto).every((esquina) => {
              const { x, y } = proyectar(camara, esquina);
              return x > 0.02 && x < 0.98 && y > 0.02 && y < 0.98;
            })
              ? []
              : [`${solido.id}, ${declaracion} con ${String(puestos)} y despiece ${String(suelto)}`],
          ),
        ),
      ),
    ),
  );
  expect(fuera).toEqual([]);
});
