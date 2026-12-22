/** La lámina del capítulo dice cuánto mide cada trozo del archivo. Aquí se compara con lo que dijo `readelf`. */
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { z } from 'zod';
import lamina from '#contenido/laminas/lam-de-secciones-a-segmentos/lamina.ts';
import {
  BYTES_DEL_ARCHIVO,
  INICIAL,
  PAGINAS,
  TROZOS,
  montaje,
} from '#contenido/laminas/lam-de-secciones-a-segmentos/montaje.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import { PROGRAMAS } from '#dominio/instrumentos/ins-mapa-del-proceso/archivos.ts';
import { finEnPaginas, paginaDe } from '#dominio/instrumentos/ins-mapa-del-proceso/memoria.ts';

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

describe('los datos de la lámina', () => {
  test('forman una anatomía sin cabos sueltos', () => {
    expect(defectosDeAnatomia(lamina)).toEqual([]);
  });

  test('todo lo que se dibuja es una pieza, y todas las piezas se dibujan', () => {
    const dibujadas = new Set(montaje(INICIAL).solidos.map(({ pieza }) => pieza));
    expect(dibujadas).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
  });

  test('sin el índice de segmentos no hay memoria, y sin el de secciones no pasa nada', () => {
    const necesitan = (pieza: string): readonly string[] =>
      lamina.relaciones.flatMap(({ tipo, desde, hacia }) =>
        tipo === 'necesita' && hacia === pieza ? [desde] : [],
      );
    expect(necesitan('archivo/segmentos')).toContain('memoria');
    expect(necesitan('archivo/secciones')).toEqual([]);
  });
});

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

describe('el montaje', () => {
  const sitio = (estado: Parameters<typeof montaje>[0], id: string): readonly number[] | undefined =>
    montaje(estado).solidos.find((solido) => solido.id === id)?.en;

  test('antes de cargar, cada página está encima del trozo del archivo del que sale', () => {
    const nada = { cargadas: 0, cerrada: false };
    expect(sitio(nada, 'pagina-3')?.[0]).toBe(sitio(nada, 'pagina-2')?.[0]);
    expect(sitio(INICIAL, 'pagina-3')?.[0]).toBeGreaterThan(sitio(INICIAL, 'pagina-2')?.[0] ?? 0);
  });

  test('cargar una no mueve las demás', () => {
    const antes = montaje({ cargadas: 1, cerrada: false }).solidos;
    const despues = montaje({ cargadas: 2, cerrada: false }).solidos;
    const movidos = despues.filter(
      ({ id, en }) => JSON.stringify(antes.find((solido) => solido.id === id)?.en) !== JSON.stringify(en),
    );
    expect(movidos.length).toBeGreaterThan(0);
    expect(movidos.every(({ id }) => id.startsWith('pagina-1'))).toBe(true);
  });

  test('las etiquetas de los permisos no se pisan, ni antes de cargar', () => {
    const etiquetas = montaje({ cargadas: 0, cerrada: false }).solidos.filter(({ id }) =>
      id.endsWith('permisos'),
    );
    const separadas = etiquetas.every(({ id, en: [x, , z] }) =>
      etiquetas.every(
        (otra) => otra.id === id || Math.abs(otra.en[0] - x) >= 3.4 || Math.abs(otra.en[2] - z) >= 1.3,
      ),
    );
    expect(separadas).toBe(true);
  });

  test('los identificadores no se repiten', () => {
    const ids = montaje(INICIAL).solidos.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('cerrar las tablas cambia los permisos de una sola página', () => {
    const letras = (cerrada: boolean): readonly string[] =>
      montaje({ cargadas: 5, cerrada }).solidos.flatMap((solido) =>
        (solido.impresos ?? []).map(({ texto }) => texto),
      );
    expect(letras(false)).toEqual(['r--', 'r-x', 'r--', 'rw-', 'rw-']);
    expect(letras(true)).toEqual(['r--', 'r-x', 'r--', 'r--', 'rw-']);
  });
});
