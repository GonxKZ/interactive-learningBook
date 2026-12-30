import { describe, expect, it } from 'vitest';
import { camino, PASOS, REPOSO } from '#contenido/laminas/lam-caminos-de-un-byte/casos.ts';
import type { EstadoDeCaminos, Sitio } from '#contenido/laminas/lam-caminos-de-un-byte/casos.ts';
import lamina from '#contenido/laminas/lam-caminos-de-un-byte/lamina.ts';
import { montaje } from '#contenido/laminas/lam-caminos-de-un-byte/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';
import { encimadas, letrasQueSeSalen, piezasDibujadas } from './solidos.ts';

const estados = Object.entries(PASOS).flatMap(([recorrido, pasos]) =>
  pasos.map((estado: EstadoDeCaminos, paso) => ({ donde: `${recorrido}, paso ${String(paso + 1)}`, estado })),
);

const busca = (estado: EstadoDeCaminos, id: string): Solido | undefined =>
  montaje(estado).solidos.find((solido) => solido.id === id);

describe('el montaje de los caminos de un byte', () => {
  it.each(estados)('$donde: dibuja todas las piezas y ninguna otra', ({ estado }) => {
    const { solidos } = montaje(estado);
    expect([...piezasDibujadas(solidos)].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });

  it.each(estados)('$donde: no mete un sólido dentro de otro ni deja letras fuera', ({ estado }) => {
    const { solidos } = montaje(estado);
    expect(encimadas(solidos)).toEqual([]);
    expect(letrasQueSeSalen(solidos)).toEqual([]);
  });

  it('hay un estado por cada paso que cuenta la lámina', () => {
    expect(Object.fromEntries(Object.entries(PASOS).map(([id, pasos]) => [id, pasos.length]))).toEqual(
      Object.fromEntries(lamina.recorridos.map(({ id, pasos }) => [id, pasos.length])),
    );
  });

  it.each(estados)('$donde: el búfer tiene ocho líneas, y el anillo, ocho fichas', ({ estado }) => {
    expect(estado.bufer).toMatch(/^[-vn]{8}$/u);
    expect(estado.fichas).toMatch(/^[-lu]{8}$/u);
  });

  it('los viajes que se cuentan son las veces que una línea cruza hasta la memoria o desde ella', () => {
    const enLaMemoria = new Set<Sitio>(['bufer', 'pagina']);
    const mal = Object.entries(PASOS).flatMap(([recorrido, pasos]) => {
      let van = 0;
      return pasos.flatMap(({ rastros, dice }: EstadoDeCaminos, paso) => {
        van += rastros.filter(
          ({ clase, por }) => clase === 'dato' && por.some((sitio) => enLaMemoria.has(sitio)),
        ).length;
        const pone = [dice['controlador-de-memoria'], dice.memoria].find((uno = '') => uno !== '');
        const cuantos = pone === undefined ? null : Number.parseInt(pone, 10);
        return cuantos === null || cuantos === van
          ? []
          : [`${recorrido}, paso ${String(paso + 1)}: dice ${String(cuantos)} y van ${String(van)}`];
      });
    });
    expect(mal).toEqual([]);
    expect(PASOS['copiar-con-el-nucleo'].at(-1)?.dice.memoria).toBe('3 viajes');
    // El tercero es el de leer después lo copiado, que ya no está en ninguna caché.
    expect(PASOS['copiar-sin-cache'].at(-2)?.dice.memoria).toBe('2 viajes');
    expect(PASOS['copiar-sin-cache'].at(-1)?.dice['controlador-de-memoria']).toBe('3 viajes');
  });

  it('lo que entra de un dispositivo pasa por debajo del arco, y lo que sale de un núcleo, no', () => {
    expect(camino('dma-de-red', 'bufer')).toContain('iommu');
    expect(camino('enlace', 'pagina')).toContain('iommu');
    expect(camino('bufer', 'dma-de-red')).toContain('iommu');
    expect(camino('tarjeta-de-red', 'nucleo')).toContain('iommu');
    expect(camino('nucleo', 'registros')).not.toContain('iommu');
    expect(camino('nucleo', 'dma-de-gpu')).not.toContain('iommu');
    expect(camino('nucleo', 'bufer')).toEqual([
      'nucleo',
      'caches',
      'arriba',
      'compartida',
      'abajo',
      'controlador',
      'bufer',
    ]);
  });

  it('un rastro empieza y acaba en el borde de los carteles, y no debajo', () => {
    const debajo = estados.flatMap(({ donde, estado }) => {
      const { solidos } = montaje(estado);
      const carteles = solidos.flatMap((uno) =>
        uno.id.startsWith('linea/') && 'mide' in uno
          ? [{ id: uno.id, en: uno.en, mide: uno.mide, echado: uno.giro?.[0] ?? 0 }]
          : [],
      );
      const puntas = solidos.flatMap((uno) =>
        uno.id.startsWith('rastro/') && uno.forma === 'hilo' ? [uno.en, uno.hasta] : [],
      );
      return carteles.flatMap(({ id, en, mide, echado }) => {
        const [ancho, fondo] = [mide[0] / 2, (mide[2] / 2) * Math.cos((echado * Math.PI) / 180)];
        return puntas.some(([x, , z]) => Math.abs(x - en[0]) < ancho && Math.abs(z - en[2]) < fondo)
          ? [`${donde}: ${id}`]
          : [];
      });
    });
    expect(debajo).toEqual([]);
  });

  it('el nombre de una caché se calla si algo lo taparía a medias', () => {
    const seLee = (estado: EstadoDeCaminos, id: string): boolean =>
      (busca(estado, id)?.impresos ?? []).length > 0;
    const pasaPor = ({ lineas, rastros }: EstadoDeCaminos, sitio: Sitio): boolean =>
      lineas.some(({ en }) => en === sitio) || rastros.some(({ por }) => por.includes(sitio));
    const enL1 = estados.filter(({ estado }) => pasaPor(estado, 'caches'));
    expect(enL1.length).toBeGreaterThan(0);
    expect(enL1.filter(({ estado }) => seLee(estado, 'caches-propias/l1'))).toEqual([]);
    const enL2 = estados.filter(({ estado }) => pasaPor(estado, 'caches-al-lado'));
    expect(enL2.length).toBeGreaterThan(0);
    expect(enL2.filter(({ estado }) => seLee(estado, 'caches-propias/l2'))).toEqual([]);
    const libre = PASOS['copia-vieja'].at(3) ?? REPOSO;
    expect(seLee(libre, 'caches-propias/l1') && seLee(libre, 'caches-propias/l2')).toBe(true);
  });

  it('para llegar a los registros de la tarjeta no se pasa por encima de su motor', () => {
    const motor = busca(REPOSO, 'dma-de-red');
    if (motor === undefined || !('mide' in motor)) throw new Error('El motor de la tarjeta es un bloque');
    const [ancho, fondo] = [motor.mide[0] / 2, motor.mide[2] / 2];
    const { solidos } = montaje(PASOS['recibir-un-paquete'].at(2) ?? REPOSO);
    const tramos = solidos.flatMap((uno) =>
      uno.id.startsWith('rastro/') && uno.forma === 'hilo' ? [[uno.en, uno.hasta] as const] : [],
    );
    expect(tramos.length).toBeGreaterThan(5);
    const encima = tramos.filter(([a, b]) =>
      Array.from({ length: 21 }, (_, i) => i / 20).some(
        (t) =>
          Math.abs(a[0] + (b[0] - a[0]) * t - motor.en[0]) < ancho &&
          Math.abs(a[2] + (b[2] - a[2]) * t - motor.en[2]) < fondo,
      ),
    );
    expect(encima).toEqual([]);
  });

  it('una dirección que ya no está en la tabla se queda delante del arco, y la página, como estaba', () => {
    const queda = PASOS['direccion-equivocada'].at(2) ?? REPOSO;
    expect(queda.rastros.flatMap(({ por }) => por)).not.toContain('iommu');
    const letra = busca(queda, 'iommu/tabla')?.impresos?.map(({ texto }) => texto);
    expect(letra).toEqual(['8→12']);
    expect(PASOS['direccion-equivocada'].some(({ pisada }) => pisada)).toBe(false);
    expect(PASOS['sin-iommu'].some(({ pisada }) => pisada)).toBe(true);
  });

  it('el papel del aviso está en blanco hasta que la tarjeta lo manda', () => {
    const pone = (estado: EstadoDeCaminos): readonly string[] =>
      busca(estado, 'aviso')?.impresos?.map(({ texto }) => texto) ?? [];
    const enUnCaso = estados.filter(({ estado }) => estado.tema !== 'todo');
    const mandados = enUnCaso.filter(({ estado }) => estado.aviso === 'nucleo');
    expect(mandados.length).toBeGreaterThan(0);
    expect(mandados.filter(({ estado }) => !pone(estado).includes('ya está'))).toEqual([]);
    const sinMandar = enUnCaso.filter(({ estado }) => estado.aviso === 'tarjeta');
    expect(sinMandar.filter(({ estado }) => pone(estado).length > 0)).toEqual([]);
  });
});
