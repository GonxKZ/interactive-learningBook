import { describe, expect, it } from 'vitest';
import { ESCENAS, escena } from '#dominio/instrumentos/ins-errores-paso-a-paso/escenas.ts';
import { mesaDeErrores } from '#dominio/instrumentos/ins-errores-paso-a-paso/instrumento.ts';
import { copiar, liberar, pedir } from '#dominio/instrumentos/ins-errores-paso-a-paso/programa.ts';
import type { Programa } from '#dominio/instrumentos/ins-errores-paso-a-paso/programa.ts';
import { montonDe, tiempoDe } from './geometria.ts';
import type { Monton } from './geometria.ts';
import { historiaDe } from './historia.ts';

const TODOS: readonly (readonly [string, Programa])[] = ESCENAS.flatMap(({ id, programa, contra }) => [
  [id, programa] as const,
  ...(contra === undefined ? [] : [[`${id}, la otra historia`, contra.programa] as const]),
]);

const montonEn = (programa: Programa, hechas: number): Monton => {
  const monton = montonDe(programa, hechas, true);
  if (monton === null) throw new Error(`No se llega a la línea ${String(hechas)}`);
  return monton;
};

const pasos = (programa: Programa): readonly number[] => historiaDe(programa).map((_, i) => i);

/** Los sitios de ocho bytes que ocupa cada cosa. */
const sitiosDe = ({ bloques, tabla, cima }: Monton): readonly number[] => [
  ...bloques.flatMap(({ sitio, palabras }) => [sitio, ...palabras.map((_, i) => sitio + 1 + i)]),
  ...(tabla === null ? [] : [tabla.sitio, ...tabla.listas.map(({ sitio }) => sitio)]),
  ...(cima === null ? [] : [cima.sitio]),
];

describe('el montón', () => {
  it.each(TODOS)('en «%s» no hay dos cosas en el mismo sitio, y todo cabe en sus filas', (_, programa) => {
    for (const hechas of pasos(programa)) {
      const monton = montonEn(programa, hechas);
      const sitios = sitiosDe(monton);
      expect(new Set(sitios).size).toBe(sitios.length);
      expect(Math.floor(Math.max(0, ...sitios) / 2)).toBeLessThan(monton.filas);
      expect(monton.punteros.length).toBeLessThanOrEqual(monton.masPunteros);
    }
  });

  it.each(TODOS)('en «%s» un bloque no se mueve, y el alto es siempre el mismo', (_, programa) => {
    const final = montonEn(programa, historiaDe(programa).length - 1);
    for (const hechas of pasos(programa)) {
      const monton = montonEn(programa, hechas);
      expect(monton.filas).toBe(final.filas);
      for (const { id, sitio } of monton.bloques)
        expect(final.bloques.find((uno) => uno.id === id)?.sitio).toBe(sitio);
    }
  });

  it('un bloque empieza fila con su cabecera, que viene justo detrás del último byte del anterior', () => {
    const { bloques } = montonEn(escena('saldo-ajeno').programa, 3);
    expect(bloques.map(({ sitio }) => sitio)).toEqual([0, 4, 8]);
    expect(bloques[0]?.palabras.at(-1)?.bytes.at(-1)?.lugar).toBe(
      (bloques[1]?.cabecera.bytes[0]?.lugar ?? 0) - 1,
    );
  });

  it.each(TODOS)('en «%s» todo bloque empieza fila y la llena', (_, programa) => {
    for (const { sitio, palabras } of montonEn(programa, historiaDe(programa).length - 1).bloques)
      expect([sitio % 2, (palabras.length + 1) % 2]).toEqual([0, 0]);
  });

  it('los punteros van por orden de dirección, y los que señalan el mismo bloque, juntos', () => {
    const { punteros, masPunteros } = montonEn(escena('saldo-ajeno').programa, 7);
    expect(punteros.map(({ variable, direccion }) => `${variable} ${direccion}`)).toEqual([
      'apodo 0x10',
      'lema 0x30',
      'aviso 0x30',
      'saldo 0x50',
    ]);
    expect(masPunteros).toBe(4);
  });

  it('dos letras de más cambian lo que mide el bloque de al lado y la lista a la que va', () => {
    const { programa } = escena('saldo-ajeno');
    const lema = (hechas: number) => montonEn(programa, hechas).bloques[1];
    expect(lema(4)?.cabecera).toMatchObject({ mide: '32', pisada: false });
    expect(lema(5)?.cabecera).toMatchObject({ mide: '112', pisada: true });
    expect(
      lema(5)
        ?.cabecera.bytes.slice(0, 3)
        .map(({ letra, autoria }) => [letra, autoria]),
    ).toEqual([
      ['s', 'ajeno'],
      [null, 'ajeno'],
      [null, 'glibc'],
    ]);
    expect(montonEn(programa, 6).tabla?.listas).toMatchObject([{ tamano: '112', cadena: '0x30' }]);
    expect(montonEn(programa, 7).tabla?.listas).toEqual([]);
  });

  it('una cabecera pisada por quien se cree dueño del sitio también está pisada', () => {
    const saldo = montonEn(escena('saldo-ajeno').programa, 8).bloques[2];
    expect(saldo?.cabecera.pisada).toBe(true);
    expect(saldo?.cabecera.bytes.every(({ autoria }) => autoria === 'ajeno')).toBe(true);
    expect(saldo?.cabecera.mide).toBe('8·10¹⁸');
  });

  it('una «á» se escribe en el primero de sus dos bytes', () => {
    const programa = [pedir('a', 24), copiar('a', 'está')];
    const bytes = montonEn(programa, 2).bloques[0]?.palabras[0]?.bytes ?? [];
    expect(bytes.map(({ letra }) => letra)).toEqual(['e', 's', 't', 'á', null, null, null, null]);
    expect(bytes.map(({ cifras }) => cifras).join(' ')).toBe('65 73 74 c3 a1 00 00 00');
  });

  it('solo lo que ha cambiado en el paso sale como nuevo', () => {
    const { programa } = escena('otro-dueno');
    const nuevos = (hechas: number, conNovedades = true) =>
      (montonDe(programa, hechas, conNovedades)?.bloques ?? []).flatMap(({ palabras }) =>
        palabras.flatMap(({ bytes }) => bytes.filter(({ nuevo }) => nuevo)),
      ).length;
    expect(nuevos(9)).toBe(4);
    expect(nuevos(9, false)).toBe(0);
    expect(nuevos(4)).toBe(0);
  });

  it('lo que nadie ha pedido no tiene dueño, aunque quepa en el bloque', () => {
    const [bloque] = montonEn([pedir('a', 100)], 1).bloques;
    const bytes = bloque?.palabras.flatMap((palabra) => palabra.bytes) ?? [];
    expect(bytes).toHaveLength(104);
    expect(bytes.filter(({ conDueno }) => conDueno)).toHaveLength(100);
  });

  it('más allá del final del programa no hay montón', () => {
    expect(montonDe(escena('libre').programa, 99, true)).toBeNull();
  });
});

describe('el tiempo', () => {
  it('quien hereda un bloque va detrás de quien lo dejó, y quien lo comparte, en otro carril', () => {
    const vidas = (programa: Programa) =>
      tiempoDe(programa, programa.length).vidas.map(({ variable, carril, desde, hasta }) => [
        variable,
        carril,
        desde,
        hasta,
      ]);
    expect(vidas(escena('otro-dueno').programa)).toEqual([
      ['siete', 0, 1, 5],
      ['ocho', 0, 6, 10],
    ]);
    expect(vidas(escena('dos-veces').programa)).toEqual([
      ['nota', 0, 1, 2],
      ['clave', 0, 3, 8],
      ['chiste', 1, 6, 8],
    ]);
  });

  it('el hilo crece mientras nadie lo nota y se cierra donde se nota', () => {
    const hilo = (hechas: number) => tiempoDe(escena('saldo-ajeno').programa, hechas).hilo;
    expect(hilo(4)).toBeNull();
    expect(hilo(5)).toEqual({ causa: 5, hasta: 5, notado: false });
    expect(hilo(8)).toEqual({ causa: 5, hasta: 8, notado: false });
    expect(hilo(9)).toEqual({ causa: 5, hasta: 9, notado: true });
  });

  it('cada línea lleva su marca cuando le toca', () => {
    const marcas = (hechas: number) =>
      tiempoDe(escena('saldo-ajeno').programa, hechas)
        .lineas.map(({ marca }) => marca ?? '-')
        .join(' ');
    expect(marcas(4)).toBe('- - - - - - - - -');
    expect(marcas(9)).toBe('- - - - error - - - sintoma');
  });

  it('un nombre que no cabe delante se escribe antes de su barra', () => {
    const programa = [
      ...Array.from({ length: 5 }, (_, i) => pedir(`a${String(i)}`, 24)),
      liberar('a4'),
      pedir('el_ultimo_de_todos', 24),
    ];
    const ultima = tiempoDe(programa, programa.length).vidas.at(-1);
    expect(ultima?.nombre).toEqual({ desde: 1, hasta: 6, lado: 'antes' });
    // Hereda el bloque de `a4`, pero su nombre no cabría en el mismo carril.
    expect(ultima?.carril).toBe(5);
  });
});

describe('las piezas', () => {
  it.each(TODOS)('en «%s» están todas las que dice la mesa, y ninguna más', (_, programa) => {
    const { motor } = mesaDeErrores;
    for (const hechas of pasos(programa)) {
      const estado = { programa, hechas };
      const pendientes = [...motor.piezas(estado)];
      const todas = new Set<string>();
      for (const id of pendientes) {
        todas.add(id);
        pendientes.push(...(motor.examinar(estado, id)?.partes ?? []));
      }
      const { lineas, vidas } = tiempoDe(programa, hechas);
      const { bloques, tabla, cima, punteros } = montonEn(programa, hechas);
      const dibujadas = [
        ...['programa', 'punteros', 'objetos', 'monton'],
        ...[...lineas, ...vidas, ...punteros, ...(tabla?.listas ?? [])].map(({ id }) => id),
        ...bloques.flatMap(({ id, cabecera, palabras }) => [
          id,
          cabecera.id,
          ...palabras.map((una) => una.id),
        ]),
        ...(tabla === null ? [] : ['tabla-de-listas']),
        ...(cima === null ? [] : ['cima']),
      ];
      expect(dibujadas.toSorted()).toEqual([...todas].toSorted());
    }
  });
});
