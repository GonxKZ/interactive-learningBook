import { describe, expect, it } from 'vitest';
import { escenas } from './escenas.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';
import { enumerar, numero } from './textos.ts';

const conEspaciosCorrientes = (texto: string): string => texto.replaceAll('\u202F', ' ');

/** Lo que se lee al dejar que la escena corra sola: cada orden, y debajo lo que ha pasado. */
function relato(id: string, otra = false): readonly string[] {
  const escena = escenas.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`No hay escena ${id}`);
  const comparada = 'comparar' in escena ? escena.comparar.configuracion : null;
  const configuracion: Configuracion = otra && comparada !== null ? comparada : escena.configuracion;
  const preparacion: readonly Accion[] = 'preparacion' in escena ? escena.preparacion : [];
  let estado: Estado = motor.iniciar(configuracion);
  for (const accion of preparacion) ({ estado } = motor.reducir(estado, accion));
  const lineas: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    lineas.push(`> ${motor.describir(accion, estado)}`);
    const { estado: nuevo, sucesos } = motor.reducir(estado, accion);
    lineas.push(...sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = nuevo;
  }
  return lineas.map(conEspaciosCorrientes);
}

const seLee = (configuracion: Configuracion, ...acciones: readonly Accion[]): string => {
  let estado = motor.iniciar(configuracion);
  let texto = '';
  for (const accion of acciones) {
    const { estado: nuevo, sucesos } = motor.reducir(estado, accion);
    texto = sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ');
    estado = nuevo;
  }
  return conEspaciosCorrientes(texto);
};

describe('los números', () => {
  it('llevan espacio fino a partir de cinco cifras', () => {
    expect([0, 999, 4096, 16384, 163840, 1048576].map(numero)).toEqual([
      '0',
      '999',
      '4096',
      '16\u202F384',
      '163\u202F840',
      '1\u202F048\u202F576',
    ]);
  });

  it('se enumeran como en una frase', () => {
    expect([enumerar([]), enumerar([7]), enumerar([7, 8]), enumerar([7, 8, 9])]).toEqual([
      '',
      '7',
      '7 y 8',
      '7, 8 y 9',
    ]);
  });
});

describe('lo que cuentan las escenas', () => {
  it('una suma por acceso, hasta la que se pasa', () => {
    const lineas = relato('una-suma-por-acceso');
    expect(lineas.slice(0, 6)).toEqual([
      '> El editor pide leer la dirección 100',
      'El editor quiere leer la dirección 100.',
      '> El procesador comprueba si puede',
      '100 es menor que el límite, 49 152, así que puede seguir.',
      '> El procesador hace la suma',
      '65 536 más 100 son 65 636.',
    ]);
    expect(lineas.slice(-4)).toEqual([
      '> El editor pide escribir en la dirección 49 252',
      'El editor quiere escribir en la dirección 49 252.',
      '> El procesador comprueba si puede',
      '49 252 no es menor que el límite, 49 152. El procesador lanza una excepción y avisa al sistema operativo.',
    ]);
  });

  it('sin límite, la suma cae en el vecino', () => {
    expect(relato('sin-limite', true).slice(-2)).toEqual([
      '> El procesador hace la suma',
      '65 536 más 49 252 son 114 788, y ahí está el reloj. El editor acaba de tocar memoria ajena.',
    ]);
  });

  it('la mudanza copia el programa y cambia su base', () => {
    expect(relato('mudarse').slice(6, 8)).toEqual([
      '> El sistema operativo muda el juego a otro hueco',
      'El juego se copia entero, 48 KiB, de los 160 a los 112 KiB. Cambia su base, y ninguna de sus direcciones.',
    ]);
  });

  it('con una sola base, cargar es un trozo grande', () => {
    const lineas = relato('sitio-que-nadie-usa');
    expect(lineas.slice(0, 5)).toEqual([
      '> El sistema operativo carga el editor',
      'El sistema operativo busca sitio para el editor, que pide 48 KiB seguidos.',
      '> El sistema operativo busca un hueco para el editor',
      'El editor queda entre los 64 y los 112 KiB, así que su base es 65 536.',
      'El editor ya está cargado. Tiene 48 KiB y usa 19.',
    ]);
    expect(lineas.at(-1)).toBe('El mapa pide 48 KiB y no queda ni un byte libre.');
  });

  it('con segmentos son tres trozos', () => {
    expect(relato('sitio-que-nadie-usa', true).slice(1, 9)).toEqual([
      'El sistema operativo busca sitio para el editor, que trae tres segmentos de 10, 6 y 3 KiB.',
      '> El sistema operativo busca un hueco para el editor',
      'El código del editor va de los 64 a los 74 KiB.',
      '> El sistema operativo busca un hueco para otro trozo del editor',
      'El montón del editor va de los 74 a los 80 KiB.',
      '> El sistema operativo busca un hueco para otro trozo del editor',
      'La pila del editor va de los 80 a los 83 KiB.',
      'El editor ya está cargado, con los 19 KiB que usa y nada más.',
    ]);
  });

  it('no cabe con segmentos y cabe con páginas', () => {
    expect(relato('no-cabe').slice(1, 2)).toEqual(['El editor termina y deja libres sus 15 KiB.']);
    expect(relato('no-cabe').at(-1)).toBe(
      'El dibujo no entra, porque el código pide 16 KiB seguidos y el hueco más grande mide 15 KiB, aunque entre todos los huecos hay 60 KiB libres.',
    );
    expect(relato('no-cabe', true).slice(-9)).toEqual([
      '> El sistema operativo carga el dibujo',
      'El sistema operativo busca sitio para el dibujo, que necesita 8 marcos.',
      '> El sistema operativo busca un hueco para el dibujo',
      'Las páginas 0, 1, 2 y 3, que son del código del dibujo, van a los marcos 16, 17, 18 y 19.',
      '> El sistema operativo busca un hueco para otro trozo del dibujo',
      'Las páginas 4, 5 y 6, que son del montón del dibujo, van a los marcos 30, 31 y 32.',
      '> El sistema operativo busca un hueco para otro trozo del dibujo',
      'La página 11, que es de la pila del dibujo, va al marco 33.',
      'El dibujo ya está cargado. Tiene 32 KiB y usa 29.',
    ]);
  });

  it('con páginas divide, busca la línea y cambia el número', () => {
    const lineas = relato('con-paginas');
    expect(lineas.slice(2, 8)).toEqual([
      '> El procesador mira a qué trozo va la dirección',
      'Al dividir 5000 entre 4096 sale 1 y sobran 904, así que es el byte 904 de la página 1.',
      '> El procesador comprueba si puede',
      'La línea 1 de la tabla tiene un marco y deja leer.',
      '> El procesador pone el marco delante',
      'El marco 17 empieza en 69 632. El byte 904 de ese marco es el 70 536.',
    ]);
    expect(lineas.at(-1)).toBe(
      'La línea 7 de la tabla del dibujo está vacía. El procesador lanza una excepción y avisa al sistema operativo.',
    );
  });
});

describe('lo que contesta a quien se equivoca o toca los bordes', () => {
  const EDITOR = { id: 'editor', codigo: 10, monton: 6, pila: 3 };
  const base: Configuracion = { esquema: 'entero', conLimite: true, programas: [EDITOR], guion: [] };
  const cargar: Accion = { tipo: 'cargar', programa: 'editor' };
  const seguir: Accion = { tipo: 'seguir' };
  const pide = (direccion: number, operacion: 'leer' | 'escribir' | 'ejecutar' = 'leer'): Accion => ({
    tipo: 'acceder',
    programa: 'editor',
    direccion,
    operacion,
  });
  const cargado = (esquema: Configuracion['esquema'], ...acciones: readonly Accion[]): string =>
    seLee(
      { ...base, esquema },
      cargar,
      seguir,
      ...(esquema === 'entero' ? [] : [seguir, seguir]),
      ...acciones,
    );

  it('dice qué falta', () => {
    expect(seLee(base, { tipo: 'cargar', programa: 'nadie' })).toBe(
      'No hay ningún programa que se llame «nadie».',
    );
    expect(cargado('entero', cargar)).toBe('El editor ya está en la memoria.');
    expect(seLee(base, pide(0))).toBe('El editor no está en la memoria. Cárgalo antes.');
    expect(cargado('entero', pide(70000))).toBe(
      'Las direcciones de esta máquina tienen 16 bits, de 0 a 65 535.',
    );
    expect(cargado('entero', pide(0), cargar)).toBe('Hay algo a medias. Deja que acabe.');
    expect(seLee(base, seguir)).toBe('No queda nada pendiente. Prueba con una orden tuya.');
    expect(cargado('entero', { tipo: 'compactar' })).toBe('No hay nada que juntar.');
    expect(cargado('paginas', { tipo: 'compactar' })).toBe(
      'Con páginas da igual que los huecos estén sueltos, así que no hay nada que juntar.',
    );
    expect(cargado('paginas', { tipo: 'mudar', programa: 'editor' })).toBe(
      'Solo se muda entero lo que tiene una sola base. Aquí cada trozo ya puede estar en un sitio distinto.',
    );
  });

  it.each([Number.NaN, Infinity, 1e300, -1, 0.5, 65536])('de %s no escribe un número imposible', (raro) => {
    expect(motor.describir(pide(raro), motor.iniciar(base))).toBe(
      'El editor pide una dirección que no existe',
    );
  });

  it('explica los segmentos con los bits de la dirección', () => {
    expect(cargado('segmentos', pide(16484), seguir)).toBe(
      'Los dos bits altos de 16 484 son `01`, que es el montón, y el resto dice que hay que entrar 100 bytes.',
    );
    expect(cargado('segmentos', pide(49151), seguir)).toBe(
      'Los dos bits altos de 49 151 son `10`, que es la pila, y la dirección queda 1 byte por debajo de su final.',
    );
    expect(cargado('segmentos', pide(49151), seguir, seguir, seguir)).toBe(
      'El segmento acaba en 84 992, y 1 menos son 84 991.',
    );
    expect(cargado('segmentos', pide(50000), seguir)).toBe(
      'Los dos bits altos de 50 000 son `11`, y ningún segmento tiene ese número.',
    );
    expect(cargado('segmentos', pide(50000), seguir, seguir)).toBe(
      'Ningún segmento cubre la dirección 50 000. El procesador lanza una excepción y avisa al sistema operativo.',
    );
    expect(cargado('segmentos', pide(12000), seguir, seguir)).toBe(
      '12 000 no es menor que el límite del segmento, 10 240. El procesador lanza una excepción y avisa al sistema operativo.',
    );
    expect(cargado('segmentos', pide(0, 'escribir'), seguir, seguir)).toBe(
      'Ese trozo no deja escribir. El procesador lanza una excepción y avisa al sistema operativo.',
    );
    expect(cargado('segmentos', pide(0, 'ejecutar'), seguir, seguir)).toBe(
      '0 es menor que el límite, 10 240, y el segmento deja ejecutar.',
    );
  });

  it('en el borde del límite dice lo que de verdad compara', () => {
    expect(cargado('segmentos', pide(10239), seguir, seguir)).toBe(
      '10 239 es menor que el límite, 10 240, y el segmento deja leer.',
    );
    expect(cargado('segmentos', pide(10240), seguir, seguir)).toContain(
      '10 240 no es menor que el límite del segmento, 10 240.',
    );
    expect(cargado('segmentos', pide(46080), seguir, seguir)).toBe(
      '3072 no pasa del límite, 3072, y el segmento deja leer.',
    );
    expect(cargado('segmentos', pide(46079), seguir, seguir)).toContain(
      '3073 se pasa del límite del segmento, 3072.',
    );
  });

  it('distingue una línea vacía de una página que no está en la tabla', () => {
    expect(cargado('paginas', pide(45055), seguir, seguir)).toContain(
      'La línea 10 de la tabla del editor está vacía.',
    );
    expect(cargado('paginas', pide(49152), seguir, seguir)).toContain(
      'La tabla del editor acaba en la línea 11, y la página 12 se sale de ella.',
    );
  });

  it('habla en singular de una sola cosa', () => {
    expect(cargado('paginas', pide(4097), seguir)).toContain('entre 4096 sale 1 y sobra 1,');
    expect(cargado('paginas', pide(0), seguir)).toContain('entre 4096 salen 0 y sobran 0,');
  });

  it('cuenta lo que cuesta juntar los huecos', () => {
    const dos: Configuracion = {
      ...base,
      esquema: 'segmentos',
      programas: [EDITOR, { id: 'reloj', codigo: 5, monton: 4, pila: 2 }],
    };
    const llenos: readonly Accion[] = [
      cargar,
      seguir,
      seguir,
      seguir,
      { tipo: 'cargar', programa: 'reloj' },
      seguir,
      seguir,
      seguir,
      { tipo: 'descargar', programa: 'editor' },
      { tipo: 'compactar' },
    ];
    expect(seLee(dos, ...llenos)).toBe(
      'El código del reloj baja de los 83 a los 64 KiB, y hay que copiar 5 KiB.',
    );
    expect(seLee(dos, ...llenos, seguir, seguir)).toBe(
      'La pila del reloj baja de los 92 a los 73 KiB, y hay que copiar 2 KiB. Los huecos se han juntado y quedan 181 KiB seguidos. Ha costado copiar 11 KiB.',
    );
  });
});

/** Para repartir hay 192 KiB, que son 48 marcos. Tres programas de 48 KiB dejan justo otros 48. */
describe('cuando no cabe', () => {
  type Medidas = readonly [codigo: number, monton: number, pila: number];
  const LLENO: Medidas = [16, 16, 16];

  /** Lo último que se lee al cargar uno detrás de otro los programas `p0`, `p1`… y hacer lo que venga después. */
  function alFinal(
    esquema: Configuracion['esquema'],
    medidas: readonly Medidas[],
    ...despues: Configuracion['guion']
  ): string {
    const programas = medidas.map(([codigo, monton, pila], i) => ({ id: `p${i}`, codigo, monton, pila }));
    const antes = despues.length === 0 ? programas : programas.slice(0, -1);
    const guion = [...antes.map(({ id }) => ({ tipo: 'cargar', programa: id }) as const), ...despues];
    let estado = motor.iniciar({ esquema, conLimite: true, programas, guion });
    let texto = '';
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      const { estado: nuevo, sucesos } = motor.reducir(estado, accion);
      texto = sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ');
      estado = nuevo;
    }
    return conEspaciosCorrientes(texto);
  }

  it.each([
    [[16, 16, 4], [4, 4, 8], 'El p4 necesita 4 marcos y solo quedan 3.'],
    [[16, 16, 12], [4, 4, 4], 'El p4 necesita 3 marcos y solo queda 1.'],
    [LLENO, [4, 4, 4], 'El p4 necesita 3 marcos y no queda ninguno.'],
  ] as const)('con páginas se sabe antes de poner ninguna: %o y %o', (cuarto, quinto, texto) => {
    expect(alFinal('paginas', [LLENO, LLENO, LLENO, cuarto, quinto])).toBe(texto);
  });

  it('con páginas entra aunque se gaste hasta el último marco', () => {
    expect(alFinal('paginas', [LLENO, LLENO, LLENO, [16, 16, 4], [4, 4, 4]])).toContain(
      'El p4 ya está cargado',
    );
  });

  it.each([
    [
      [16, 14, 1],
      [10, 6, 2],
      'El p4 no entra, porque la pila pide 2 KiB y solo queda 1 KiB libre. Se quita lo que ya se había puesto, y vuelven a quedar 17 KiB libres.',
    ],
    [
      [16, 14, 2],
      [10, 6, 2],
      'El p4 no entra, porque la pila pide 2 KiB y no queda ni un byte libre. Se quita lo que ya se había puesto, y vuelven a quedar 16 KiB libres.',
    ],
    [
      [16, 16, 15],
      [1, 1, 1],
      'El p4 no entra, porque el montón pide 1 KiB y no queda ni un byte libre. Se quita lo que ya se había puesto, y vuelve a quedar 1 KiB libre.',
    ],
    [[16, 16, 13], [16, 1, 1], 'El p4 no entra, porque el código pide 16 KiB y solo quedan 3 KiB libres.'],
  ] as const)('con segmentos cuenta la marcha atrás: %o y %o', (cuarto, quinto, texto) => {
    expect(alFinal('segmentos', [LLENO, LLENO, LLENO, cuarto, quinto])).toBe(texto);
  });

  it('también si lo que falla es que los huecos están sueltos', () => {
    const texto = alFinal(
      'segmentos',
      [LLENO, [5, 4, 2], LLENO, LLENO, [16, 16, 4], [8, 4, 1]],
      { tipo: 'descargar', programa: 'p1' },
      { tipo: 'cargar', programa: 'p5' },
    );
    expect(texto).toBe(
      'El p5 no entra, porque el montón pide 4 KiB seguidos y el hueco más grande mide 3 KiB, aunque entre todos los huecos hay 4 KiB libres. Se quita lo que ya se había puesto, y vuelven a quedar 12 KiB libres.',
    );
  });

  it('al juntar un solo KiB, también habla en singular', () => {
    const texto = alFinal(
      'segmentos',
      [[2, 1, 1], LLENO, LLENO, LLENO, [16, 16, 12], [1, 1, 1]],
      { tipo: 'descargar', programa: 'p0' },
      { tipo: 'cargar', programa: 'p5' },
      { tipo: 'compactar' },
    );
    expect(texto).toContain('Los huecos se han juntado y queda 1 KiB seguido. Ha costado copiar 188 KiB.');
  });
});
