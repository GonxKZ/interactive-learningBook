/**
 * Lo que dicen las fichas de una página escrita, dónde está lo último que se escribió en ella y qué se ha
 * perdido, comparado con una cuenta que se lleva aparte a partir de los sucesos.
 */
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  configurar,
  motorDeReemplazo,
  POLITICAS,
  type AccionDeReemplazo,
  type EstadoDeReemplazo,
  type OpcionesDeReemplazo,
} from './motor.ts';

const { iniciar, reducir, siguiente, examinar } = motorDeReemplazo;

const cadena = (texto: string) =>
  texto.split(',').map((una) => ({ pagina: Number.parseInt(una, 10), escritura: una.endsWith('w') }));

/** Atiende las primeras `peticiones` de la lista. */
function tras(peticiones: number, opciones: Omit<OpcionesDeReemplazo, 'detalle'>): EstadoDeReemplazo {
  let estado = iniciar(configurar({ ...opciones, detalle: 'peticiones' }));
  for (let hechas = 0; hechas < peticiones; hechas += 1)
    ({ estado } = reducir(estado, { tipo: 'peticion-entera' }));
  return estado;
}
const ficha = (estado: EstadoDeReemplazo, id: string): string => {
  const vista = examinar(estado, id);
  return vista === null ? 'no existe' : `${vista.valor}. ${vista.explicacion}`;
};
const cuenta = (estado: EstadoDeReemplazo, nombre: string): string | undefined =>
  examinar(estado, 'cuentas')?.cifras?.find((cifra) => cifra.nombre === nombre)?.valor;

describe('la copia del disco dice dónde está lo escrito', () => {
  const unMarco = { politica: 'fifo', marcos: 1, escribirSucias: false } as const;

  it('mientras la página sigue en la memoria', () => {
    const guardando = tras(1, { politica: 'fifo', marcos: 1, peticiones: cadena('1w') });
    expect(ficha(guardando, 'disco/a-1')).toBe(
      'Le falta 1 escritura. Lo último que se ha escrito en la página solo está en el marco 0. Llegará aquí cuando la página salga de él.',
    );
    const sinGuardar = tras(2, { ...unMarco, peticiones: cadena('1w,1w') });
    expect(ficha(sinGuardar, 'disco/a-1')).toBe(
      'Le faltan 2 escrituras. Lo último que se ha escrito en la página solo está en el marco 0. Si la página sale de él, se perderá.',
    );
  });

  it('cuando la página ha salido sin guardarse', () => {
    expect(ficha(tras(3, { ...unMarco, peticiones: cadena('1w,1w,2') }), 'disco/a-1')).toBe(
      'Ha perdido 2 escrituras. La página salió de la memoria sin guardarse. Si se vuelve a pedir, llegará esta copia vieja.',
    );
  });

  it('cuando ha vuelto, vieja y limpia, no dice que lo escrito siga en la memoria', () => {
    const vuelta = tras(3, { ...unMarco, peticiones: cadena('1w,2,1') });
    expect(ficha(vuelta, 'disco/a-1')).toBe(
      'Ha perdido 1 escritura. La página salió de la memoria sin guardarse. Lo que hay ahora en el marco 0 es otra vez esta copia vieja.',
    );
  });

  it('cuando ha vuelto y se ha escrito de nuevo, cuenta las dos cosas', () => {
    const otraVez = tras(5, { ...unMarco, peticiones: cadena('1w,1w,2,1w,1w') });
    expect(ficha(otraVez, 'disco/a-1')).toBe(
      'Ha perdido 2 escrituras, le faltan 2 escrituras. La página salió de la memoria sin guardarse. Después volvió y se ha escrito otra vez en ella. Lo último que se ha escrito en la página solo está en el marco 0. Si la página sale de él, se perderá.',
    );
    expect(cuenta(otraVez, 'Escrituras perdidas')).toBe('2');
  });

  it('si el disco no tenía nada, no habla de ninguna copia vieja', () => {
    const deCeros = { politica: 'lru', marcos: 1, primeraVez: 'ceros' } as const;
    const escrita = tras(1, { ...deCeros, peticiones: cadena('1w') });
    expect(ficha(escrita, 'disco/a-1')).toBe(
      'Sin copia. El disco no guarda nada de esta página. Lo que se ha escrito en ella solo está en el marco 0. Llegará aquí cuando la página salga de él.',
    );
    expect(ficha(escrita, 'memoria/marco-0/bit-de-modificada')).toBe(
      '1. Alguien ha escrito en la página desde que llegó. El disco no guarda nada de ella, así que habrá que escribirla en él si sale.',
    );
    const perdida = { ...deCeros, escribirSucias: false, peticiones: cadena('1w,2,1') };
    expect(ficha(tras(2, perdida), 'disco/a-1')).toBe(
      'Ha perdido 1 escritura. La página salió de la memoria sin guardarse, y el disco no guarda nada de ella. Si se vuelve a pedir, un marco se llenará de ceros.',
    );
    expect(ficha(tras(3, perdida), 'disco/a-1')).toBe(
      'Ha perdido 1 escritura. La página salió de la memoria sin guardarse, y el disco no guarda nada de ella. El marco 0 se ha vuelto a llenar de ceros.',
    );
    expect(ficha(tras(1, { ...deCeros, peticiones: cadena('1') }), 'disco/a-1')).toBe(
      'Sin copia. El disco no guarda nada de esta página. Mientras nadie escriba en ella no hace falta: basta con volver a llenar un marco de ceros.',
    );
  });

  it('el bit de modificada solo habla de una copia vieja si la hay', () => {
    const conDisco = tras(1, { politica: 'fifo', marcos: 1, peticiones: cadena('1w') });
    expect(ficha(conDisco, 'memoria/marco-0/bit-de-modificada')).toBe(
      '1. Alguien ha escrito en la página desde que llegó, así que el disco tiene una copia vieja.',
    );
  });

  it('el marco y su bit dicen lo mismo que la copia sobre lo que pasará al salir', () => {
    const conDisco = tras(1, { ...unMarco, peticiones: cadena('1w') });
    expect(ficha(conDisco, 'memoria/marco-0')).toContain(
      'Está sucia, y aquí las páginas salen sin guardarse: si sale, se pierde lo escrito.',
    );
    const deCeros = tras(1, { ...unMarco, primeraVez: 'ceros', peticiones: cadena('1w') });
    expect(ficha(deCeros, 'memoria/marco-0/bit-de-modificada')).toBe(
      '1. Alguien ha escrito en la página desde que llegó. El disco no guarda nada de ella, así que si sale se pierde lo escrito.',
    );
    const guardando = tras(1, { politica: 'fifo', marcos: 1, peticiones: cadena('1w') });
    expect(ficha(guardando, 'memoria/marco-0')).toContain(
      'Está sucia: si sale, antes hay que escribirla en el disco.',
    );
  });

  it('en la cuenta general se suman escrituras y no páginas', () => {
    const dos = tras(3, { ...unMarco, peticiones: cadena('1w,1w,2') });
    expect(cuenta(dos, 'Escrituras perdidas')).toBe('2');
  });
});

const accion: fc.Arbitrary<AccionDeReemplazo> = fc
  .oneof(
    { weight: 4, arbitrary: fc.constant({ tipo: 'siguiente' } as const) },
    {
      weight: 1,
      arbitrary: fc.record({
        tipo: fc.constant('pedir' as const),
        proceso: fc.constantFrom('A', 'B'),
        pagina: fc.integer({ min: 0, max: 4 }),
        escritura: fc.boolean(),
      }),
    },
    {
      weight: 1,
      arbitrary: fc.record({
        tipo: fc.constantFrom('suspender' as const, 'reanudar' as const),
        proceso: fc.constantFrom('A', 'B'),
      }),
    },
  )
  .map((una) => (una.tipo === 'siguiente' ? { tipo: 'peticion-entera' } : una));

const peticiones = fc.array(fc.record({ pagina: fc.integer({ min: 0, max: 4 }), escritura: fc.boolean() }), {
  maxLength: 12,
});

/** «le falta 1 escritura» → 1; si no lo dice, 0. */
const cifraDe = (valor: string, patron: RegExp): number => Number(patron.exec(valor)?.[1] ?? 0);

test.prop([
  fc.constantFrom(...POLITICAS),
  fc.integer({ min: 1, max: 4 }),
  fc.boolean(),
  fc.constantFrom('disco' as const, 'ceros' as const),
  peticiones,
  peticiones,
  fc.array(accion, { maxLength: 40 }),
])(
  'en cualquier momento, cada ficha dice cuántas escrituras se han perdido y cuántas solo están en la memoria',
  (politica, marcos, escribirSucias, primeraVez, deA, deB, acciones) => {
    const programas = [
      { proceso: 'A', peticiones: deA },
      { proceso: 'B', peticiones: deB },
    ];
    let estado = iniciar(
      configurar({
        politica,
        marcos,
        escribirSucias,
        primeraVez,
        programas,
        ventana: 3,
        detalle: 'peticiones',
      }),
    );
    /** Aparte: lo escrito en cada página desde que está en la memoria y lo que se ha perdido. */
    const pendientes = new Map<string, number>();
    const perdidas = new Map<string, number>();
    const clave = ({ proceso, pagina }: { readonly proceso: string; readonly pagina: number }) =>
      `disco/${proceso.toLowerCase()}-${pagina}`;
    const sumar = (cuentas: Map<string, number>, cual: string, cuanto: number) =>
      cuentas.set(cual, (cuentas.get(cual) ?? 0) + cuanto);

    for (const una of acciones) {
      const paso = reducir(estado, una);
      ({ estado } = paso);
      for (const suceso of paso.sucesos) {
        if (suceso.tipo === 'escrita-en-disco') pendientes.delete(clave(suceso.pagina));
        if (suceso.tipo === 'descartada' && suceso.como === 'perdiendo-lo-escrito') {
          sumar(perdidas, clave(suceso.pagina), pendientes.get(clave(suceso.pagina)) ?? 0);
          pendientes.delete(clave(suceso.pagina));
        }
        if ((suceso.tipo === 'acierto' || suceso.tipo === 'cargada') && suceso.escritura)
          sumar(pendientes, clave(suceso.pagina), 1);
      }
      for (const id of examinar(estado, 'disco')?.partes ?? []) {
        const vista = examinar(estado, id);
        const faltan = pendientes.get(id) ?? 0;
        const sinCopia = vista?.valor === 'Sin copia';
        expect([id, cifraDe(vista?.valor ?? '', /ha perdido (\d+)/iu)]).toEqual([id, perdidas.get(id) ?? 0]);
        if (!sinCopia) expect([id, cifraDe(vista?.valor ?? '', /faltan? (\d+)/iu)]).toEqual([id, faltan]);
        expect([id, vista?.explicacion.includes('solo está en el marco')]).toEqual([id, faltan > 0]);
      }
      const total = [...perdidas.values()].reduce((suma, cuantas) => suma + cuantas, 0);
      expect(estado.cuentas.escriturasPerdidas).toBe(total);
    }
  },
);

describe('la óptima y los procesos suspendidos', () => {
  const programas = [
    { proceso: 'A', peticiones: cadena('1,1') },
    { proceso: 'B', peticiones: cadena('2,3') },
  ];
  const suspendida = (marcos: number, peticionesAntes: number) => {
    let estado = tras(peticionesAntes, { politica: 'optima', marcos, programas });
    ({ estado } = reducir(estado, { tipo: 'suspender', proceso: 'A' }));
    return estado;
  };

  it('no dice que no se volverá a pedir una página que su proceso pedirá al reanudarse', () => {
    const estado = suspendida(1, 1);
    expect(examinar(estado, 'memoria/marco-0')?.cifras?.at(-1)?.valor).toBe('Cuando se reanude A');
    const { sucesos } = reducir(estado, { tipo: 'peticion-entera' });
    const textos = sucesos.map((suceso) => motorDeReemplazo.narrar(suceso).texto);
    expect(textos).toContain(
      'Sale la página 1 de A, del marco 0: no se volverá a pedir mientras A siga suspendido.',
    );
  });

  it('echa antes una que no se vuelve a pedir nunca', () => {
    const { sucesos } = reducir(suspendida(2, 2), { tipo: 'peticion-entera' });
    expect(sucesos.find(({ tipo }) => tipo === 'victima')).toMatchObject({
      motivo: 'no-vuelve',
      pagina: { proceso: 'B', pagina: 2 },
    });
  });

  it('si el proceso suspendido no la iba a pedir más, no espera a que se reanude', () => {
    let estado = tras(1, {
      politica: 'optima',
      marcos: 1,
      programas: [
        { proceso: 'A', peticiones: cadena('1,4') },
        { proceso: 'B', peticiones: cadena('2') },
      ],
    });
    ({ estado } = reducir(estado, { tipo: 'suspender', proceso: 'A' }));
    expect(examinar(estado, 'memoria/marco-0')?.cifras?.at(-1)?.valor).toBe('Nunca');
  });
});

it('sin nada que atender, siguiente es null y las fichas no se inventan peticiones', () => {
  const estado = iniciar(configurar({ politica: 'optima', marcos: 2, peticiones: [] }));
  expect(siguiente(estado)).toBeNull();
  expect(ficha(estado, 'proceso-a')).toBe('No tiene nada que pedir. Su programa no hace ninguna petición.');
});
