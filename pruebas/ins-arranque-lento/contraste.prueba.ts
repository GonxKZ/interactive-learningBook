/** Los momentos en que llega cada cosa, contra los que imprime `cuenta.py`, y las distancias, contra la tabla del capítulo. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import {
  IDA_Y_VUELTA,
  INICIALES,
  LUGARES,
  rafagasDe,
  segmentosDe,
  tardaEn,
  tramosDe,
} from '#dominio/instrumentos/ins-arranque-lento/rafagas.ts';
import { NOMBRE_DE_LUGAR } from '#dominio/instrumentos/ins-arranque-lento/instrumento.ts';

const RESULTADOS = readFileSync('ejemplos/pila-de-red/cuenta/resultados.json', 'utf8').replaceAll(
  '\\n',
  '\n',
);
const CAPITULO = readFileSync('contenido/v7/pila-de-red.mdx', 'utf8');
const LONDRES = { lugar: 'londres', archivo: 'sesenta-y-cuatro-kb' } as const;

it('64 KB por una conexión nueva: cada momento es el del programa', () => {
  const [, suya = ''] = /64 KB, conexión nueva\n((?: +\d+ ms .*\n)+)/u.exec(RESULTADOS) ?? [];
  const impresos = [...suya.matchAll(/(\d+) ms {2}(.*)\n/gu)].map(([, ms, que = '']) => ({
    ms: Number(ms),
    que,
  }));
  const [abre, responde] = tramosDe({ ...LONDRES, inicial: 10 });
  expect(impresos.find(({ que }) => que === 'TCP está abierto')?.ms).toBe(abre?.hasta);
  expect(impresos.find(({ que }) => que === 'la respuesta está hecha')?.ms).toBe(responde?.hasta);
  expect(impresos.filter(({ que }) => que.startsWith('llegan'))).toEqual(
    rafagasDe({ ...LONDRES, inicial: 10 }).map(({ hasta, lleva, faltan }) => ({
      ms: hasta,
      que: `llegan ${lleva} segmentos y faltan ${faltan}`,
    })),
  );
});

it.each(INICIALES)('empezando con %i segmentos tarda lo mismo que en el programa', (inicial) => {
  const [, ms] = new RegExp(`empezando con +${inicial} segmentos, (\\d+) ms`, 'u').exec(RESULTADOS) ?? [];
  expect(tardaEn({ ...LONDRES, inicial })).toBe(Number(ms));
});

it.each(LUGARES)('%s: la ida y vuelta es la de la tabla', (lugar) => {
  const fila = new RegExp(`\\*\\*${NOMBRE_DE_LUGAR[lugar]}\\*\\* \\|.*\\| (\\d+) ms \\|\\n`, 'u').exec(
    CAPITULO,
  );
  expect(IDA_Y_VUELTA[lugar]).toBe(Number(fila?.[1]));
});

it('los segmentos son los de la solución del ejercicio', () => {
  expect(CAPITULO).toContain(`Con 5 KB son ${segmentosDe('cinco-kb')} segmentos`);
  expect(CAPITULO).toContain(`Con 5 MB son ${segmentosDe('cinco-mb')} segmentos`);
  expect(CAPITULO).toContain(`Un archivo de 64 KB son ${segmentosDe('sesenta-y-cuatro-kb')} segmentos`);
});
