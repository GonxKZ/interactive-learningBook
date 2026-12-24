import { describe, expect, it } from 'vitest';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-arbol-van-emde-boas/estado.ts';
import { mesaDelArbolDeVanEmdeBoas } from '#dominio/instrumentos/ins-arbol-van-emde-boas/instrumento.ts';
import { ajustes, leerNumeros } from './ajustes.ts';
import { grupos, loQueSale, mitades, numeros, puestos, saltos } from './geometria.ts';
import { accionesDelLector, viajes } from './movimiento.ts';

const { motor } = mesaDelArbolDeVanEmdeBoas;

function pasos(configuracion: Configuracion, cuantos: number): Estado {
  let estado = motor.iniciar(configuracion);
  for (let paso = 0; paso < cuantos; paso += 1) estado = motor.reducir(estado, { tipo: 'seguir' }).estado;
  return estado;
}

const DEL_CUATRO: Configuracion = { forma: 'arbol', numeros: [2, 3, 4, 14], x: 4 };
const cuales = (estado: Estado, como: string) =>
  numeros(estado).flatMap((uno) => (uno.como === como ? [uno.numero] : []));

describe('los números en sus columnas', () => {
  it('el menor de todos se queda arriba, y los demás están en su grupo', () => {
    const estado = pasos(DEL_CUATRO, 0);
    expect(cuales(estado, 'arriba')).toEqual([2]);
    expect(cuales(estado, 'esta')).toEqual([3, 4, 14]);
    expect(grupos(estado).map(({ conAlgo }) => conAlgo)).toEqual([true, true, false, true]);
    expect(grupos(estado).map((grupo) => grupo.numeros.map(({ numero }) => numero))).toEqual([
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [8, 9, 10, 11],
      [12, 13, 14, 15],
    ]);
  });

  it('lo que se pinta en cada grupo es lo que dice el motor de su pieza', () => {
    for (const guardados of [[], [7], [0, 1, 2, 3], [5, 9, 10, 15], [2, 3, 4, 14]]) {
      const estado = pasos({ forma: 'arbol', numeros: guardados, x: 3 }, 0);
      for (const { id, numeros: suyos } of grupos(estado)) {
        const pintados = suyos.flatMap(({ como, numero }) => (como === 'esta' ? [numero] : []));
        const dicho = motor.examinar(estado, id)?.valor.match(/\d+/gu)?.map(Number) ?? [];
        expect(pintados).toEqual(dicho);
      }
    }
  });

  it('en el array no hay nadie arriba', () => {
    expect(cuales(pasos({ ...DEL_CUATRO, forma: 'array' }, 0), 'esta')).toEqual([2, 3, 4, 14]);
  });

  it('la mitad de la izquierda es la columna y la de la derecha, la fila', () => {
    expect(mitades(4)).toEqual(['01', '00']);
    expect(mitades(14)).toEqual(['11', '10']);
  });
});

describe('por dónde pasa', () => {
  it('detrás del 4 se pasa por la raíz y por el resumen, y no por ningún grupo', () => {
    const estado = pasos(DEL_CUATRO, 9);
    expect(puestos(estado, 'raiz')).toEqual([1]);
    expect(puestos(estado, 'resumen')).toEqual([2, 3]);
    expect(grupos(estado).flatMap(({ id }) => puestos(estado, id))).toEqual([]);
    expect(grupos(estado).map(({ elegido }) => elegido)).toEqual([false, false, false, true]);
  });

  it('detrás del 9, por su grupo, y el resumen no elige nada', () => {
    const estado = pasos({ forma: 'arbol', numeros: [1, 2, 8, 9, 11, 14], x: 9 }, 9);
    expect(puestos(estado, 'grupo-2')).toEqual([2, 3]);
    expect(puestos(estado, 'resumen')).toEqual([]);
    expect(grupos(estado).some(({ elegido }) => elegido)).toBe(false);
  });

  it('lo que sale no se enseña hasta el final', () => {
    expect(loQueSale(pasos(DEL_CUATRO, 2))).toBeNull();
    expect(loQueSale(pasos(DEL_CUATRO, 3))).toBe(14);
  });

  it('en el array se salta de casilla en casilla desde la de x', () => {
    expect(saltos(pasos({ ...DEL_CUATRO, forma: 'array' }, 3))).toEqual([
      [4, 5],
      [5, 6],
      [6, 7],
    ]);
    expect(saltos(pasos({ ...DEL_CUATRO, forma: 'array' }, 0))).toEqual([]);
  });
});

describe('lo que se mueve y los botones', () => {
  const viaje = (configuracion: Configuracion, paso: number) =>
    viajes({ anterior: pasos(configuracion, paso - 1), estado: pasos(configuracion, paso) });

  it('al resumen baja la mitad izquierda, y al grupo, la derecha', () => {
    expect(viaje(DEL_CUATRO, 2)).toEqual([{ desde: 'raiz', hacia: 'resumen', que: '01' }]);
    expect(viaje({ forma: 'arbol', numeros: [1, 8, 9, 11, 14], x: 9 }, 2)).toEqual([
      { desde: 'raiz', hacia: 'grupo-2', que: '01' },
    ]);
  });

  it('en el primer paso, en los árboles de un bit y en el array no baja nada', () => {
    expect(viaje(DEL_CUATRO, 1)).toEqual([]);
    expect(viaje(DEL_CUATRO, 3)).toEqual([]);
    expect(viaje({ ...DEL_CUATRO, forma: 'array' }, 2)).toEqual([]);
  });

  it('se puede seguir desde el que sale, y meter o sacar el de la búsqueda', () => {
    expect(accionesDelLector(pasos(DEL_CUATRO, 0))).toEqual([{ tipo: 'sacar', x: 4 }]);
    expect(accionesDelLector(pasos(DEL_CUATRO, 3))).toEqual([
      { tipo: 'buscar', x: 14 },
      { tipo: 'sacar', x: 4 },
    ]);
    expect(accionesDelLector(pasos({ forma: 'arbol', numeros: [], x: 4 }, 3))).toEqual([
      { tipo: 'meter', x: 4 },
    ]);
  });
});

it('los números se escriben de cualquier manera, y cada ajuste lee lo que pone', () => {
  expect(leerNumeros(' 3, 5 3\n12 ')).toEqual([3, 5, 12]);
  expect(leerNumeros('16')).toEqual({ error: '«16» no es un número del 0 al 15.' });
  expect(leerNumeros('-1')).toHaveProperty('error');
  for (const ajuste of ajustes) {
    if (ajuste.clase === 'texto') {
      expect(ajuste.leer(DEL_CUATRO)).toBe('2 3 4 14');
      expect(ajuste.poner(DEL_CUATRO, '7')).toEqual({ ...DEL_CUATRO, numeros: [7] });
      expect(ajuste.poner(DEL_CUATRO, 'siete')).toHaveProperty('error');
    }
    if (ajuste.clase === 'numero') expect(ajuste.leer(ajuste.poner(DEL_CUATRO, 9))).toBe(9);
    if (ajuste.clase === 'elegir')
      for (const { valor } of ajuste.opciones)
        expect(ajuste.leer(ajuste.poner(DEL_CUATRO, valor))).toBe(valor);
  }
});
