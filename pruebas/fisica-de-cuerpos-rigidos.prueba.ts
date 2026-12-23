/** Las copias que usan los programas del capítulo, y los números de su lámina de tres discos. */
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import lamina from '../contenido/laminas/lam-pila-de-contactos/lamina.ts';
import cuerpo from '../contenido/laminas/lam-estado-de-un-cuerpo-rigido/lamina.ts';

const leer = (ruta: string): Promise<string> => readFile(`ejemplos/${ruta}`, 'utf8');

it.each(['comun.hpp', 'rejilla.hpp'])('las cuerdas usan el mismo %s que las partículas', async (archivo) => {
  expect(await leer(`fisica-de-cuerpos-rigidos/cuerdas/${archivo}`)).toBe(
    await leer(`particulas/cpu/${archivo}`),
  );
});

it.each(['vueltas', 'caliente'])('la pila de «%s» es la de la torre', async (programa) => {
  expect(await leer(`fisica-de-cuerpos-rigidos/${programa}/pila.hpp`)).toBe(
    await leer('fisica-de-cuerpos-rigidos/torre/pila.hpp'),
  );
});

/** Los golpes se miden en pesos de un disco, y la velocidad, en lo que la gravedad quita en un paso. */
function vueltas(velocidad: number[], suma: number[], cuantas: number): void {
  for (let k = 0; k < cuantas; k += 1)
    for (const [i, v] of velocidad.entries()) {
      const debajo = i === 0 ? 0 : (velocidad[i - 1] ?? 0);
      const antes = suma[i] ?? 0;
      const ahora = Math.max(antes - (v - debajo) / (i === 0 ? 1 : 2), 0);
      suma[i] = ahora;
      velocidad[i] = v + ahora - antes;
      if (i > 0) velocidad[i - 1] = debajo - (ahora - antes);
    }
}

const cifra = (pieza: string): string =>
  lamina.piezas
    .find(({ id }) => id === pieza)
    ?.cifras?.map(({ valor }) => valor)
    .join() ?? '';

/** «1; 1,5 y 1,875»: como se escribe una lista en la que los números llevan coma. */
const lista = (numeros: readonly number[]): string =>
  numeros
    .map((n) => String(Math.round(n * 1000) / 1000).replace('.', ','))
    .join('; ')
    .replace(/; (?=[^;]*$)/u, ' y ');

describe('la lámina de tres discos', () => {
  const velocidad = [-1, -1, -1];
  const suma = [0, 0, 0];
  const tras = Array.from({ length: 3 }, () => {
    vueltas(velocidad, suma, 1);
    return { suma: [...suma], velocidad: [...velocidad] };
  });

  it.each([
    ['contacto-suelo', 0],
    ['contacto-medio', 1],
    ['contacto-arriba', 2],
  ])('lo que empuja %s en cada vuelta', (pieza, i) => {
    expect(cifra(pieza)).toBe(lista(tras.map((vuelta) => vuelta.suma[i] ?? 0)));
  });

  it('la velocidad que le queda al de arriba', () => {
    expect(cifra('disco-arriba')).toBe(lista(tras.map((vuelta) => -(vuelta.velocidad[2] ?? 0))));
  });

  it('lo guardado, y adónde llega el paso siguiente', () => {
    expect(cifra('lo-guardado')).toBe(lista(suma));
    const v = velocidad.map((x, i) => x - 1 + (suma[i] ?? 0) - (suma[i + 1] ?? 0));
    vueltas(v, suma, 3);
    expect(suma.map((x) => x.toFixed(2))).toEqual(['3.18', '2.13', '1.07']);
  });
});

it('la lámina del cuerpo pone los tamaños que escribe el programa', async () => {
  const salida = await leer('fisica-de-cuerpos-rigidos/cuerpo/resultados.json');
  const tamano = (pieza: string): string | undefined =>
    cuerpo.piezas.find(({ id }) => id === pieza)?.cifras?.[0]?.valor;
  expect(salida).toContain(`el estado ${tamano('estado')}, el cuerpo entero 116`);
  expect(tamano('cuerpo')).toBe('116 bytes');
});
