import { describe, expect, it } from 'vitest';
import type { TipoDeValor } from '../comun/opcion.ts';
import type { Estado, Franja } from './estado.ts';
import { contarLineas, leerNumero } from './leer.ts';
import { bytesPedidos, cabe, octetosDeElemento, ordenDeCreacion } from './memoria.ts';
import { motor } from './motor.ts';
import type { Accion, Suceso } from './sucesos.ts';
import type { Configuracion, Lista, Numero } from './tipos.ts';

const JAVA: Lista = { lenguaje: 'java', guarda: 'cajas' };
const rust = (tipo: TipoDeValor): Lista => ({ lenguaje: 'rust', tipo });
const basica: Configuracion = {
  listas: [{ lenguaje: 'c' }, { lenguaje: 'cpp' }, JAVA, rust('i32')],
  numeros: [5, -7, 200, 1000],
  porPaso: 1,
  creados: 'en-orden',
  parejas: [],
};
const PASO: Accion = { tipo: 'paso' };

function seguir(configuracion: Configuracion, acciones: readonly Accion[]) {
  let estado = motor.iniciar(configuracion);
  let sucesos: readonly Suceso[] = [];
  for (const accion of acciones) ({ estado, sucesos } = motor.reducir(estado, accion));
  return { estado, sucesos, textos: sucesos.map((suceso) => motor.narrar(suceso).texto) };
}

function franja(estado: Estado, id: string): Franja {
  const una = estado.franjas.find((otra) => otra.id === id);
  if (una === undefined) throw new Error(`No hay ninguna franja ${id}`);
  return una;
}

const con = (lista: Lista, numeros: readonly Numero[]): Configuracion => ({
  ...basica,
  listas: [lista],
  numeros,
});

/** Los bytes del primer elemento de una lista de un solo tipo. */
function primero(lista: Lista, numero: Numero) {
  const [una] = motor.iniciar(con(lista, [numero])).franjas;
  return octetosDeElemento(lista, numero, una?.memoria.sitios[0] ?? null);
}

describe('lo que pide cada lista', () => {
  it('cuenta las cabeceras, los trozos de `malloc` y las cajas nuevas', () => {
    const estado = motor.iniciar(basica);
    const pedidos = Object.fromEntries(estado.franjas.map(({ id, memoria }) => [id, bytesPedidos(memoria)]));
    expect(pedidos).toEqual({
      // Cuatro direcciones en un trozo de 48 y cuatro trozos de 32.
      c: 48 + 4 * 32,
      cpp: 32,
      // El objeto, el arreglo con su cabecera y las dos cajas que no estaban hechas.
      java: 24 + 32 + 2 * 16,
      rust: 32,
    });
  });

  it('un `int[]` no tiene ni objeto ni cajas', () => {
    const [una] = motor.iniciar(con({ lenguaje: 'java', guarda: 'valores' }, [1, 2, 3])).franjas;
    expect(una?.memoria).toMatchObject({ cabecera: null, suelto: null, aparte: 0 });
    expect(una && bytesPedidos(una.memoria)).toBe(32);
  });

  it('las referencias de Rust llevan a los bytes de otra lista, que no guarda los huecos', () => {
    const [una] = motor.iniciar(con(rust({ opcion: '&u8' }), [1, null, 3])).franjas;
    expect(una?.memoria.arreglo.bytesPorElemento).toBe(8);
    const [a, b, c] = una?.memoria.sitios ?? [];
    expect(b).toBeNull();
    expect((c ?? 0) - (a ?? 0)).toBe(1);
    const [vacia] = motor.iniciar(con(rust({ opcion: '&u8' }), [null, null])).franjas;
    expect([una?.memoria.aparte, vacia?.memoria.aparte]).toEqual([32, 0]);
  });
});

describe('las cajas de Java', () => {
  it('de −128 a 127 son siempre las mismas; las demás, una por puesto', () => {
    const [una] = motor.iniciar(con(JAVA, [-128, 127, 127, 128, 128, -129])).franjas;
    const [menor = 0, uno = 0, otro = 0, nueva = 0, segunda = 0, tercera = 0] = (
      una?.memoria.sitios ?? []
    ).map((sitio) => sitio ?? 0);
    expect(uno).toBe(otro);
    expect(uno - menor).toBe(255 * 16);
    expect([segunda - nueva, tercera - segunda]).toEqual([16, 16]);
  });

  it('se crean en el orden que se pida', () => {
    expect(ordenDeCreacion(4, 'en-orden')).toEqual([0, 1, 2, 3]);
    const revuelto = ordenDeCreacion(1000, 'desordenados');
    expect(revuelto.toSorted((uno, otro) => uno - otro)).toEqual(ordenDeCreacion(1000, 'en-orden'));
    expect(revuelto).not.toEqual(ordenDeCreacion(1000, 'en-orden'));
  });
});

describe('los bytes de un elemento', () => {
  it('en Java son la dirección partida por ocho', () => {
    const [una] = motor.iniciar(con(JAVA, [1000])).franjas;
    const guardado = primero(JAVA, 1000).reduceRight<number>((suma, octeto) => suma * 256 + (octeto ?? 0), 0);
    expect(guardado * 8).toBe(una?.memoria.sitios[0]);
  });

  it('en Rust llevan la marca delante solo si hace falta', () => {
    expect(primero(rust({ opcion: 'u32' }), 5)).toEqual([1, 0, 0, 0, 5, 0, 0, 0]);
    expect(primero(rust({ opcion: 'u32' }), null)).toEqual([0, 0, 0, 0, null, null, null, null]);
    expect(primero(rust({ opcion: 'bool' }), 1)).toEqual([1]);
    expect(primero(rust({ opcion: 'bool' }), null)).toEqual([2]);
    expect(primero(rust({ opcion: { opcion: 'u8' } }), 9)).toEqual([1, 9]);
    expect(primero(rust({ opcion: { opcion: 'u8' } }), null)).toEqual([2, null]);
    expect(primero(rust('f64'), 1)).toEqual([0, 0, 0, 0, 0, 0, 0xf0, 0x3f]);
  });

  it('dan el número al leerlos, también con signo', () => {
    const estado = motor.iniciar(basica);
    for (const una of estado.franjas) {
      expect(basica.numeros.map((_, puesto) => leerNumero(una, basica.numeros, puesto))).toEqual(
        basica.numeros,
      );
    }
  });
});

describe('las líneas de caché', () => {
  const muchos = Array.from({ length: 64 }, (_, puesto) => 1000 + puesto);

  it.each(['cpp', 'rust'] as const)('traen dieciséis enteros de una vez en la de %s', (lenguaje) => {
    const lista = lenguaje === 'cpp' ? { lenguaje } : rust('i32');
    const [una] = motor.iniciar(con(lista, muchos)).franjas;
    if (una === undefined) throw new Error('Falta la lista');
    // El array empieza al principio de una línea.
    expect([1, 16, 17, 32, 33, 64].map((leidos) => contarLineas(una.memoria, leidos).lineas)).toEqual([
      1, 1, 2, 2, 3, 4,
    ]);
    expect(contarLineas(una.memoria, 64)).toMatchObject({ delArreglo: 4, deLosSueltos: 0, saltos: 4 });
  });

  it('cambian muchas más veces si los números se crearon en otro orden', () => {
    const contar = (creados: Configuracion['creados']) => {
      const [c] = motor.iniciar({ ...con({ lenguaje: 'c' }, muchos), creados }).franjas;
      return c === undefined ? null : contarLineas(c.memoria, muchos.length);
    };
    const [seguidos, revueltos] = [contar('en-orden'), contar('desordenados')];
    expect(seguidos?.lineas).toBe(revueltos?.lineas);
    expect(seguidos?.saltos).toBe(33);
    expect(revueltos?.saltos).toBeGreaterThan(55);
  });

  it('no cuentan nada por un `None`, que no lleva a ningún sitio', () => {
    const [una] = motor.iniciar(con(rust({ opcion: '&u8' }), [null, 4])).franjas;
    expect(una && contarLineas(una.memoria, 1)).toEqual({
      delArreglo: 1,
      deLosSueltos: 0,
      lineas: 1,
      saltos: 0,
    });
  });
});

describe('sumar', () => {
  it('avanza todas las listas a la vez y acaba con el total', () => {
    const { estado, textos } = seguir({ ...basica, porPaso: 3 }, [PASO, PASO]);
    expect(estado.leidos).toBe(4);
    expect(estado.franjas.map(({ suma }) => suma)).toEqual([1198, 1198, 1198, 1198]);
    expect(textos).toEqual([
      'Se lee `lista[3]`, que vale 1000. Todo estaba ya en las líneas que se habían traído. La suma acaba en 1198.',
    ]);
    expect(seguir(basica, [PASO]).textos).toEqual([
      'Se lee `lista[0]`, que vale 5. Hay que traer 1 línea de 64 bytes en C++ y Rust; 2, en C y Java. La suma va por 5.',
    ]);
    expect(seguir(basica, [PASO, PASO, PASO]).textos).toEqual([
      'Se lee `lista[2]`, que vale 200. Hay que traer 1 línea de 64 bytes en C. En C++, Java y Rust ya estaba. La suma va por 198.',
    ]);
    expect(motor.siguiente(estado)).toBeNull();
    expect(motor.reducir(estado, PASO)).toEqual({ estado, sucesos: [{ tipo: 'acabado' }] });
  });

  it('puede ir de uno en uno', () => {
    const { estado } = seguir({ ...basica, porPaso: 3 }, [{ tipo: 'uno' }]);
    expect(estado.leidos).toBe(1);
  });
});

describe('comparar con `==`', () => {
  const parejas: Configuracion = {
    ...basica,
    numeros: [127, 127, 128, 128],
    porPaso: 4,
    parejas: [
      [0, 1],
      [2, 3],
    ],
  };

  it('compara direcciones en C y en Java, y números en C++ y en Rust', () => {
    const contestar = (uno: number, otro: number) => {
      const { sucesos } = seguir(parejas, [{ tipo: 'comparar', uno, otro }]);
      const [suceso] = sucesos;
      return suceso?.tipo === 'compara' ? suceso.igualdades.map(({ iguales }) => iguales) : null;
    };
    expect(contestar(0, 1)).toEqual([false, true, true, true]);
    expect(contestar(2, 3)).toEqual([false, true, false, true]);
    expect(contestar(1, 2)).toEqual([false, false, false, false]);
  });

  it('va después de la suma, una pareja por paso, y no se repite', () => {
    const { estado } = seguir(parejas, [PASO]);
    expect(motor.siguiente(estado)).toEqual({ tipo: 'comparar', uno: 0, otro: 1 });
    const { estado: comparada } = motor.reducir(estado, { tipo: 'comparar', uno: 0, otro: 1 });
    expect(motor.siguiente(comparada)).toEqual({ tipo: 'comparar', uno: 2, otro: 3 });
    const otraVez = motor.reducir(comparada, { tipo: 'comparar', uno: 0, otro: 1 });
    expect(otraVez.estado).toBe(comparada);
    expect(otraVez.sucesos).toMatchObject([{ tipo: 'compara', repetida: true }]);
  });
});

describe('cambiar un número', () => {
  it('crea las listas de nuevo y dice cuáles piden otra cantidad', () => {
    const { estado, textos } = seguir(basica, [PASO, { tipo: 'cambiar', puesto: 0, numero: 300 }]);
    expect(estado.leidos).toBe(0);
    expect(franja(estado, 'java').suma).toBe(0);
    expect(textos).toEqual([
      'Se crean otra vez las listas con 300 en `lista[0]`, donde había 5. Java pasa de pedir 88 bytes a pedir 104.',
    ]);
  });

  it('se niega si no cabe en alguna lista o si el puesto no existe', () => {
    const estado = motor.iniciar({ ...basica, listas: [rust('i32'), rust('u8')], numeros: [1] });
    const negar = (puesto: number, numero: Numero) => {
      const transicion = motor.reducir(estado, { tipo: 'cambiar', puesto, numero });
      expect(transicion.estado).toBe(estado);
      return transicion.sucesos.map((suceso) => motor.narrar(suceso).texto);
    };
    expect(negar(0, 256)).toEqual(['El 256 no cabe en un `Vec<u8>`.']);
    expect(negar(0, null)).toEqual(['Un `Vec<i32>` no puede tener un puesto sin número.']);
    expect(negar(3, 1)).toEqual(['No hay ningún puesto 3: la lista va del 0 al 0.']);
    expect(negar(0, 1)).toEqual(['En `lista[0]` ya había 1.']);
  });
});

describe('qué números admite cada lista', () => {
  it.each<[Lista, number, number]>([
    [{ lenguaje: 'c' }, -(2 ** 31), 2 ** 31 - 1],
    [{ lenguaje: 'cpp' }, -(2 ** 31), 2 ** 31 - 1],
    [JAVA, -(2 ** 31), 2 ** 31 - 1],
    [rust('u8'), 0, 255],
    [rust('&u8'), 0, 255],
    [rust('bool'), 0, 1],
    [rust('u32'), 0, 2 ** 32 - 1],
    [rust('NonZeroU32'), 1, 2 ** 32 - 1],
    [rust('u64'), 0, Number.MAX_SAFE_INTEGER],
    [rust('char'), 0, 0x10ffff],
  ])('%j va de %i a %i', (lista, menor, mayor) => {
    expect([cabe(lista, menor), cabe(lista, mayor)]).toEqual([true, true]);
    expect([cabe(lista, menor - 1), cabe(lista, mayor + 1)]).toEqual([false, false]);
    expect([cabe(lista, null), cabe(lista, 0.5)]).toEqual([false, false]);
  });

  it('un `char` no admite los códigos que no son caracteres', () => {
    expect([0xd7ff, 0xd800, 0xdfff, 0xe000].map((codigo) => cabe(rust('char'), codigo))).toEqual([
      true,
      false,
      false,
      true,
    ]);
  });

  it('solo un `Option` puede quedarse sin número', () => {
    expect(cabe(rust({ opcion: 'u8' }), null)).toBe(true);
    expect(cabe(rust({ opcion: 'u8' }), 256)).toBe(false);
  });
});

describe('una configuración imposible', () => {
  it('se arregla con lo más parecido que cabe', () => {
    expect(motor.iniciar({ ...basica, numeros: [], porPaso: 0 }).configuracion).toMatchObject({
      numeros: [1],
      porPaso: 1,
    });
    expect(motor.iniciar({ ...basica, numeros: [null, 3], porPaso: 9 }).configuracion).toMatchObject({
      numeros: [1, 3],
      porPaso: 2,
    });
    const muchos = Array.from({ length: 1200 }, () => 3);
    expect(motor.iniciar({ ...basica, numeros: muchos }).configuracion.numeros).toHaveLength(1000);
  });
});

describe('lo que se dice antes de cada acción', () => {
  const decir = (accion: Accion, antes: readonly Accion[] = [], cambios: Partial<Configuracion> = {}) =>
    motor.describir(accion, seguir({ ...basica, ...cambios }, antes).estado);
  const UNO: Accion = { tipo: 'uno' };

  it('nombra los números que se van a sumar, sin pasarse del último', () => {
    expect(decir(PASO)).toBe('Se suma `lista[0]`');
    expect(decir(PASO, [], { porPaso: 3 })).toBe('Se suman los números de `lista[0]` a `lista[2]`');
    expect(decir(PASO, [UNO, UNO], { porPaso: 3 })).toBe('Se suman los números de `lista[2]` a `lista[3]`');
    expect(decir(PASO, [PASO], { porPaso: 3 })).toBe('Se suma `lista[3]`');
    expect(decir(UNO, [UNO], { porPaso: 3 })).toBe('Se suma `lista[1]`');
  });

  it('cuando están todos sumados, dice si queda algo por comparar', () => {
    for (const accion of [PASO, UNO]) {
      expect(decir(accion, [PASO], { porPaso: 4 })).toBe('No queda nada que sumar');
      expect(decir(accion, [PASO], { porPaso: 4, parejas: [[0, 1]] })).toBe('La suma ya ha acabado');
    }
  });

  it('dice qué se compara y qué se cambia, y si el puesto no está en la lista', () => {
    expect(decir({ tipo: 'comparar', uno: 0, otro: 3 })).toBe('Se compara `lista[0]` con `lista[3]`');
    for (const [uno, otro] of [
      [0, 4],
      [4, 0],
    ] as const) {
      expect(decir({ tipo: 'comparar', uno, otro })).toBe('Se compara un puesto que no está en la lista');
    }
    expect(decir({ tipo: 'cambiar', puesto: 3, numero: 7 })).toBe(
      'Se crean otra vez las listas con 7 en `lista[3]`',
    );
    expect(decir({ tipo: 'cambiar', puesto: 4, numero: 7 })).toBe(
      'Se cambia un puesto que no está en la lista',
    );
  });
});
