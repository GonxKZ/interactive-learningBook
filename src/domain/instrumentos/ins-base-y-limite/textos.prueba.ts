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

  it('con páginas divide, busca la entrada y cambia el número', () => {
    const lineas = relato('con-paginas');
    expect(lineas.slice(2, 8)).toEqual([
      '> El procesador mira a qué trozo va la dirección',
      'Al dividir 5000 entre 4096 salen 1 y sobran 904, así que es el byte 904 de la página 1.',
      '> El procesador comprueba si puede',
      'La entrada 1 de la tabla tiene un marco y deja leer.',
      '> El procesador hace la suma',
      'El marco 17 empieza en 69 632, y con 904 más se llega a 70 536.',
    ]);
    expect(lineas.at(-1)).toBe(
      'La entrada 7 de la tabla del dibujo está vacía. El procesador lanza una excepción y avisa al sistema operativo.',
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
    expect(cargado('paginas', { tipo: 'mudar', programa: 'editor' })).toBe(
      'Solo se muda entero lo que tiene una sola base. Aquí cada trozo ya puede estar en un sitio distinto.',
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
      '12 000 se pasa del límite del segmento, 10 240. El procesador lanza una excepción y avisa al sistema operativo.',
    );
    expect(cargado('segmentos', pide(0, 'escribir'), seguir, seguir)).toBe(
      'Ese trozo no deja escribir. El procesador lanza una excepción y avisa al sistema operativo.',
    );
    expect(cargado('segmentos', pide(0, 'ejecutar'), seguir, seguir)).toBe(
      '0 no pasa del límite, 10 240, y el segmento deja ejecutar.',
    );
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
    expect(seLee(dos, ...llenos, seguir, seguir, seguir)).toBe(
      'Los huecos se han juntado y quedan 181 KiB seguidos. Ha costado copiar 11 KiB.',
    );
  });
});
