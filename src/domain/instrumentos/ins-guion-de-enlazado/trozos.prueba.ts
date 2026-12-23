import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Configuracion, Estado } from './estado.ts';
import { DEL_CAPITULO, SIN_AT } from './guiones.ts';
import { motor } from './motor.ts';
import { PROGRAMAS } from './programas.ts';
import { trozosDe } from './trozos.ts';

/** La historia entera, un estado por paso. */
function historia(configuracion: Configuracion): readonly Estado[] {
  let actual = motor.iniciar(configuracion);
  const estados = [actual];
  while (motor.siguiente(actual) !== null) {
    actual = motor.reducir(actual, { tipo: 'avanzar' }).estado;
    estados.push(actual);
  }
  return estados;
}

/** Una pieza en cada paso, o lo que se pida de ella. */
const alo = <T>(estados: readonly Estado[], id: string, que: (pieza: PiezaViva) => T) =>
  estados.map((estado) => {
    const pieza = motor.examinar(estado, id);
    return pieza === null ? null : que(pieza);
  });
const padres = (estados: readonly Estado[], id: string) => alo(estados, id, ({ padre }) => padre);
const veces = <T>(cuantas: number, que: T): readonly T[] => Array.from({ length: cuantas }, () => que);

/** Lo que vale una pieza cuando el enlazador acaba, bien o mal. */
const alEnlazar = (guion: string, id: string): string | null | undefined =>
  alo(
    historia({ programa: 'caja', guion }).filter(
      ({ fase }) => fase.tipo === 'enlazado' || fase.tipo === 'no-enlaza',
    ),
    id,
    ({ valor }) => valor,
  )[0];

const conAt = historia({ programa: 'caja', guion: DEL_CAPITULO });

describe('por dónde pasa cada sección de un archivo', () => {
  it('con `AT > FLASH`, los bytes de la caja caen en la flash y siguen ahí al encender', () => {
    expect(padres(conAt, 'trozo/caja-o/data')).toEqual([
      ...veces(3, 'objeto/caja-o'),
      ...veces(8, 'flash/data'),
    ]);
    expect(alo(conAt.slice(3, 6), 'sram/data', ({ partes }) => partes)).toEqual(veces(3, []));
  });

  it('sin él caen en la SRAM, y al encender ya no están', () => {
    expect(padres(historia({ programa: 'caja', guion: SIN_AT }), 'trozo/caja-o/data')).toEqual([
      ...veces(3, 'objeto/caja-o'),
      ...veces(3, 'sram/data'),
      ...veces(5, null),
    ]);
  });

  it('de `.bss` solo hay un tamaño, que se queda en la SRAM hasta que hay corriente', () => {
    expect(padres(conAt, 'trozo/main-o/bss')).toEqual([
      ...veces(4, 'objeto/main-o'),
      ...veces(2, 'sram/bss'),
      ...veces(5, null),
    ]);
    const que = alo(conAt.slice(0, 1), 'trozo/main-o/bss', ({ explicacion }) => explicacion);
    expect(que).toEqual(['Aquí están `pasos` y `huella`. En el archivo solo está escrito cuánto mide.']);
  });

  it('cada trozo dice su dirección en la memoria en la que está', () => {
    const valor = ({ valor: suyo }: PiezaViva) => suyo;
    expect(alo(conAt.slice(1, 4), 'trozo/caja-o/data', valor)).toEqual([
      '32 bytes, sin colocar',
      '32 bytes, sin colocar',
      '32 bytes en 0x080000E4',
    ]);
    // Delante de `.text` de `main.o` van los 82 bytes de `caja.o`, y empieza en un múltiplo de 4.
    expect(alo(conAt.slice(2, 3), 'trozo/main-o/text', valor)).toEqual(['46 bytes en 0x0800005C']);
  });
});

describe('las secciones que no acaban en ninguna memoria', () => {
  it('las que tira el guion, las que nadie recoge y las que faltaban al pararse', () => {
    const id = 'trozo/caja-o/arm-exidx';
    expect(alEnlazar(DEL_CAPITULO, id)).toBe('16 bytes, descartada');
    const sinDescarte = DEL_CAPITULO.replace('  /DISCARD/ : { *(.ARM.exidx*) }\n', '');
    expect(alEnlazar(sinDescarte, id)).toBe('16 bytes, y nadie la recoge');
    expect(alEnlazar(DEL_CAPITULO.replace('ORIGIN(SRAM)', 'ORIGIN(RAM)'), id)).toBe('16 bytes, sin colocar');
  });

  it('un archivo cuenta lo que le falta por colocar, y lo descartado ya no cuenta', () => {
    const valor = ({ valor: suyo }: PiezaViva) => suyo;
    expect(alo(conAt, 'objeto/caja-o', valor)).toEqual([
      '3 por colocar',
      '3 por colocar',
      '2 por colocar',
      '1 por colocar',
      '1 por colocar',
      'todo colocado',
      ...veces(5, null),
    ]);
    expect(alo(conAt.slice(5, 6), 'objeto/caja-o', ({ partes }) => partes)).toEqual([
      ['trozo/caja-o/arm-exidx'],
    ]);
  });
});

it.each(['caja', 'con-paredes', 'recorrido'] as const)(
  'en «%s», cada sección es una pieza distinta',
  (programa) => {
    const inicial = motor.iniciar({ programa, guion: DEL_CAPITULO });
    const ids = trozosDe(inicial).map(({ id }) => id);
    expect(new Set(ids).size).toBe(PROGRAMAS[programa].entradas.length);
  },
);
