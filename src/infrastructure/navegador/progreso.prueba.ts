import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { modelo, operacionArbitraria, ordenar } from '#aplicacion/progreso/_pruebas/marcas.ts';
import type { ClaseDeMarca, Marca } from '#aplicacion/progreso/progreso.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import { abrirIndexedDB, almacenDeProgreso, crearAlmacenDelNavegador } from './progreso.ts';
import type { BaseDeMarcas } from './progreso.ts';

type Fallo = 'leer' | 'poner' | 'borrar' | 'vaciar';

/** Una base en memoria a la que se le puede pedir que falle en una operación. */
function baseDePrueba(iniciales: readonly unknown[] = []) {
  const filas = new Map<string, unknown>(iniciales.map((fila, i) => [`inicial-${i}`, fila]));
  const fallos = new Set<Fallo>();
  const clave = (clase: ClaseDeMarca, elemento: Elemento): string => JSON.stringify([clase, elemento]);
  const intentar = (operacion: Fallo): Promise<void> =>
    fallos.has(operacion)
      ? Promise.reject(new DOMException('No queda sitio', 'QuotaExceededError'))
      : Promise.resolve();
  const base: BaseDeMarcas = {
    leer: async () => {
      await intentar('leer');
      return [...filas.values()];
    },
    poner: async (marca: Marca) => {
      await intentar('poner');
      filas.set(clave(marca.clase, marca.elemento), marca);
    },
    borrar: async (clase, elemento) => {
      await intentar('borrar');
      filas.delete(clave(clase, elemento));
    },
    vaciar: async () => {
      await intentar('vaciar');
      filas.clear();
    },
  };
  return { base, fallos, filas };
}

const marca = (n: number): Marca => ({ clase: 'leido', elemento: `seccion:pila#s${n}`, cuando: n });

describe('almacén del navegador', () => {
  it('guarda en la base y lee de ella', async () => {
    const { base, filas } = baseDePrueba();
    const almacen = crearAlmacenDelNavegador(() => Promise.resolve(base));
    await almacen.guardar(marca(1));
    await almacen.guardar(marca(2));
    await almacen.quitar('leido', 'seccion:pila#s1');
    expect(await almacen.todas()).toEqual([marca(2)]);
    expect([...filas.values()]).toEqual([marca(2)]);
    expect(await almacen.persistente()).toBe(true);
    await almacen.vaciar();
    expect(filas.size).toBe(0);
  });

  it('abre la base una sola vez, y no antes de que se use', async () => {
    let aperturas = 0;
    const { base } = baseDePrueba();
    const almacen = crearAlmacenDelNavegador(() => {
      aperturas++;
      return Promise.resolve(base);
    });
    expect(aperturas).toBe(0);
    await Promise.all([almacen.todas(), almacen.guardar(marca(1)), almacen.todas()]);
    expect(aperturas).toBe(1);
  });

  it('descarta lo que la base devuelve y no es una marca', async () => {
    const { base } = baseDePrueba([marca(1), { clase: 'leido' }, 'basura', null]);
    const almacen = crearAlmacenDelNavegador(() => Promise.resolve(base));
    expect(await almacen.todas()).toEqual([marca(1)]);
  });

  it('si el navegador no deja abrir la base, sigue funcionando en memoria', async () => {
    const almacen = crearAlmacenDelNavegador(() =>
      Promise.reject(new DOMException('Bloqueado', 'SecurityError')),
    );
    await almacen.guardar(marca(1));
    await almacen.guardar(marca(2));
    await almacen.quitar('leido', 'seccion:pila#s2');
    expect(await almacen.todas()).toEqual([marca(1)]);
    expect(await almacen.persistente()).toBe(false);
    await almacen.vaciar();
    expect(await almacen.todas()).toEqual([]);
  });

  it.each<Exclude<Fallo, 'leer'>>(['poner', 'borrar', 'vaciar'])(
    'si falla «%s», se pasa a memoria con lo que ya había y no pierde el cambio',
    async (operacion) => {
      const { base, fallos } = baseDePrueba([marca(1), marca(2)]);
      const almacen = crearAlmacenDelNavegador(() => Promise.resolve(base));
      fallos.add(operacion);
      if (operacion === 'poner') await almacen.guardar(marca(3));
      if (operacion === 'borrar') await almacen.quitar('leido', 'seccion:pila#s2');
      if (operacion === 'vaciar') await almacen.vaciar();
      const esperado = { poner: [marca(1), marca(2), marca(3)], borrar: [marca(1)], vaciar: [] }[operacion];
      expect(ordenar(await almacen.todas())).toEqual(esperado);
      expect(await almacen.persistente()).toBe(false);
    },
  );

  it('si tampoco puede leer lo que había, empieza de cero en memoria', async () => {
    const { base, fallos } = baseDePrueba([marca(1)]);
    const almacen = crearAlmacenDelNavegador(() => Promise.resolve(base));
    fallos.add('leer');
    expect(await almacen.todas()).toEqual([]);
    await almacen.guardar(marca(2));
    expect(await almacen.todas()).toEqual([marca(2)]);
  });

  test.prop([fc.array(operacionArbitraria, { maxLength: 30 })])(
    'con una base que funciona, cualquier serie de operaciones deja lo mismo que el modelo',
    async (operaciones) => {
      const { base } = baseDePrueba();
      const almacen = crearAlmacenDelNavegador(() => Promise.resolve(base));
      for (const operacion of operaciones) {
        if (operacion.tipo === 'vaciar') await almacen.vaciar();
        else if (operacion.tipo === 'guardar') await almacen.guardar(operacion.marca);
        else await almacen.quitar(operacion.marca.clase, operacion.marca.elemento);
      }
      expect(ordenar(await almacen.todas())).toEqual(modelo(operaciones));
    },
  );

  test.prop([
    fc.array(operacionArbitraria, { maxLength: 30 }),
    fc.nat({ max: 30 }),
    fc.constantFrom<Fallo>('poner', 'borrar', 'vaciar'),
  ])(
    'aunque la base falle a mitad, el lector ve siempre lo que hizo',
    async (operaciones, desde, operacionQueFalla) => {
      const { base, fallos } = baseDePrueba();
      const almacen = crearAlmacenDelNavegador(() => Promise.resolve(base));
      for (const [i, operacion] of operaciones.entries()) {
        if (i === desde) fallos.add(operacionQueFalla);
        if (operacion.tipo === 'vaciar') await almacen.vaciar();
        else if (operacion.tipo === 'guardar') await almacen.guardar(operacion.marca);
        else await almacen.quitar(operacion.marca.clase, operacion.marca.elemento);
      }
      expect(ordenar(await almacen.todas())).toEqual(modelo(operaciones));
    },
  );
});

describe('IndexedDB', () => {
  it('donde no existe, como aquí en Node, abrir la base falla y el almacén único trabaja en memoria', async () => {
    await expect(abrirIndexedDB()).rejects.toThrow(/IndexedDB/u);
    expect(await almacenDeProgreso.persistente()).toBe(false);
    await almacenDeProgreso.guardar(marca(9));
    expect(await almacenDeProgreso.todas()).toEqual([marca(9)]);
    await almacenDeProgreso.vaciar();
  });
});
