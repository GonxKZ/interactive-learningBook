/** Las líneas que dice la lámina de transponer por teselas, contadas con el motor de caché. */
import { describe, expect, it } from 'vitest';
import { crearCache, recorrer } from '#dominio/laboratorios/lab02/comun/cache.ts';
import type { Acceso, ConfiguracionDeCache } from '#dominio/laboratorios/lab02/comun/cache.ts';
import lamina from '../contenido/laminas/lam-transponer-por-teselas/lamina.ts';

const LADO = 16;
const BYTES = 4;
const POR_LINEA = 4;

const CACHE: ConfiguracionDeCache = {
  niveles: [
    {
      nombre: 'La caché',
      bytes: 16 * POR_LINEA * BYTES,
      vias: 4,
      bytesPorLinea: POR_LINEA * BYTES,
      reemplazo: 'lru',
      escritura: 'diferida',
      reservaEnEscritura: true,
    },
  ],
  semilla: 1,
  clasificar: false,
};

const desde = (principio: number, cuantos: number): readonly number[] =>
  Array.from({ length: cuantos }, (_, i) => principio + i);

function lineas(tesela: number, ancho: number): number {
  const comienzos = desde(0, LADO / tesela).map((i) => i * tesela);
  const accesos = comienzos.flatMap((i1) =>
    comienzos.flatMap((j1) =>
      desde(i1, tesela).flatMap((i) =>
        desde(j1, tesela).flatMap((j): readonly Acceso[] => [
          { tipo: 'lectura', direccion: (i * ancho + j) * BYTES, bytes: BYTES },
          { tipo: 'escritura', direccion: (LADO * ancho + j * ancho + i) * BYTES, bytes: BYTES },
        ]),
      ),
    ),
  );
  return recorrer(CACHE, crearCache(CACHE), accesos).estado.cuentas.lineasDeMemoria;
}

describe('transponer 16 por 16 con cuatro conjuntos de cuatro vías', () => {
  it.each([
    ['fila a fila', 16, 16, 320],
    ['con teselas', 4, 16, 176],
    ['con relleno', 16, 20, 293],
    ['con las dos cosas', 4, 20, 128],
  ] as const)('%s', (_, tesela, ancho, cuantas) => {
    expect(lineas(tesela, ancho)).toBe(cuantas);
    expect(JSON.stringify(lamina)).toContain(String(cuantas));
  });
});
