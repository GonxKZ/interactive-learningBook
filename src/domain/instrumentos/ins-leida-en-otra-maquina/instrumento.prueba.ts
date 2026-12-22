import { describe, expect, test } from 'vitest';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import registrado, { leidaEnOtraMaquina } from './instrumento.ts';
import type { Accion, Configuracion, Estado, Suceso } from './instrumento.ts';
import { decir } from './maquinas.ts';

const { motor, escenarios, ficha } = leidaEnOtraMaquina;

interface Hecho {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}
const AVANZAR: Accion = { tipo: 'avanzar' };
const dar = (estado: Estado, ...acciones: readonly Accion[]): Hecho =>
  acciones.reduce<Hecho>((hecho, accion) => motor.reducir(hecho.estado, accion), { estado, sucesos: [] });
const contar = ({ sucesos }: Hecho): string => sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ');

function sola(configuracion: Configuracion): Estado {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    estado = motor.reducir(estado, accion).estado;
  return estado;
}
const leido = (estado: Estado): readonly string[] =>
  estado.lecturas.map(({ valor }) => (valor === null ? 'nada' : decir(valor)));

function pieza(estado: Estado, id: string): PiezaViva {
  const encontrada = motor.examinar(estado, id);
  if (encontrada === null) throw new Error(`no existe ${id}`);
  return encontrada;
}

const DE_64_A_32: Configuracion = { escribe: 'x86-64', lee: 'i386', manera: 'volcada' };

test('la escena libre da tiempo a leer el archivo con tres máquinas', () => {
  const libre = escenarios.find(({ id }) => id === 'libre');
  if (libre === undefined) throw new Error('falta la escena');
  const leer = Array.from({ length: 3 }, () => AVANZAR);
  const jugada: readonly Accion[] = [
    ...Array.from({ length: 4 }, () => AVANZAR),
    ...leer,
    { tipo: 'leer-con', maquina: 'i386' },
    ...leer,
    { tipo: 'leer-con', maquina: 's390x' },
    ...leer,
  ];
  const { estado } = dar(motor.iniciar(libre.configuracion), ...jugada);
  expect(estado.lee).toBe('s390x');
  expect(motor.siguiente(estado)).toBeNull();
  expect(libre.horizonte).toBeGreaterThanOrEqual(jugada.length);
});

test('se registra con su ficha', () => {
  expect(registrado.ficha).toBe(ficha);
  expect(ficha.id).toBe('ins-leida-en-otra-maquina');
  expect(motor.id).toBe(ficha.id);
});

describe('escribir la struct', () => {
  test('el archivo crece tramo a tramo, y el relleno también se escribe', () => {
    const inicial = motor.iniciar(DE_64_A_32);
    expect(inicial.archivo).toEqual([]);
    expect(
      [1, 2, 3, 4].map(
        (n) => dar(inicial, ...Array.from({ length: n }, () => AVANZAR)).estado.archivo.length,
      ),
    ).toEqual([1, 8, 16, 24]);
    expect(contar(dar(inicial, AVANZAR, AVANZAR))).toMatch(/7 bytes de relleno/u);
  });

  test('campo a campo son 17 bytes, escriba quien escriba', () => {
    for (const escribe of ['x86-64', 'i386', 's390x', 'aarch64'] as const)
      expect(sola({ escribe, lee: 'x86-64', manera: 'campo-a-campo' }).archivo).toEqual([
        0x72, 0, 0, 0, 0, 0, 0, 0xf8, 0x3f, 2, 1, 0, 0, 0, 0, 0, 0,
      ]);
  });
});

describe('leerla en otra máquina', () => {
  test('de 64 bits a 32, los campos están en otro sitio', () => {
    expect(leido(sola(DE_64_A_32))).toEqual(['`r`', '0', '1\u202f073\u202f217\u202f536']);
  });

  test('con los bytes al revés, están en su sitio y valen otra cosa', () => {
    expect(leido(sola({ ...DE_64_A_32, lee: 's390x' }))).toEqual([
      '`r`',
      '3,14 · 10⁻³¹⁹',
      '144\u202f396\u202f663\u202f052\u202f566\u202f528',
    ]);
  });

  test('entre dos que coinciden en todo, llega entera', () => {
    expect(leido(sola({ ...DE_64_A_32, lee: 'aarch64' }))).toEqual(['`r`', '1,5', '258']);
  });

  test('de 32 a 64, el último campo cae fuera del archivo', () => {
    const estado = sola({ escribe: 'i386', lee: 'x86-64', manera: 'volcada' });
    expect(estado.archivo).toHaveLength(16);
    expect(estado.lecturas.at(-1)).toMatchObject({ miembro: 'id', valor: null, bien: false });
  });

  test('campo a campo llega entera a cualquiera', () => {
    for (const lee of ['x86-64', 'i386', 's390x', 'aarch64'] as const)
      expect(leido(sola({ escribe: 's390x', lee, manera: 'campo-a-campo' }))).toEqual(['`r`', '1,5', '258']);
  });

  test('la narración dice de quién eran los bytes que ha leído', () => {
    const { estado } = dar(motor.iniciar(DE_64_A_32), ...Array.from({ length: 5 }, () => AVANZAR));
    expect(contar(dar(estado, AVANZAR))).toMatch(/`x`.+bytes 4 a 11.+relleno.+vale 0.+1,5/su);
  });
});

describe('cambiar de máquina sin volver a escribir', () => {
  const escrita = sola(DE_64_A_32);

  test('se borra lo leído y se lee otra vez el mismo archivo', () => {
    const { estado } = dar(escrita, { tipo: 'leer-con', maquina: 'aarch64' });
    expect(estado.lecturas).toEqual([]);
    expect(estado.archivo).toBe(escrita.archivo);
    expect(leido(dar(estado, AVANZAR, AVANZAR, AVANZAR).estado)).toEqual(['`r`', '1,5', '258']);
  });

  test('a la que ya estaba leyendo no cambia nada y lo dice', () => {
    const hecho = dar(escrita, { tipo: 'leer-con', maquina: 'i386' });
    expect(hecho.estado).toBe(escrita);
    expect(contar(hecho)).toMatch(/ya la está leyendo/iu);
  });
});

test('cuando se ha leído todo, avanzar no hace nada y lo dice', () => {
  const estado = sola(DE_64_A_32);
  const hecho = dar(estado, AVANZAR);
  expect(hecho.estado).toBe(estado);
  expect(contar(hecho)).toMatch(/no queda nada/iu);
  expect(motor.describir(AVANZAR, estado)).toMatch(/nada/iu);
});

test('cada paso se describe antes de darlo', () => {
  let estado = motor.iniciar(DE_64_A_32);
  const pasos: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    pasos.push(motor.describir(accion, estado));
    estado = motor.reducir(estado, accion).estado;
  }
  expect(pasos).toEqual([
    'Escribir `color`',
    'Escribir el relleno',
    'Escribir `x`',
    'Escribir `id`',
    'Leer `color`',
    'Leer `x`',
    'Leer `id`',
  ]);
  expect(motor.describir({ tipo: 'leer-con', maquina: 's390x' }, estado)).toMatch(/s390x/u);
});

describe('las piezas', () => {
  const estado = sola(DE_64_A_32);

  test('están quien escribe, el archivo y quien lee', () => {
    expect(motor.piezas(estado)).toEqual(['escribe', 'archivo', 'lee']);
    expect(pieza(estado, 'escribe').partes).toEqual([
      'escribe/color',
      'escribe/relleno-1',
      'escribe/x',
      'escribe/id',
    ]);
    expect(pieza(estado, 'lee').partes).toEqual(['lee/color', 'lee/relleno-1', 'lee/x', 'lee/id']);
    expect(pieza(estado, 'archivo').partes).toHaveLength(24);
  });

  test('de cada byte se dice de quién era y por qué se toma', () => {
    const byte = pieza(estado, 'archivo/byte-4');
    expect(byte.valor).toBe('`00`');
    expect(byte.explicacion).toMatch(/relleno.+`x`/su);
    expect(byte.relaciones.map(({ hacia }) => hacia)).toEqual(['escribe/relleno-1', 'lee/x']);
  });

  test('un byte que quien lee no mira lo dice', () => {
    expect(pieza(estado, 'archivo/byte-20').explicacion).toMatch(/no lo lee/iu);
  });

  test('un campo que se lee enseña lo que ha llegado', () => {
    expect(pieza(estado, 'lee/id').valor).toBe('1\u202f073\u202f217\u202f536');
    expect(pieza(motor.iniciar(DE_64_A_32), 'lee/id').valor).toMatch(/sin leer/u);
    expect(pieza(sola({ escribe: 'i386', lee: 'x86-64', manera: 'volcada' }), 'lee/id').valor).toMatch(
      /no hay bytes/u,
    );
  });

  test.each(['', 'archivo/byte-24', 'escribe/relleno-9', 'lee/otro', 'otra'])('«%s» no existe', (id) => {
    expect(motor.examinar(estado, id)).toBeNull();
  });
});

test('las escenas llevan de un archivo que se entiende mal a uno que se entiende siempre', () => {
  expect(escenarios.map(({ id }) => id)).toEqual([
    'de-64-a-32',
    'al-reves',
    'por-casualidad',
    'campo-a-campo',
    'libre',
  ]);
});
