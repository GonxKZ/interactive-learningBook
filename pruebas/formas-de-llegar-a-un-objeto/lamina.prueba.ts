/** La lámina «Cinco hilos hacia la misma partícula» dice lo mismo que calcula el instrumento. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-cinco-formas-de-llegar/lamina.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import { anadir, empezar, llevaA } from '#dominio/instrumentos/ins-cinco-maneras-de-llegar/caja.ts';
import type { Manera } from '#dominio/instrumentos/ins-cinco-maneras-de-llegar/caja.ts';

const { mundo } = anadir(empezar('abcd', 4));

/** Las piezas a las que se llega desde una siguiendo los hilos que apuntan. */
function siguiendo(id: string): string {
  const siguiente = lamina.relaciones.find(({ tipo, desde }) => tipo === 'apunta' && desde === id);
  return siguiente === undefined ? id : siguiendo(siguiente.hacia);
}

describe('los datos de la lámina', () => {
  it('están completos y bien unidos', () => {
    expect(defectosDeAnatomia(lamina)).toEqual([]);
  });

  it.each<[string, Manera]>([
    ['direccion', 'direccion'],
    ['numero', 'puntero'],
    ['referencia', 'referencia'],
    ['indice', 'indice'],
    ['lugar', 'handle'],
  ])('el hilo de %s acaba donde dice el instrumento', (pieza, manera) => {
    const { clase } = llevaA(mundo, manera);
    expect(siguiendo(pieza)).toBe(clase === 'bien' ? 'particula' : 'copia-vieja');
  });

  it('lleva escritos los números de la caja', () => {
    const queEs = (id: string): string => lamina.piezas.find((una) => una.id === id)?.queEs ?? '';
    expect(queEs('direccion')).toContain(`0x${mundo.guardado.direccion.toString(16)}`);
    expect(queEs('fila')).toContain(
      `casilla ${String(mundo.tabla[2]?.posicion)}, generación ${String(mundo.tabla[2]?.generacion)}`,
    );
  });
});
