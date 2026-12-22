import { describe, expect, it } from 'vitest';
import { MAPA, STM32F429 } from '#dominio/cortex-m/mapa.ts';
import type { Accion, Configuracion, Estado, Pedido } from './estado.ts';
import { motor } from './motor.ts';

const AVANZAR: Accion = { tipo: 'avanzar' };
const lee = (direccion: number): Pedido => ({ clase: 'leer', direccion, valor: 0 });
const escribe = (direccion: number, valor: number): Pedido => ({ clase: 'escribir', direccion, valor });

const con = (accesos: readonly Pedido[], palabras: Configuracion['palabras'] = []): Estado =>
  motor.iniciar({ accesos, palabras });

function tras(pasos: number, estado: Estado): Estado {
  let actual = estado;
  for (let paso = 0; paso < pasos; paso++) actual = motor.reducir(actual, AVANZAR).estado;
  return actual;
}

const cifra = (nombre: string, valor: string) => ({ nombre, valor, categoria: 'implementacion' });
const QUIETO = con([]);

describe('las regiones', () => {
  it.each([
    ['codigo', '0x00000000', '0x1FFFFFFF', '512 MiB', 'normal', 'sí', ['flash']],
    ['sram', '0x20000000', '0x3FFFFFFF', '512 MiB', 'normal', 'sí', ['memoria-sram']],
    ['perifericos', '0x40000000', '0x5FFFFFFF', '512 MiB', 'de dispositivo', 'no', ['puerto-a']],
    ['ram-externa', '0x60000000', '0x9FFFFFFF', '1 GiB', 'normal', 'sí', []],
    ['dispositivos-externos', '0xA0000000', '0xDFFFFFFF', '1 GiB', 'de dispositivo', 'no', []],
    ['bus-privado', '0xE0000000', '0xE00FFFFF', '1 MiB', 'muy ordenada', 'no', ['bloque-de-control']],
    ['fabricante', '0xE0100000', '0xFFFFFFFF', '511 MiB', 'de dispositivo', 'no', []],
  ])('%s', (id, desde, hasta, mide, clase, ejecutable, partes) => {
    expect(motor.examinar(QUIETO, id)).toMatchObject({
      padre: null,
      categoria: 'implementacion',
      termino: 'mapa-de-direcciones-fisicas',
      valor: 'sin accesos',
      cifras: [
        cifra('Empieza en', desde),
        cifra('Acaba en', hasta),
        cifra('Mide', mide),
        cifra('Clase de memoria', clase),
        cifra('Se ejecuta desde ella', ejecutable),
      ],
      cita: { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§2.2.3, tabla 2-11, p. 2-14' },
      partes,
      relaciones: [],
    });
  });

  it('cada una cuenta para qué es', () => {
    const explicaciones = MAPA.map(({ id }) => motor.examinar(QUIETO, id)?.explicacion ?? '');
    expect(new Set(explicaciones).size).toBe(MAPA.length);
    expect(Math.min(...explicaciones.map(({ length }) => length))).toBeGreaterThan(20);
  });

  it('llevan la cuenta de los accesos que han caído en ellas', () => {
    const accesos = [lee(0x20000000), lee(0x08000000), lee(0x20000004)];
    const cuenta = (pasos: number) => motor.examinar(tras(pasos, con(accesos)), 'sram')?.valor;
    expect([0, 2, 4, 6].map(cuenta)).toEqual(['sin accesos', '1 acceso', '1 acceso', '2 accesos']);
  });
});

describe('lo que hay dentro', () => {
  const GUIA = { recurso: 'cpq-2026-bare-metal-guide', lugar: 'Memory and registers' };

  it.each([
    ['flash', 'codigo', '0x08000000', '0x081FFFFF', '2 MiB', GUIA],
    ['memoria-sram', 'sram', '0x20000000', '0x2002FFFF', '192 KiB', GUIA],
    ['puerto-a', 'perifericos', '0x40020000', '0x400203FF', '1 KiB', GUIA],
    [
      'bloque-de-control',
      'bus-privado',
      '0xE000ED00',
      '0xE000ED3F',
      '64 bytes',
      { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§4.3, p. 4-11' },
    ],
  ])('%s', (id, padre, desde, hasta, mide, cita) => {
    expect(motor.examinar(QUIETO, id)).toMatchObject({
      padre,
      categoria: 'implementacion',
      valor: 'nada escrito',
      cifras: [cifra('Empieza en', desde), cifra('Acaba en', hasta), cifra('Mide', mide)],
      cita,
      partes: [],
      relaciones: [],
    });
  });

  it('cada cosa cuenta para qué es', () => {
    const explicaciones = STM32F429.map(({ id }) => motor.examinar(QUIETO, id)?.explicacion ?? '');
    expect(new Set(explicaciones).size).toBe(STM32F429.length);
    expect(Math.min(...explicaciones.map(({ length }) => length))).toBeGreaterThan(20);
  });

  it('enseña las palabras de las que se sabe algo, y solo las suyas', () => {
    const uno = con([], [{ direccion: 0x20000100, valor: 1 }]);
    const dos = con(
      [],
      [
        { direccion: 0x20000100, valor: 1 },
        { direccion: 0x2002fffc, valor: 2 },
        { direccion: 0x40020014, valor: 3 },
      ],
    );
    expect(motor.examinar(uno, 'memoria-sram')).toMatchObject({
      valor: 'se sabe algo de 1 palabra',
      partes: ['palabra-20000100'],
    });
    expect(motor.examinar(dos, 'memoria-sram')).toMatchObject({
      valor: 'se sabe algo de 2 palabras',
      partes: ['palabra-20000100', 'palabra-2002fffc'],
    });
    expect(motor.examinar(dos, 'flash')?.valor).toBe('nada escrito');
  });
});

describe('una palabra y sus bits', () => {
  const estado = con([], [{ direccion: 0x20000100, valor: 0x21 }]);

  it('la palabra', () => {
    const palabra = motor.examinar(estado, 'palabra-20000100');
    expect(palabra).toMatchObject({
      padre: 'memoria-sram',
      nombre: 'Palabra 0x20000100',
      valor: '0x00000021',
      relaciones: [],
    });
    expect(palabra?.explicacion).toMatch(/^Cuatro bytes seguidos, 32 bits\./u);
    expect(palabra?.partes.at(-1)).toBe('palabra-20000100/bit-31');
  });

  it('un bit con alias', () => {
    expect(motor.examinar(estado, 'palabra-20000100/bit-5')).toEqual({
      id: 'palabra-20000100/bit-5',
      padre: 'palabra-20000100',
      nombre: 'Bit 5',
      valor: '1',
      explicacion:
        'Tiene una palabra para él solo en 0x22002014. Escribir allí un 1 lo enciende y escribir un 0 lo apaga.',
      cifras: [cifra('Alias', '0x22002014')],
      termino: 'bit-banding',
      partes: [],
      relaciones: [],
    });
  });

  it('un bit fuera de las zonas con alias', () => {
    const lejos = con([], [{ direccion: 0x20200000, valor: 1 }]);
    expect(motor.examinar(lejos, 'palabra-20200000/bit-0')).toMatchObject({
      valor: '1',
      explicacion:
        'Está fuera de las dos zonas con alias, así que solo se puede cambiar escribiendo la palabra entera.',
      cifras: [],
    });
  });
});

describe('el acceso', () => {
  const apunta = (hacia: string, que: string) => [
    { tipo: 'apunta', hacia, categoria: 'implementacion', explicacion: `Quiere ${que}.` },
  ];

  it('antes de empezar no apunta a nada', () => {
    expect(motor.examinar(con([lee(0)]), 'acceso')).toMatchObject({
      id: 'acceso',
      padre: null,
      nombre: 'El acceso',
      valor: 'ninguno todavía',
      partes: [],
      relaciones: [],
    });
    expect(motor.examinar(QUIETO, 'acceso')?.explicacion).toMatch(/^Lo que pide una instrucción: /u);
  });

  it('va de la región al bit', () => {
    const alias = 0x22000000 + 0x103 * 32 + 7 * 4;
    const inicio = con([escribe(alias, 1)], [{ direccion: 0x20000100, valor: 0x21 }]);
    const visto = [1, 2, 3].map((pasos) => {
      const pieza = motor.examinar(tras(pasos, inicio), 'acceso');
      return [pieza?.valor, pieza?.relaciones];
    });
    const que = 'escribir 1 en 0x2200207C';
    expect(visto).toEqual([
      [`${que}, sin acabar`, apunta('sram', que)],
      [`${que}, sin acabar`, apunta('palabra-20000100/bit-31', que)],
      [`${que}: contesta la SRAM de 192 KiB`, apunta('palabra-20000100/bit-31', que)],
    ]);
  });

  it.each<[string, Pedido, string, string]>([
    ['una palabra conocida', lee(0x20000102), 'palabra-20000100', 'contesta la SRAM de 192 KiB'],
    ['una palabra con ruido', lee(0x20000010), 'memoria-sram', 'contesta la SRAM de 192 KiB'],
    ['un sitio en el que no hay nada', lee(0x30000000), 'sram', 'fallo'],
  ])('a %s', (_, pedido, hacia, como) => {
    const final = tras(2, con([pedido], [{ direccion: 0x20000100, valor: 0x21 }]));
    const pieza = motor.examinar(final, 'acceso');
    expect(pieza?.valor).toMatch(new RegExp(`^leer en 0x[0-9A-F]{8}: ${como}$`, 'u'));
    expect(pieza?.relaciones.map((relacion) => relacion.hacia)).toEqual([hacia]);
  });

  it('mientras hay uno en marcha, se ve ese y no el anterior', () => {
    const estado = tras(3, con([lee(0x08000000), lee(0x20000000)]));
    expect(motor.examinar(estado, 'acceso')?.valor).toBe('leer en 0x20000000, sin acabar');
    expect(motor.examinar(tras(1, estado), 'acceso')?.valor).toBe(
      'leer en 0x20000000: contesta la SRAM de 192 KiB',
    );
  });
});
