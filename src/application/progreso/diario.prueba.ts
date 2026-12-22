import { fc, test } from '@fast-check/vitest';
import { describe, expect, it, vi } from 'vitest';
import { marcaArbitraria, modelo, ordenar } from './_pruebas/marcas.ts';
import { crearAlmacenConDiario } from './diario.ts';
import type { AlmacenQueDura, Apunte, Diario } from './diario.ts';
import { crearAlmacenEnMemoria } from './memoria.ts';
import type { AlmacenDeProgreso, Marca } from './progreso.ts';
import { recuperar } from './recuperar.ts';

/** Un diario que sobrevive a la página, como `localStorage`. */
function diarioDePrueba(deja = true) {
  const apuntes = new Map<string, unknown>();
  const clave = ({ clase, elemento }: Apunte): string => `${clase} ${elemento}`;
  const diario: Diario = {
    apuntar: (apunte) => {
      if (deja) apuntes.set(clave(apunte), structuredClone(apunte));
      return deja;
    },
    tachar: (apunte) => {
      if (JSON.stringify(apuntes.get(clave(apunte))) === JSON.stringify(apunte))
        apuntes.delete(clave(apunte));
    },
    pendientes: () => [...apuntes.values()],
    vaciar: () => {
      apuntes.clear();
    },
  };
  return { diario, apuntes };
}

/** Lo que hay en disco, visto desde una página que se cierra después de `turnos` operaciones. */
function almacenQueSeCierra(disco: AlmacenDeProgreso, turnos: number, dura = true): AlmacenQueDura {
  let quedan = turnos;
  let ultima: Promise<unknown> = Promise.resolve();
  const enCola = <T>(operacion: () => Promise<T>): Promise<T> => {
    const turno = ultima.then(() => (quedan-- > 0 ? operacion() : new Promise<T>(() => undefined)));
    ultima = turno;
    return turno;
  };
  return {
    todas: () => enCola(() => disco.todas()),
    guardar: (marca) => enCola(() => disco.guardar(marca)),
    quitar: (clase, elemento) => enCola(() => disco.quitar(clase, elemento)),
    vaciar: () => enCola(() => disco.vaciar()),
    persistente: () => enCola(() => Promise.resolve(dura)),
  };
}

const pasarTurnos = (): Promise<void> => new Promise((listo) => setTimeout(listo));
const SIN_FIN = Number.POSITIVE_INFINITY;
const MARCA: Marca = { clase: 'marcador', elemento: 'termino:pila', cuando: 1 };
const operaciones = fc.array(
  fc.record({ tipo: fc.constantFrom('guardar', 'quitar'), marca: marcaArbitraria }),
  { maxLength: 12 },
);

describe('almacén con diario', () => {
  test.prop([operaciones, fc.nat({ max: 30 })])(
    'se cierre cuando se cierre la página, en la siguiente está todo lo que se hizo',
    async (hechas, turnos) => {
      const disco = crearAlmacenEnMemoria();
      const { diario, apuntes } = diarioDePrueba();
      const pagina = crearAlmacenConDiario({
        diario,
        abrir: () => Promise.resolve(almacenQueSeCierra(disco, turnos)),
        alRato: Promise.resolve(),
        alPerderse: () => undefined,
      });
      for (const { tipo, marca } of hechas) {
        if (tipo === 'guardar') void pagina.guardar(marca);
        else void pagina.quitar(marca.clase, marca.elemento);
      }
      await pasarTurnos();

      await recuperar(almacenQueSeCierra(disco, SIN_FIN), diario);
      expect(ordenar(await disco.todas())).toEqual(modelo(hechas));
      expect(apuntes.size).toBe(0);
    },
  );

  it('apunta antes de tener el almacén, y no lo pide hasta que hay algo que guardar', async () => {
    const { diario, apuntes } = diarioDePrueba();
    const disco = crearAlmacenEnMemoria();
    const abrir = vi.fn(() => Promise.resolve(almacenQueSeCierra(disco, SIN_FIN)));
    let descansar: () => void = () => undefined;
    const alRato = new Promise<void>((listo) => {
      descansar = listo;
    });
    const almacen = crearAlmacenConDiario({ diario, abrir, alRato, alPerderse: () => undefined });
    const leidas = almacen.todas();
    await pasarTurnos();
    expect(abrir).not.toHaveBeenCalled();

    const guardado = almacen.guardar(MARCA);
    expect([...apuntes.values()]).toEqual([MARCA]);
    await guardado;
    expect(apuntes.size).toBe(0);
    descansar();
    expect(await leidas).toEqual([MARCA]);
    expect(abrir).toHaveBeenCalledOnce();
  });

  it('avisa solo de lo que no queda guardado en ningún sitio', async () => {
    const perdidas = async (dura: boolean, deja: boolean): Promise<number> => {
      const alPerderse = vi.fn();
      const { diario } = diarioDePrueba(deja);
      const almacen = crearAlmacenConDiario({
        diario,
        abrir: () => Promise.resolve(almacenQueSeCierra(crearAlmacenEnMemoria(), SIN_FIN, dura)),
        alRato: Promise.resolve(),
        alPerderse,
      });
      await almacen.guardar(MARCA);
      expect(await almacen.todas()).toEqual([MARCA]);
      // Borrar algo que no se guardó no es perderlo.
      await almacen.quitar(MARCA.clase, MARCA.elemento);
      return alPerderse.mock.calls.length;
    };
    expect(await perdidas(true, true)).toBe(0);
    expect(await perdidas(true, false)).toBe(0);
    expect(await perdidas(false, true)).toBe(0);
    expect(await perdidas(false, false)).toBe(1);
  });

  it('lo que no dura en el almacén se queda en el diario', async () => {
    const { diario, apuntes } = diarioDePrueba();
    const almacen = crearAlmacenConDiario({
      diario,
      abrir: () => Promise.resolve(almacenQueSeCierra(crearAlmacenEnMemoria(), SIN_FIN, false)),
      alRato: Promise.resolve(),
      alPerderse: () => undefined,
    });
    await almacen.guardar(MARCA);
    expect([...apuntes.values()]).toEqual([MARCA]);
    await recuperar(almacenQueSeCierra(crearAlmacenEnMemoria(), SIN_FIN, false), diario);
    expect([...apuntes.values()]).toEqual([MARCA]);
  });

  it('vaciar borra también lo apuntado', async () => {
    const { diario, apuntes } = diarioDePrueba();
    diario.apuntar(MARCA);
    const disco = crearAlmacenEnMemoria([MARCA]);
    const almacen = crearAlmacenConDiario({
      diario,
      abrir: () => Promise.resolve(almacenQueSeCierra(disco, SIN_FIN)),
      alRato: Promise.resolve(),
      alPerderse: () => undefined,
    });
    await almacen.vaciar();
    expect(apuntes.size).toBe(0);
    expect(await disco.todas()).toEqual([]);
  });
});

describe('recuperar', () => {
  it('no toca lo que no entiende: puede ser de una versión más nueva del libro', async () => {
    const raros = [null, 7, 'texto', { clase: 'otra', elemento: 'termino:pila', cuando: 1 }];
    const tachar = vi.fn();
    const disco = crearAlmacenEnMemoria();
    await recuperar(almacenQueSeCierra(disco, SIN_FIN), {
      apuntar: () => true,
      tachar,
      pendientes: () => [...raros, MARCA],
      vaciar: () => undefined,
    });
    expect(tachar.mock.calls).toEqual([[MARCA]]);
    expect(await disco.todas()).toEqual([MARCA]);
  });
});
