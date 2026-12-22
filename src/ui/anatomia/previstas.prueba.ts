import { readFile } from 'node:fs/promises';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { capitulo, volumen } from '#dominio/curriculo/_pruebas/plan.ts';
import { defectosAlNombrar, explicarDefectos } from './previstas.ts';
import { datosDeLamina } from './registro.ts';

vi.mock('node:fs/promises', () => ({ readFile: vi.fn() }));
afterEach(() => vi.mocked(readFile).mockReset());

const hecha: Lamina = datosDeLamina('lam-linea-de-cache');
const laminas = new Map([[hecha.id, hecha]]);
const plan = [
  volumen(1, capitulo('uno')),
  volumen(2, capitulo('dos'), capitulo('tres', { laminas: ['lam-puertas', 'lam-linea-de-cache'] })),
];
const nombrar = (etiqueta: Parameters<typeof defectosAlNombrar>[0]) =>
  defectosAlNombrar(etiqueta, laminas, plan);

describe('una lámina que nombra un capítulo', () => {
  it('vale si está hecha y si solo está en el plan', () => {
    expect(nombrar({ id: 'lam-linea-de-cache', pieza: 'indice', recorrido: 'acierto' })).toEqual([]);
    expect(nombrar({ id: 'lam-puertas', pieza: 'la-que-sea' })).toEqual([]);
  });

  it('es un error si no está en ningún sitio, y se propone la más parecida', () => {
    expect(nombrar({ id: 'lam-puerta' })).toEqual([
      {
        componente: 'Lamina',
        atributo: 'id',
        valor: 'lam-puerta',
        problema: 'no hay ninguna lámina «lam-puerta», ni hecha ni en el plan',
        esperado: 'Se esperaba el identificador de una lámina. El más parecido es «lam-puertas».',
      },
    ]);
  });

  it('dice las piezas y los recorridos que no tiene', () => {
    const defectos = nombrar({ id: 'lam-linea-de-cache', pieza: 'indize', recorrido: 'nada-que-ver' });
    expect(defectos.map(({ atributo, problema, esperado }) => [atributo, problema, esperado])).toEqual([
      [
        'pieza',
        '«lam-linea-de-cache» no tiene ninguna pieza «indize»',
        'Se esperaba una de sus piezas. El más parecido es «indice».',
      ],
      [
        'recorrido',
        '«lam-linea-de-cache» no tiene ningún recorrido «nada-que-ver»',
        'Se esperaba uno de sus recorridos.',
      ],
    ]);
  });
});

describe('dónde está el error', () => {
  const defectos = nombrar({ id: 'lam-nada' });
  const mensaje = '<Lamina id="lam-nada">: no hay ninguna lámina «lam-nada», ni hecha ni en el plan.';

  it('dice el archivo y la línea del capítulo', async () => {
    vi.mocked(readFile).mockResolvedValue('Hola\n\n<Lamina id="lam-otra" />\n<Lamina id="lam-nada" />\n');
    const explicado = await explicarDefectos(defectos, '/estratos/libro/tres/', plan);
    expect(explicado).toContain(`contenido/v2/tres.mdx:4: ${mensaje}`);
    expect(readFile).toHaveBeenCalledWith('contenido/v2/tres.mdx', 'utf8');
  });

  it('dice el archivo si no encuentra la etiqueta, y la dirección si no es un capítulo del plan', async () => {
    vi.mocked(readFile).mockRejectedValue(new Error('No existe'));
    expect(await explicarDefectos(defectos, '/libro/tres/', plan)).toContain(
      `contenido/v2/tres.mdx: ${mensaje}`,
    );
    expect(await explicarDefectos(defectos, '/libro/cuatro/', plan)).toContain(`/libro/cuatro/: ${mensaje}`);
    expect(await explicarDefectos(defectos, '/muestras/', plan)).toContain(`/muestras/: ${mensaje}`);
  });
});
