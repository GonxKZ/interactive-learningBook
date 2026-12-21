import { describe, expect, it } from 'vitest';
import { copiarTexto, leerPalabra, leerTexto, liberar, montonVacio, octetosDe, pedir } from './glibc.ts';
import type { Monton, Resultado } from './glibc.ts';

/** El arranque de un proceso sin aleatorización de direcciones, y una clave como las que saca glibc. */
const ENTORNO = { base: 0x555555559000, clave: 0x9d5a3c71e8b2460fn };

function bien(resultado: Resultado): Monton {
  if (resultado.fin !== null) throw new Error(`el asignador paró: ${JSON.stringify(resultado.fin)}`);
  return resultado.monton;
}

/** Pide varios bloques seguidos y dice dónde ha quedado cada uno. */
function pedirVarios(
  monton: Monton,
  ...tamanos: readonly number[]
): { monton: Monton; en: readonly number[] } {
  const en: number[] = [];
  let actual = monton;
  for (const bytes of tamanos) {
    const resultado = pedir(actual, bytes);
    actual = bien(resultado);
    en.push(resultado.direccion ?? -1);
  }
  return { monton: actual, en };
}

const cabecera = (monton: Monton, direccion: number): bigint => leerPalabra(monton, direccion - 8);

/** El programa del club: dos bloques de 24 y un apodo que se copia en el primero. */
function guardarApodo(apodo: string): Resultado {
  const { monton, en } = pedirVarios(montonVacio(ENTORNO), 24, 24);
  const [enApodo = 0, enLema = 0] = en;
  const escrito = copiarTexto(monton, enApodo, apodo, 1);
  const sinLema = liberar(copiarTexto(escrito, enLema, 'Siempre a tope', 2), enLema);
  return sinLema.fin === null ? liberar(sinLema.monton, enApodo) : sinLema;
}

describe('pedir memoria', () => {
  it('reparte la cima de abajo arriba, en bloques de 32 bytes para peticiones de hasta 24', () => {
    expect(pedirVarios(montonVacio(ENTORNO), 24, 1, 25, 40).en).toEqual([0x10, 0x30, 0x50, 0x80]);
  });

  it('escribe delante de cada bloque su tamaño, con la marca de que el anterior está ocupado', () => {
    const { monton, en } = pedirVarios(montonVacio(ENTORNO), 24, 25);
    expect(en.map((direccion) => cabecera(monton, direccion))).toEqual([0x21n, 0x31n]);
  });

  it('deja en la cabecera de la cima lo que queda por repartir de los 132 KiB del principio', () => {
    const { monton } = pedirVarios(montonVacio(ENTORNO), 24);
    expect(monton.cima).toBe(0x20);
    expect(leerPalabra(monton, 0x28)).toBe(0x20fe1n);
  });

  it('aborta si alguien ha pisado el tamaño de la cima', () => {
    const { monton, en } = pedirVarios(montonVacio(ENTORNO), 24);
    const pisado = copiarTexto(monton, en[0] ?? 0, 'La Reina de los Siete Mares', 1);
    expect(pedir(pisado, 100).fin).toEqual({ clase: 'aborta', mensaje: 'malloc(): corrupted top size' });
  });

  it('sigue si el tamaño pisado de la cima todavía parece posible', () => {
    const { monton, en } = pedirVarios(montonVacio(ENTORNO), 24);
    const pisado = copiarTexto(monton, en[0] ?? 0, 'Reinas de los Siete Mares', 1);
    expect(leerPalabra(pisado, 0x28)).toBe(0x20073n);
    expect(pedir(pisado, 100).direccion).toBe(0x30);
  });

  it('no sabe seguir cuando la cima se queda pequeña', () => {
    const { monton, en } = pedirVarios(montonVacio(ENTORNO), 24);
    const [a = 0] = en;
    const pisado = copiarTexto(copiarTexto(monton, a, 'x'.repeat(26), 1), a, `${'x'.repeat(24)}a`, 2);
    expect(leerPalabra(pisado, 0x28)).toBe(0x61n);
    expect(pedir(pisado, 100).fin?.clase).toBe('fuera-del-modelo');
  });
});

describe('liberar memoria', () => {
  it('no hace nada con un puntero nulo', () => {
    const { monton } = pedirVarios(montonVacio(ENTORNO), 24);
    expect(liberar(monton, null)).toEqual({ monton, direccion: null, fin: null, hechos: [] });
  });

  it('entrega primero lo último que se liberó de ese tamaño', () => {
    const { monton, en } = pedirVarios(montonVacio(ENTORNO), 24, 24, 24);
    const [a = 0, b = 0] = en;
    const libres = bien(liberar(bien(liberar(monton, a)), b));
    expect(pedirVarios(libres, 24, 10, 24).en.slice(0, 2)).toEqual([b, a]);
  });

  it('no mezcla tamaños distintos en la misma lista', () => {
    const { monton, en } = pedirVarios(montonVacio(ENTORNO), 24, 40);
    const libre = bien(liberar(monton, en[0] ?? 0));
    expect(pedirVarios(libre, 40).en).not.toContain(en[0]);
    expect(pedirVarios(libre, 24).en).toEqual([en[0]]);
  });

  it('guarda en el bloque el enlace cifrado con su dirección y, detrás, la clave', () => {
    const { monton, en } = pedirVarios(montonVacio(ENTORNO), 24, 24);
    const [a = 0, b = 0] = en;
    const unLibre = bien(liberar(monton, a));
    expect(leerPalabra(unLibre, a)).toBe(0x555555559n);
    expect(leerPalabra(unLibre, a + 8)).toBe(ENTORNO.clave);
    const dosLibres = bien(liberar(unLibre, b));
    expect(leerPalabra(dosLibres, b)).toBe(0x555555559n ^ 0x555555559010n);
  });

  it('borra la clave al entregar el bloque, y deja el resto como estaba', () => {
    const { monton, en } = pedirVarios(montonVacio(ENTORNO), 40);
    const [a = 0] = en;
    const escrito = copiarTexto(monton, a, 'usuario: ana, clave: abracadabra', 1);
    const otraVez = pedir(bien(liberar(escrito, a)), 40);
    expect(otraVez.direccion).toBe(a);
    expect(leerPalabra(bien(otraVez), a + 8)).toBe(0n);
    expect(leerTexto(bien(otraVez), a + 16)).toEqual({ bytes: octetosDe('ave: abracadabra').slice(0, -1) });
  });

  it('coloca su tabla de listas en el montón la primera vez que hace falta', () => {
    const { monton, en } = pedirVarios(montonVacio(ENTORNO), 24);
    expect(monton.listas).toBeNull();
    const libre = bien(liberar(monton, en[0] ?? 0));
    expect(libre.listas).toBe(0x30);
    expect(cabecera(libre, 0x30)).toBe(0x301n);
    expect(libre.cima).toBe(0x320);
  });
});

describe('los finales del programa del club', () => {
  it.each([
    ['Rey de los Siete Mares', null],
    ['Reina de los Siete Mares', 'free(): invalid size'],
    ['Reinas de los Siete Mares', null],
    ['La Reina de los Siete Mares', 'munmap_chunk(): invalid pointer'],
    ['Reina de los Siete Mares!', null],
    ['Reina de los Siete Mares!!', 'double free or corruption (!prev)'],
    ['a'.repeat(31), 'double free or corruption (out)'],
    ['b'.repeat(31), 'munmap_chunk(): invalid pointer'],
  ])('«%s» acaba con %s', (apodo, mensaje) => {
    expect(guardarApodo(apodo).fin).toEqual(mensaje === null ? null : { clase: 'aborta', mensaje });
  });

  it('con treinta y una letras d busca una arena donde no hay memoria', () => {
    expect(guardarApodo('d'.repeat(31)).fin).toEqual({ clase: 'senal', senal: 'SIGSEGV' });
  });

  it('con 25 letras archiva el lema entre los bloques de 112 bytes', () => {
    const { monton, fin } = guardarApodo('Reinas de los Siete Mares');
    expect(fin).toBeNull();
    expect(pedir(monton, 100).direccion).toBe(0x30);
  });
});

describe('liberar dos veces', () => {
  it('se detecta si el bloque sigue libre y nadie ha escrito en él', () => {
    const { monton, en } = pedirVarios(montonVacio(ENTORNO), 24);
    const libre = bien(liberar(monton, en[0] ?? 0));
    expect(liberar(libre, en[0] ?? 0).fin).toEqual({
      clase: 'aborta',
      mensaje: 'free(): double free detected in tcache 2',
    });
  });

  it('se detecta también con otros bloques libres delante en la lista', () => {
    const { monton, en } = pedirVarios(montonVacio(ENTORNO), 24, 24);
    const [a = 0, b = 0] = en;
    const libres = bien(liberar(bien(liberar(monton, a)), b));
    expect(liberar(libres, a).fin?.clase).toBe('aborta');
  });

  it('no se detecta si alguien ha escrito encima de la clave, y dos malloc dan la misma dirección', () => {
    const { monton, en } = pedirVarios(montonVacio(ENTORNO), 24);
    const [a = 0] = en;
    const escrito = copiarTexto(bien(liberar(monton, a)), a, 'comprar pan', 1);
    const dosVeces = bien(liberar(escrito, a));
    expect(pedirVarios(dosVeces, 24, 24).en).toEqual([a, a]);
  });

  it('no se confunde con unos datos que coinciden con la clave', () => {
    const { monton, en } = pedirVarios(montonVacio({ ...ENTORNO, clave: 0x6162636465666768n }), 24);
    const [a = 0] = en;
    const parecido = copiarTexto(monton, a + 8, 'hgfedcba', 1);
    expect(liberar(parecido, a).fin).toBeNull();
  });
});

describe('direcciones que no son de nadie', () => {
  it('rechaza una que no es múltiplo de 16', () => {
    const { monton, en } = pedirVarios(montonVacio(ENTORNO), 24);
    expect(liberar(monton, (en[0] ?? 0) + 1).fin).toEqual({
      clase: 'aborta',
      mensaje: 'free(): invalid pointer',
    });
  });
});
