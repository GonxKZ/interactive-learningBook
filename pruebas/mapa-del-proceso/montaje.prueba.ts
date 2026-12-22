/** El dibujo de la lámina dice cuánto mide cada trozo del archivo. Aquí se compara con lo que dijo `readelf`. */
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { z } from 'zod';
import lamina from '#contenido/laminas/lam-de-secciones-a-segmentos/lamina.ts';
import {
  BYTES_DEL_ARCHIVO,
  PAGINAS,
  REPOSO,
  TROZOS,
  estadoDelPaso,
  montaje,
} from '#contenido/laminas/lam-de-secciones-a-segmentos/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-de-secciones-a-segmentos/montaje.ts';
import { PROGRAMAS } from '#dominio/instrumentos/ins-mapa-del-proceso/archivos.ts';
import { finEnPaginas, paginaDe } from '#dominio/instrumentos/ins-mapa-del-proceso/memoria.ts';
import { cuaternion, girar, por, suma } from '#dominio/montaje/algebra.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import { letrasQueSeSalen, piezasDibujadas } from '../laminas/solidos.ts';

const { pasos } = z
  .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
  .parse(
    JSON.parse(
      readFileSync(
        new URL('../../ejemplos/del-archivo-al-proceso/mapa/resultados.json', import.meta.url),
        'utf8',
      ),
    ),
  );
const salidaDe = (paso: string): string => pasos.find(({ id }) => id === paso)?.salida ?? '';
const { cargas } = PROGRAMAS.dinamico;
const trozo = (pieza: string): (typeof TROZOS)[number] => {
  const encontrado = TROZOS.find((candidato) => candidato.pieza === pieza);
  if (encontrado === undefined) throw new Error(`no hay ningún trozo ${pieza}`);
  return encontrado;
};

const NADA: Estado = { cargadas: 0, ceros: false, cerrada: false };
const ESTADOS: readonly Estado[] = [
  ...PAGINAS.map((_, cargadas) => ({ ...NADA, cargadas })),
  { ...NADA, cargadas: PAGINAS.length },
  { ...REPOSO, cerrada: false },
  REPOSO,
];
const solidoDe = (estado: Estado, id: string): Solido => {
  const encontrado = montaje(estado).solidos.find((solido) => solido.id === id);
  if (encontrado === undefined) throw new Error(`no hay ningún sólido ${id}`);
  return encontrado;
};
const sitio = (estado: Estado, id: string): V3 => solidoDe(estado, id).en;

describe('las medidas', () => {
  test('el archivo mide lo que ocupa en el disco, y sus trozos van seguidos y sin pisarse', () => {
    expect(salidaDe('ejecutar')).toContain(`${String(BYTES_DEL_ARCHIVO)} bytes`);
    TROZOS.forEach(({ desde, hasta }, lugar) => {
      expect(desde).toBeGreaterThanOrEqual(TROZOS[lugar - 1]?.hasta ?? 0);
      expect(hasta).toBeGreaterThan(desde);
    });
    expect(TROZOS.at(-1)?.hasta).toBe(BYTES_DEL_ARCHIVO);
  });

  test('cada segmento LOAD empieza y acaba con uno de los trozos', () => {
    const bordes = (primero: string, ultimo: string): readonly number[] => [
      trozo(primero).desde,
      trozo(ultimo).hasta,
    ];
    expect([
      bordes('archivo/cabecera', 'archivo/consulta'),
      bordes('archivo/codigo', 'archivo/codigo'),
      bordes('archivo/constantes', 'archivo/constantes'),
      bordes('archivo/tablas', 'archivo/datos'),
    ]).toEqual(cargas.map(({ desplazamiento, enArchivo }) => [desplazamiento, desplazamiento + enArchivo]));
  });

  test('.data empieza donde dice el índice de secciones', () => {
    const [, posicion] = /\.data\s+PROGBITS\s+[0-9a-f]+ ([0-9a-f]+)/u.exec(salidaDe('secciones')) ?? [];
    expect(trozo('archivo/datos').desde).toBe(Number.parseInt(posicion ?? '', 16));
  });

  test('las páginas son las que proyecta execve, y salen de donde dice el archivo', () => {
    const esperadas = cargas.flatMap(({ direccion, enMemoria, desplazamiento }) => {
      const desde = paginaDe(direccion);
      const cuantas = (finEnPaginas(direccion + enMemoria) - desde) / 4096;
      return Array.from({ length: cuantas }, (_, n) => ({
        direccion: desde + n * 4096,
        archivo: paginaDe(desplazamiento) + n * 4096,
      }));
    });
    expect(PAGINAS.map(({ direccion, archivo }) => ({ direccion, archivo }))).toEqual(esperadas);
  });
});

describe('lo que se dibuja', () => {
  test('son todas las piezas de la lámina. `.bss` aparece al borrar el final de la última página', () => {
    const todas = lamina.piezas.map(({ id }) => id);
    for (const estado of ESTADOS)
      expect(piezasDibujadas(montaje(estado).solidos)).toEqual(
        new Set(todas.filter((id) => estado.ceros || id !== 'memoria/pagina-4/bss')),
      );
  });

  test('con la última página vienen los bytes que había detrás de `.data`, y al borrarlos ya no están', () => {
    const queHay = (ceros: boolean): readonly string[] =>
      montaje({ ...REPOSO, ceros }).solidos.flatMap(({ id }) =>
        id.startsWith('pagina-4-') && !/banderin|permisos|hilo/u.test(id)
          ? [id.replace('pagina-4-', '')]
          : [],
      );
    expect(queHay(false)).toEqual(['datos', 'para-enlazar', 'secciones']);
    expect(queHay(true)).toEqual(['datos', 'bss']);
  });

  test('los identificadores no se repiten', () => {
    for (const estado of ESTADOS) {
      const ids = montaje(estado).solidos.map(({ id }) => id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  test('lleva escritas las posiciones del archivo y las direcciones de la memoria', () => {
    const letras = (id: string): readonly string[] =>
      (solidoDe(REPOSO, id).impresos ?? []).map(({ texto }) => texto);
    expect(letras('tira')).toEqual(['0', '1000', '2000', '3000']);
    expect(letras('tabla')).toEqual(['0', '1000', '2000', '3000', '4000']);
  });

  test('cada letrero cabe en su papel', () => {
    for (const estado of ESTADOS) expect(letrasQueSeSalen(montaje(estado).solidos)).toEqual([]);
  });

  test('cerrar las tablas cambia los permisos de una sola página', () => {
    const permisos = (cerrada: boolean): readonly string[] =>
      PAGINAS.map(
        (_, numero) =>
          solidoDe({ ...REPOSO, cerrada }, `pagina-${String(numero)}-permisos`).impresos?.[0]?.texto ?? '',
      );
    expect(permisos(false)).toEqual(['r--', 'r-x', 'r--', 'rw-', 'rw-']);
    expect(permisos(true)).toEqual(['r--', 'r-x', 'r--', 'r--', 'rw-']);
  });

  test('.data y .bss tienen algo que se puede coger, aunque a escala sean dos rayas', () => {
    for (const pieza of ['memoria/pagina-4', 'memoria/pagina-4/bss'])
      expect(
        montaje(REPOSO).solidos.some(
          (solido) =>
            solido.pieza === pieza && solido.forma === 'caja' && solido.mide[0] >= 3 && solido.mide[0] < 4,
        ),
      ).toBe(true);
  });
});

describe('cargar', () => {
  test('antes de cargar, la 2 y la 3 están sobre el mismo trozo del archivo', () => {
    expect(sitio(NADA, 'pagina-3')[0]).toBe(sitio(NADA, 'pagina-2')[0]);
    expect(sitio(REPOSO, 'pagina-3')[0]).toBeGreaterThan(sitio(REPOSO, 'pagina-2')[0]);
  });

  test('sus dos hilos salen del mismo punto y llegan a dos páginas distintas', () => {
    const [dos, tres] = [solidoDe(REPOSO, 'pagina-2-hilo'), solidoDe(REPOSO, 'pagina-3-hilo')];
    expect(tres.en).toEqual(dos.en);
    expect(tres.forma === 'hilo' && dos.forma === 'hilo' && tres.hasta[0] - dos.hasta[0]).toBeCloseTo(6.4);
  });

  test('esos dos hilos aparecen a la vez, porque la 3 taparía el de la 2', () => {
    const hilos = (cargadas: number): readonly string[] =>
      montaje({ ...NADA, cargadas }).solidos.flatMap(({ id }) => (/^pagina-\d-hilo$/u.test(id) ? [id] : []));
    expect(hilos(2)).toEqual(['pagina-0-hilo', 'pagina-1-hilo']);
    expect(hilos(3)).toEqual(hilos(2));
    expect(hilos(4)).toEqual([...hilos(2), 'pagina-2-hilo', 'pagina-3-hilo']);
  });

  test('cargar una no mueve las demás', () => {
    const antes = montaje({ ...NADA, cargadas: 1 }).solidos;
    const despues = montaje({ ...NADA, cargadas: 2 }).solidos;
    const movidos = despues.filter(
      ({ id, en }) => JSON.stringify(antes.find((solido) => solido.id === id)?.en) !== JSON.stringify(en),
    );
    expect(movidos.length).toBeGreaterThan(0);
    expect(movidos.every(({ id }) => id.startsWith('pagina-1'))).toBe(true);
  });

  test('lo que lleva una tarjeta no se sale de ella', () => {
    for (const [numero] of PAGINAS.entries()) {
      const id = `pagina-${String(numero)}`;
      const tarjeta = solidoDe(REPOSO, id);
      if (tarjeta.forma !== 'caja') throw new Error('la tarjeta es una caja');
      const borde = tarjeta.mide[0] / 2 + 0.001;
      for (const encima of montaje(REPOSO).solidos) {
        if (encima.forma !== 'caja' || !encima.id.startsWith(`${id}-`)) continue;
        expect(Math.abs(encima.en[0] - tarjeta.en[0]) + encima.mide[0] / 2).toBeLessThanOrEqual(borde);
      }
    }
  });
});

describe('los recorridos', () => {
  const recorridos = lamina.recorridos.map(({ id, pasos }) => ({ id, pasos }));

  test.each(recorridos)('en «$id», cada paso enseña la pieza de la que habla', ({ id, pasos }) => {
    pasos.forEach(({ pieza }, paso) => {
      expect(piezasDibujadas(montaje(estadoDelPaso(id, paso)).solidos)).toContain(pieza);
    });
  });

  test('las páginas van llegando, y los ceros, en el último paso del primero', () => {
    const [ceros, dosVeces] = recorridos.map(({ id, pasos }) =>
      pasos.map((_, paso) => estadoDelPaso(id, paso)),
    );
    expect(ceros?.map(({ cargadas }) => cargadas)).toEqual([0, 0, 4, 5, 5]);
    expect(ceros?.map((estado) => estado.ceros)).toEqual([false, false, false, false, true]);
    expect(dosVeces?.map(({ cargadas }) => cargadas)).toEqual([2, 2, 3, 4]);
    expect(dosVeces?.some((estado) => estado.ceros || estado.cerrada)).toBe(false);
  });

  test('un paso que no existe es un error, y no otro dibujo', () => {
    expect(() => estadoDelPaso('otro', 0)).toThrow('no conoce el paso 1 de «otro»');
    expect(() => estadoDelPaso('una-pagina-dos-veces', 4)).toThrow('no conoce el paso 5');
  });
});

/** Las esquinas de una caja, o unos cuantos puntos de un hilo, con el despiece puesto o sin poner. */
function puntosDe(solido: Solido, suelto: number): readonly V3[] {
  const aparte = por(solido.aparte ?? [0, 0, 0], suelto);
  if (solido.forma === 'hilo') {
    const { en, hasta, arco = 0 } = solido;
    return Array.from({ length: 21 }, (_, n) => n / 20).map((t) =>
      suma(aparte, [
        en[0] + (hasta[0] - en[0]) * t,
        en[1] + (hasta[1] - en[1]) * t + arco * 4 * t * (1 - t),
        en[2] + (hasta[2] - en[2]) * t,
      ]),
    );
  }
  if (!('mide' in solido)) throw new Error(`no sé medir ${solido.id}`);
  const [ancho, alto, fondo] = solido.mide;
  const giro = cuaternion(solido.giro ?? [0, 0, 0]);
  return [-0.5, 0.5].flatMap((i) =>
    [0, 1].flatMap((j) =>
      [-0.5, 0.5].map((k) => suma(suma(solido.en, aparte), girar([i * ancho, j * alto, k * fondo], giro))),
    ),
  );
}

test('ningún hilo del índice pasa por encima de unos permisos', () => {
  const camara = camaraDe(montaje(REPOSO).pose, { ancho: 4, alto: 3 });
  const enElMarco = (solido: Solido, suelto: number): readonly (readonly [number, number])[] =>
    puntosDe(solido, suelto).map((punto) => {
      const { x, y } = proyectar(camara, punto);
      return [x, y];
    });
  const entre = (cual: number, valores: readonly number[]): boolean =>
    cual > Math.min(...valores) && cual < Math.max(...valores);
  const tapan = ESTADOS.flatMap((estado) =>
    [0, 1].flatMap((suelto) => {
      const { solidos } = montaje(estado);
      const permisos = solidos.filter(({ id }) => id.endsWith('-permisos'));
      return solidos
        .filter(({ id }) => id.startsWith('hilo-'))
        .flatMap((hilo) =>
          permisos.flatMap((letrero) => {
            const esquinas = enElMarco(letrero, suelto);
            const pisa = enElMarco(hilo, suelto).some(
              ([x, y]) =>
                entre(
                  x,
                  esquinas.map(([suya]) => suya),
                ) &&
                entre(
                  y,
                  esquinas.map(([, suya]) => suya),
                ),
            );
            return pisa ? [`${hilo.id} sobre ${letrero.id}, con ${String(estado.cargadas)} páginas`] : [];
          }),
        );
    }),
  );
  expect(tapan).toEqual([]);
});

test.each([
  ['4 × 3', { ancho: 4, alto: 3 }],
  ['un teléfono de 390 píxeles', { ancho: 390, alto: 520 }],
])('cabe entera en %s, junta y separada, en todos los estados', (_, marco) => {
  const camara = camaraDe(montaje(REPOSO).pose, marco);
  const fuera = ESTADOS.flatMap((estado) =>
    [0, 1].flatMap((suelto) =>
      montaje(estado).solidos.flatMap((solido) =>
        puntosDe(solido, suelto).every((punto) => {
          const { x, y } = proyectar(camara, punto);
          return x > 0.02 && x < 0.98 && y > 0.02 && y < 0.98;
        })
          ? []
          : [`${solido.id} con ${String(estado.cargadas)} páginas y despiece ${String(suelto)}`],
      ),
    ),
  );
  expect(fuera).toEqual([]);
});
