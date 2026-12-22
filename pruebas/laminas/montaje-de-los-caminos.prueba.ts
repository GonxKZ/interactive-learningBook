import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-caminos-de-un-byte/lamina.ts';
import { caminos, PASOS } from '#contenido/laminas/lam-caminos-de-un-byte/montaje.ts';
import { encimadas, letrasQueSeSalen, piezasDibujadas } from './solidos.ts';

const estados = Object.entries(PASOS).flatMap(([recorrido, pasos]) =>
  pasos.map((estado, paso) => ({ donde: `${recorrido}, paso ${String(paso + 1)}`, estado })),
);

describe('el montaje de los caminos de un byte', () => {
  it.each(estados)('$donde: dibuja todas las piezas y ninguna otra', ({ estado }) => {
    const { solidos } = caminos(estado);
    expect([...piezasDibujadas(solidos)].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });

  it.each(estados)('$donde: no mete un sólido dentro de otro ni deja letras fuera', ({ estado }) => {
    const { solidos } = caminos(estado);
    expect(encimadas(solidos)).toEqual([]);
    expect(letrasQueSeSalen(solidos)).toEqual([]);
  });

  it('hay un estado por cada paso que cuenta la lámina', () => {
    expect(Object.fromEntries(Object.entries(PASOS).map(([id, pasos]) => [id, pasos.length]))).toEqual(
      Object.fromEntries((lamina.recorridos ?? []).map(({ id, pasos }) => [id, pasos.length])),
    );
  });

  it('una dirección que la IOMMU no conoce se queda delante de ella', () => {
    const cruza = caminos(PASOS['recibir-un-paquete'][4]).solidos.find(({ id }) => id === 'linea');
    const seQueda = caminos(PASOS['direccion-equivocada'][2]).solidos.find(({ id }) => id === 'linea');
    const arco = caminos(PASOS['direccion-equivocada'][2]).solidos.find(({ id }) => id === 'iommu/dintel');
    expect(cruza?.en[0]).toBe(arco?.en[0]);
    expect(seQueda?.en[0]).toBeGreaterThan(arco?.en[0] ?? Infinity);
  });
});
