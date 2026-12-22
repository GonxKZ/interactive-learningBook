import { describe, expect, test } from 'vitest';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import registrado, { mapaDelProceso } from './instrumento.ts';
import type { Accion, Configuracion, Estado, Suceso } from './instrumento.ts';
import { pasosDe } from './pasos.ts';

const { motor, escenarios, ficha } = mapaDelProceso;

function escena(id: string): (typeof escenarios)[number] {
  const encontrada = escenarios.find((candidata) => candidata.id === id);
  if (encontrada === undefined) throw new Error(`no hay ninguna escena ${id}`);
  return encontrada;
}

interface Hecho {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}
const dar = (estado: Estado, ...acciones: readonly Accion[]): Hecho =>
  acciones.reduce<Hecho>((hecho, accion) => motor.reducir(hecho.estado, accion), { estado, sucesos: [] });

function solo(configuracion: Configuracion, pasos: number): Hecho {
  let hecho: Hecho = { estado: motor.iniciar(configuracion), sucesos: [] };
  for (let i = 0; i < pasos; i += 1) {
    const accion = motor.siguiente(hecho.estado);
    if (accion === null) break;
    hecho = motor.reducir(hecho.estado, accion);
  }
  return hecho;
}
const FIJO: Configuracion = { forma: 'dinamico', lanzamiento: 0, adivinar: false };
const ADIVINAR: Configuracion = { ...FIJO, adivinar: true };
const contar = ({ sucesos }: Hecho): string => sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ');

function pieza(estado: Estado, id: string): PiezaViva {
  const encontrada = motor.examinar(estado, id);
  if (encontrada === null) throw new Error(`no existe ${id}`);
  return encontrada;
}

test('se registra con su ficha', () => {
  expect(registrado.ficha).toBe(ficha);
  expect(ficha.id).toBe('ins-mapa-del-proceso');
  expect(motor.id).toBe(ficha.id);
});

describe('la historia que ocurre sola', () => {
  test('empieza con la memoria vacía y da un paso cada vez, hasta que main abre su archivo', () => {
    expect(motor.iniciar(FIJO).regiones).toHaveLength(1);
    expect(solo(FIJO, 1).estado.regiones).toHaveLength(2);
    const { estado } = solo(FIJO, 99);
    expect(estado.hechos).toBe(pasosDe('dinamico').length);
    expect(estado.regiones).toHaveLength(25);
    expect(motor.siguiente(estado)).toBeNull();
  });

  test('el ejecutable entra con cuatro regiones y acaba con cinco', () => {
    const delPrograma = (pasos: number): number =>
      solo(FIJO, pasos).estado.regiones.filter(({ archivo }) => archivo === 'programa').length;
    const cierre = pasosDe('dinamico').findIndex(({ id }) => id === 'cerrar-programa');
    expect(delPrograma(4)).toBe(4);
    expect(delPrograma(cierre)).toBe(4);
    expect(delPrograma(cierre + 1)).toBe(5);
  });

  test('avanzar cuando ya no queda nada no cambia nada y lo dice', () => {
    const { estado } = solo(FIJO, 99);
    const hecho = dar(estado, { tipo: 'avanzar' });
    expect(hecho.estado).toBe(estado);
    expect(contar(hecho)).toMatch(/ya está completo/);
  });
});

describe('lo que se cuenta', () => {
  const tras = (id: string, configuracion = FIJO): string =>
    contar(solo(configuracion, pasosDe(configuracion.forma).findIndex((paso) => paso.id === id) + 1));

  test.each<[string, RegExp]>([
    ['segmento-0', /555555554000/],
    ['segmento-1', /segundo segmento lleva el código.+4 KiB/],
    ['segmento-2', /tercero lleva las constantes, 4 KiB/],
    ['segmento-3', /Empiezan en `555555557000`.+dos páginas/],
    ['interprete', /`INTERP`.+7ffff7fc0000/],
    ['cache', /`\/etc\/ld\.so\.cache`, \d+ KiB/],
    ['encima-1', /dirección fija.+KiB de código/],
    ['encima-2', /también las constantes, \d+ KiB/],
    ['encima-3', /^Y los datos, \d+ KiB/],
    ['hilo', /12 KiB para el hilo principal.+`%fs`.+antes de `main`/],
    ['cerrar-biblioteca', /^Las tablas de `libc\.so\.6`.+`mprotect`/],
    ['soltar-cache', /`munmap`.+se llega a `main`/],
    ['pila', /132 KiB.+`execve` ha terminado.+enlazador dinámico/],
    ['trabajo', /8 KiB.+7ffff7fb6000/],
    ['reservar', /2180 KiB.+7ffff7c00000.+2 MiB/],
    ['encima-ceros', /52 KiB/],
    ['prestado', /^Debajo del enlazador dinámico/],
    ['cerrar-programa', /cuatro regiones a cinco/],
    ['cerrar-enlazador', /sus propias tablas/],
    ['monton', /`fopen`.+`brk`/],
  ])('en %s', (id, texto) => {
    expect(tras(id)).toMatch(texto);
  });

  test('sin GNU_RELRO, los datos caben en una página, y la región que se dibuja también', () => {
    const sinRelro: Configuracion = { ...FIJO, forma: 'sin-relro' };
    expect(tras('segmento-3', sinRelro)).toMatch(/Empiezan en `555555557000`.+caben en una página\.$/);
    const datos = solo(sinRelro, 4).estado.regiones.find(({ id }) => id === 'programa-3');
    expect(datos?.hasta).toBe(0x555555558000);
  });

  test('en un ejecutable estático lo hace todo el propio programa', () => {
    const estatico: Configuracion = { ...FIJO, forma: 'estatico' };
    expect(tras('segmento-3', estatico)).toMatch(/24 KiB de ceros/);
    expect(tras('pila', estatico)).toMatch(/del propio ejecutable/);
    expect(tras('prestado', estatico)).toMatch(/^Linux pone en el hueco más alto 32 KiB/);
    expect(tras('hilo', estatico)).toMatch(/`brk`.+hilo principal/);
    expect(tras('monton', estatico)).toMatch(/Antes de `main`/);
    expect(tras('cerrar-programa', estatico)).toMatch(/sus propias tablas/);
  });

  test('cada suceso señala las regiones que han cambiado y ninguna otra', () => {
    const { sucesos } = solo(FIJO, pasosDe('dinamico').findIndex(({ id }) => id === 'cerrar-programa') + 1);
    expect(sucesos.flatMap((suceso) => motor.narrar(suceso).piezas ?? [])).toEqual([
      'programa-3-cerrada',
      'programa-3',
    ]);
  });

  test('describe lo que va a pasar antes de que pase', () => {
    const { estado } = solo(FIJO, 9);
    const accion = motor.siguiente(estado);
    if (accion === null) throw new Error('no debería haber acabado');
    expect(motor.describir(accion, estado)).toBe('El enlazador dinámico reserva sitio para `libc.so.6`');
    expect(motor.describir({ tipo: 'avanzar' }, solo(FIJO, 99).estado)).toBe(
      'Nada, el mapa ya está completo',
    );
  });
});

describe('el mapa sin nombres', () => {
  const inicio = motor.iniciar(ADIVINAR);

  test('llega completo, y ninguna pieza dice de quién es', () => {
    expect(inicio.regiones).toHaveLength(25);
    for (const id of inicio.regiones.map((region) => region.id)) {
      const vista = pieza(inicio, id);
      expect(vista.nombre).toMatch(/^Región \d+$/);
      expect(vista.relaciones).toEqual([]);
    }
    expect(pieza(inicio, 'programa-0').nombre).toBe('Región 1');
    expect(pieza(inicio, 'vsyscall').nombre).toBe('Región 25');
  });

  test('acertar una nombra todas las del mismo archivo', () => {
    const hecho = dar(inicio, { tipo: 'nombrar', region: 'biblioteca-1', dueno: 'biblioteca' });
    expect(hecho.estado.nombrados).toEqual(['biblioteca']);
    expect(contar(hecho)).toMatch(/^Sí\./);
    expect(pieza(hecho.estado, 'biblioteca-3').nombre).toBe('Datos de la biblioteca de C');
    expect(pieza(hecho.estado, 'biblioteca-ceros').nombre).toMatch(/^Región/);
  });

  test('fallar no cambia nada y explica por qué no es', () => {
    const hecho = dar(inicio, { tipo: 'nombrar', region: 'vdso', dueno: 'pila' });
    expect(hecho.estado).toBe(inicio);
    expect(contar(hecho)).toBe('No. En la pila hay que poder escribir, y aquí no se puede.');
  });

  test('si no se toca nada, los descubre de abajo arriba y da la pista de cada uno', () => {
    const primero = solo(ADIVINAR, 1);
    expect(primero.estado.nombrados).toEqual(['programa']);
    expect(contar(primero)).toMatch(/lo más bajo del mapa/);
    const { estado } = solo(ADIVINAR, 99);
    expect(estado.nombrados).toHaveLength(11);
    expect(motor.siguiente(estado)).toBeNull();
    expect(estado.regiones.map(({ id }) => pieza(estado, id).nombre).join()).not.toMatch(/Región/);
  });

  test('lo que no procede no cambia nada y dice por qué', () => {
    const { estado } = dar(inicio, { tipo: 'nombrar', region: 'pila', dueno: 'pila' });
    const casos: readonly [Estado, Accion, RegExp][] = [
      [estado, { tipo: 'nombrar', region: 'pila', dueno: 'monton' }, /ya tiene nombre/],
      [estado, { tipo: 'nombrar', region: 'nada', dueno: 'monton' }, /No hay ninguna región/],
      [estado, { tipo: 'descubrir', region: 'pila' }, /ya tiene nombre/],
      [estado, { tipo: 'avanzar' }, /ya está completo/],
      [solo(FIJO, 3).estado, { tipo: 'nombrar', region: 'programa-0', dueno: 'pila' }, /ya tienen nombre/],
      [solo(FIJO, 3).estado, { tipo: 'descubrir', region: 'programa-0' }, /ya tienen nombre/],
    ];
    for (const [antes, accion, texto] of casos) {
      const hecho = dar(antes, accion);
      expect(hecho.estado).toBe(antes);
      expect(contar(hecho)).toMatch(texto);
    }
  });

  test('describe el intento y la pista sin decir la respuesta', () => {
    expect(motor.describir({ tipo: 'nombrar', region: 'pila', dueno: 'monton' }, inicio)).toBe(
      'Decir que la región 24 es de «El montón»',
    );
    expect(motor.describir({ tipo: 'descubrir', region: 'programa-0' }, inicio)).toBe(
      'Pedir una pista de la región 1',
    );
    expect(motor.describir({ tipo: 'descubrir', region: 'nada' }, inicio)).toBe(
      'Pedir una pista de una región que no existe',
    );
  });
});

describe('las piezas', () => {
  const { estado } = solo(FIJO, 99);

  test('son los archivos y las regiones, de abajo arriba', () => {
    expect(motor.piezas(estado)).toEqual([
      'archivo-programa',
      'archivo-enlazador',
      'archivo-biblioteca',
      ...estado.regiones.map(({ id }) => id),
    ]);
    expect(motor.piezas(solo({ ...FIJO, forma: 'estatico' }, 99).estado)).not.toContain('archivo-biblioteca');
  });

  test('una región dice qué direcciones ocupa, sus permisos y de qué parte del archivo sale', () => {
    const datos = pieza(estado, 'programa-3-cerrada');
    expect(datos.valor).toBe('555555557000-555555558000, r--, 4 KiB');
    expect(datos.relaciones).toEqual([
      {
        tipo: 'copia',
        hacia: 'archivo-programa/carga-3',
        explicacion: 'Sus bytes salen de aquí, desde la posición `2000` del archivo.',
      },
    ]);
  });

  test('un segmento dice a qué regiones ha ido a parar', () => {
    const segmento = pieza(estado, 'archivo-programa/carga-3');
    expect(segmento.padre).toBe('archivo-programa');
    expect(segmento.nombre).toBe('Cuarto segmento');
    expect(segmento.valor).toBe('LOAD, RW, 640 bytes en el archivo y 648 en la memoria');
    expect(segmento.relaciones.map(({ hacia }) => hacia)).toEqual(['programa-3-cerrada', 'programa-3']);
  });

  test('un segmento que aún no se ha cargado no va a ningún sitio', () => {
    expect(pieza(motor.iniciar(FIJO), 'archivo-programa/carga-0').relaciones).toEqual([]);
  });

  test('lo que no existe no se puede examinar', () => {
    for (const id of ['nada', 'archivo-nada', 'archivo-programa/carga-9', 'archivo-nada/carga-0', 'cache'])
      expect(motor.examinar(estado, id)).toBeNull();
    const estatico = solo({ ...FIJO, forma: 'estatico' }, 99).estado;
    expect(motor.examinar(estatico, 'archivo-biblioteca')).toBeNull();
    expect(motor.examinar(estatico, 'archivo-biblioteca/carga-0')).toBeNull();
  });
});

describe('los invariantes', () => {
  const { estado } = solo(FIJO, 99);
  const [primera, segunda, ...resto] = estado.regiones;
  if (primera === undefined || segunda === undefined) throw new Error('faltan regiones');
  const roto = (cambios: object): Estado => ({
    ...estado,
    regiones: [{ ...primera, ...cambios }, segunda, ...resto],
  });
  const incumplidos = (dudoso: Estado): readonly string[] =>
    motor.invariantes.filter(({ seCumple }) => !seCumple(dudoso)).map(({ nombre }) => nombre);

  test('se cumplen en el mapa entero', () => {
    expect(incumplidos(estado)).toEqual([]);
  });

  test('cada uno nota lo suyo', () => {
    expect(incumplidos(roto({ hasta: segunda.desde + 4096 }))).toEqual(['dos regiones nunca se pisan']);
    expect(incumplidos(roto({ desde: primera.desde + 1 }))).toEqual([
      'cada región empieza y acaba con una página',
    ]);
    expect(incumplidos(roto({ permisos: 'rwx' }))).toEqual(['nada se puede escribir y ejecutar a la vez']);
  });
});

describe('las escenas', () => {
  test('las que cita el capítulo existen', () => {
    expect(escenarios.map(({ id }) => id)).toEqual([
      'hasta-main',
      'estatico',
      'dos-ejecuciones',
      'sin-nombres',
      'libre',
    ]);
  });

  test.each(escenarios.map(({ id }) => id))('%s termina dentro de su horizonte', (id) => {
    const { configuracion, horizonte, fotogramas } = escena(id);
    const { estado } = solo(configuracion, horizonte);
    expect(motor.siguiente(estado)).toBeNull();
    expect(motor.siguiente(solo(configuracion, horizonte - 1).estado)).not.toBeNull();
    expect(Math.max(...fotogramas)).toBe(horizonte);
  });

  test('la pregunta del ejecutable estático la contesta el motor', () => {
    const { prediccion, configuracion, horizonte } = escena('estatico');
    if (prediccion?.segun !== 'esta-historia') throw new Error('falta la pregunta');
    const respuesta = (final: Estado): string | undefined =>
      prediccion.opciones[prediccion.correcta([{ estado: final, terminada: true }])];
    const { estado } = solo(configuracion, horizonte);
    expect(respuesta(estado)).toBe('Tres');
    expect(respuesta(solo(FIJO, 99).estado)).toBe('Doce, las mismas que en uno dinámico');
    expect(prediccion.explicacion([{ estado, terminada: true }])).toMatch(/^Cambia 3 veces\./);
  });

  test('dos ejecuciones acaban con el mismo mapa en otro sitio', () => {
    const { comparar, configuracion } = escena('dos-ejecuciones');
    if (comparar === undefined) throw new Error('falta la otra historia');
    const medidas = (cual: Configuracion): readonly string[] =>
      solo(cual, 99).estado.regiones.map(({ id, desde, hasta }) => `${id} ${String(hasta - desde)}`);
    expect(medidas(comparar.configuracion)).toEqual(medidas(configuracion));
    expect(solo(comparar.configuracion, 99).estado.regiones).not.toEqual(
      solo(configuracion, 99).estado.regiones,
    );
  });
});
