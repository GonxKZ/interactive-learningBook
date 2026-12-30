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
    sirve: () => deja,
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
function almacenQueSeCierra(
  disco: AlmacenDeProgreso,
  turnos: number,
  dura = true,
  completo = true,
): AlmacenQueDura {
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
    completo: () => enCola(() => Promise.resolve(completo)),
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
        // Como el de verdad: al abrirse toma lo que haya en el diario, que es también lo que se acaba de hacer.
        abrir: async () => {
          const almacen = almacenQueSeCierra(disco, turnos);
          await recuperar(almacen, diario);
          return almacen;
        },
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

  it('sabe si está todo, salvo que el navegador lo tenga todo cerrado y no haya nada que leer', async () => {
    const estaTodo = (completo: boolean, deja: boolean): Promise<boolean> =>
      crearAlmacenConDiario({
        diario: diarioDePrueba(deja).diario,
        abrir: () =>
          Promise.resolve(almacenQueSeCierra(crearAlmacenEnMemoria(), SIN_FIN, completo, completo)),
        alRato: Promise.resolve(),
        alPerderse: () => undefined,
      }).completo();
    expect(await estaTodo(true, true)).toBe(true);
    expect(await estaTodo(false, true)).toBe(false);
    expect(await estaTodo(false, false)).toBe(true);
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
      sirve: () => true,
      apuntar: () => true,
      tachar,
      pendientes: () => [...raros, MARCA],
      vaciar: () => undefined,
    });
    expect(tachar.mock.calls).toEqual([[MARCA]]);
    expect(await disco.todas()).toEqual([MARCA]);
  });

  const nota = (texto: string, cuando: number): Marca => ({
    clase: 'nota',
    elemento: 'ejercicio:pila',
    texto,
    cuando,
  });
  /** Una visita en la que el almacén no llega: se escribe esto, sin ver lo que hay en el disco. */
  async function visitaACiegas(diario: Diario, textos: readonly string[]): Promise<void> {
    const suplente = almacenQueSeCierra(crearAlmacenEnMemoria(), SIN_FIN, false, false);
    await recuperar(suplente, diario);
    const pagina = crearAlmacenConDiario({
      diario,
      abrir: () => Promise.resolve(suplente),
      alRato: Promise.resolve(),
      alPerderse: () => undefined,
    });
    await pagina.todas();
    for (const [i, texto] of textos.entries()) {
      if (texto === '') await pagina.quitar('nota', 'ejercicio:pila');
      else await pagina.guardar(nota(texto, 100 + i));
    }
  }
  const respuesta = async (disco: AlmacenDeProgreso): Promise<string | null> => {
    const suya = (await disco.todas()).find(({ clase }) => clase === 'nota');
    return suya?.clase === 'nota' ? suya.texto : null;
  };

  it('lo escrito sin poder leer lo de otros días se pone detrás, y no encima', async () => {
    const disco = crearAlmacenEnMemoria([nota('Lo de ayer', 1)]);
    const { diario, apuntes } = diarioDePrueba();
    await visitaACiegas(diario, ['h', 'hola']);
    // Otra visita igual sigue donde se quedó esta.
    await visitaACiegas(diario, ['hola y adiós']);
    await recuperar(almacenQueSeCierra(disco, SIN_FIN), diario);
    expect(await disco.todas()).toEqual([nota('Lo de ayer\n\nhola y adiós', 100)]);
    expect(apuntes.size).toBe(0);
  });

  it('vaciar una caja sin ver lo de otros días no lo borra', async () => {
    const disco = crearAlmacenEnMemoria([nota('Lo de ayer', 1)]);
    const { diario, apuntes } = diarioDePrueba();
    await visitaACiegas(diario, ['hola', '']);
    await recuperar(almacenQueSeCierra(disco, SIN_FIN), diario);
    expect(await respuesta(disco)).toBe('Lo de ayer');
    expect(apuntes.size).toBe(0);
  });

  it('si no había nada de otros días, queda lo escrito', async () => {
    const disco = crearAlmacenEnMemoria();
    const { diario } = diarioDePrueba();
    await visitaACiegas(diario, ['hola']);
    await recuperar(almacenQueSeCierra(disco, SIN_FIN), diario);
    expect(await disco.todas()).toEqual([nota('hola', 100)]);
  });

  test.prop([
    fc.array(fc.string({ maxLength: 12 }), { maxLength: 4 }),
    fc.array(fc.array(fc.string({ maxLength: 12 }), { maxLength: 4 }), { maxLength: 4 }),
  ])('ninguna visita a ciegas borra lo que se había escrito', async (deAntes, visitas) => {
    const antes = deAntes.join(' ').trim();
    const disco = crearAlmacenEnMemoria(antes === '' ? [] : [nota(antes, 1)]);
    const { diario } = diarioDePrueba();
    for (const textos of visitas) await visitaACiegas(diario, textos);
    await recuperar(almacenQueSeCierra(disco, SIN_FIN), diario);
    expect((await respuesta(disco)) ?? '').toContain(antes);
  });

  it('abre el almacén antes de mirar lo pendiente: otra pestaña puede haberlo pasado ya', async () => {
    const { diario } = diarioDePrueba();
    diario.apuntar(nota('vieja', 1));
    const disco = crearAlmacenEnMemoria();
    const lento: AlmacenQueDura = {
      ...almacenQueSeCierra(disco, SIN_FIN),
      persistente: async () => {
        // Mientras se abre, la otra pestaña pasa lo suyo.
        diario.tachar(nota('vieja', 1));
        await disco.guardar(nota('nueva', 2));
        return true;
      },
    };
    await recuperar(lento, diario);
    expect(await respuesta(disco)).toBe('nueva');
  });

  it('se para si ya no lo espera nadie', async () => {
    const { diario, apuntes } = diarioDePrueba();
    diario.apuntar(MARCA);
    const disco = crearAlmacenEnMemoria();
    await recuperar(almacenQueSeCierra(disco, SIN_FIN), diario, () => false);
    expect(await disco.todas()).toEqual([]);
    expect(apuntes.size).toBe(1);
  });
});
