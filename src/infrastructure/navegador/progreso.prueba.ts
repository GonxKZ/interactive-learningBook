import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { modelo, operacionArbitraria, ordenar } from '#aplicacion/progreso/_pruebas/marcas.ts';
import type { Operacion } from '#aplicacion/progreso/_pruebas/marcas.ts';
import type { AlmacenDeProgreso, ClaseDeMarca, Marca } from '#aplicacion/progreso/progreso.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import { abrirIndexedDB, almacenDeProgreso, crearAlmacenDelNavegador } from './progreso.ts';
import type { BaseDeMarcas } from './progreso.ts';

type Fallo = 'leer' | 'poner' | 'borrar' | 'vaciar';

/** Deja pasar unos turnos, como el tiempo que tarda el disco. */
async function esperar(turnos: number): Promise<void> {
  for (let i = 0; i < turnos; i++) await Promise.resolve();
}

/**
 * Una base en memoria a la que se le puede pedir que falle en una operación. `demoras` dice cuántos
 * turnos tarda cada operación en hacerse o en fallar, por orden de llegada.
 */
function baseDePrueba(iniciales: readonly unknown[] = [], demoras: readonly number[] = []) {
  const filas = new Map<string, unknown>(iniciales.map((fila, i) => [`inicial-${i}`, fila]));
  const fallos = new Set<Fallo>();
  let lecturas = 0;
  let llegadas = 0;
  const clave = (clase: ClaseDeMarca, elemento: Elemento): string => JSON.stringify([clase, elemento]);
  const intentar = async (operacion: Fallo): Promise<void> => {
    await esperar(demoras[llegadas++] ?? 0);
    if (fallos.has(operacion)) throw new DOMException('No queda sitio', 'QuotaExceededError');
  };
  const base: BaseDeMarcas = {
    leer: async () => {
      lecturas++;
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
  return { base, fallos, filas, lecturas: () => lecturas };
}

const marca = (n: number): Marca => ({ clase: 'leido', elemento: `seccion:pila#s${n}`, cuando: n });

function aplicar(almacen: AlmacenDeProgreso, operacion: Operacion): Promise<void> {
  if (operacion.tipo === 'vaciar') return almacen.vaciar();
  if (operacion.tipo === 'guardar') return almacen.guardar(operacion.marca);
  return almacen.quitar(operacion.marca.clase, operacion.marca.elemento);
}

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
    expect(await almacen.completo()).toBe(true);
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
    // Puede haber algo en la base que no se ha podido leer.
    expect(await almacen.completo()).toBe(false);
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

  describe('si la base falla con varias operaciones en marcha', () => {
    const nota = (texto: string, cuando: number): Marca => ({
      clase: 'nota',
      elemento: 'termino:pila',
      texto,
      cuando,
    });

    it('rescata lo que había una sola vez y no vuelve a la nota de antes', async () => {
      const { base, fallos, lecturas } = baseDePrueba([nota('vieja', 1)], [5, 0, 30]);
      const almacen = crearAlmacenDelNavegador(() => Promise.resolve(base));
      fallos.add('poner');
      await Promise.all([almacen.guardar(nota('nueva', 2)), almacen.guardar(marca(1))]);
      expect(lecturas()).toBe(1);
      expect(ordenar(await almacen.todas())).toEqual(ordenar([nota('nueva', 2), marca(1)]));
    });

    it('no devuelve lo que se había quitado', async () => {
      const { base, fallos } = baseDePrueba([marca(1)], [5, 0, 30]);
      const almacen = crearAlmacenDelNavegador(() => Promise.resolve(base));
      fallos.add('borrar').add('poner');
      await Promise.all([almacen.quitar('leido', 'seccion:pila#s1'), almacen.guardar(marca(2))]);
      expect(await almacen.todas()).toEqual([marca(2)]);
    });

    it('no devuelve lo que se había vaciado', async () => {
      const { base, fallos } = baseDePrueba([marca(1)], [5, 0, 30]);
      const almacen = crearAlmacenDelNavegador(() => Promise.resolve(base));
      fallos.add('vaciar').add('poner');
      await Promise.all([almacen.vaciar(), almacen.guardar(marca(2))]);
      expect(await almacen.todas()).toEqual([marca(2)]);
    });

    it('conserva lo que la base llegó a guardar después de que fallara otra cosa', async () => {
      const { base, fallos } = baseDePrueba([marca(1)], [5, 30]);
      const almacen = crearAlmacenDelNavegador(() => Promise.resolve(base));
      fallos.add('borrar');
      await Promise.all([almacen.quitar('leido', 'seccion:pila#s1'), almacen.guardar(marca(2))]);
      expect(await almacen.todas()).toEqual([marca(2)]);
    });
  });

  test.prop([fc.array(operacionArbitraria, { maxLength: 30 })])(
    'con una base que funciona, cualquier serie de operaciones deja lo mismo que el modelo',
    async (operaciones) => {
      const { base } = baseDePrueba();
      const almacen = crearAlmacenDelNavegador(() => Promise.resolve(base));
      for (const operacion of operaciones) await aplicar(almacen, operacion);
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
        await aplicar(almacen, operacion);
      }
      expect(ordenar(await almacen.todas())).toEqual(modelo(operaciones));
    },
  );

  test.prop([
    fc.array(operacionArbitraria, { maxLength: 12 }),
    fc.array(fc.nat({ max: 12 }), { maxLength: 24 }),
    fc.subarray<Fallo>(['poner', 'borrar', 'vaciar']),
    fc.nat({ max: 80 }),
  ])(
    'pedidas todas a la vez, tarde lo que tarde cada una y falle cuando falle, valen en el orden en que se pidieron',
    async (operaciones, demoras, queFalla, cuando) => {
      const { base, fallos } = baseDePrueba([], demoras);
      const almacen = crearAlmacenDelNavegador(() => Promise.resolve(base));
      const pedidas = operaciones.map((operacion) => aplicar(almacen, operacion));
      const leidas = almacen.todas();
      await esperar(cuando);
      for (const operacion of queFalla) fallos.add(operacion);
      await Promise.all(pedidas);
      expect(ordenar(await leidas)).toEqual(modelo(operaciones));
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
