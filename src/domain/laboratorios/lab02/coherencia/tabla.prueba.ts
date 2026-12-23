/**
 * La tabla del motor contra las del libro de Nagarajan, Sorin, Hill y Wood (2020).
 *
 * Aquí está escrita otra vez, casilla a casilla, leyendo las suyas: qué se manda, a quién y en qué estado se
 * queda. De las del bus se toman solo las filas de los estados en los que una línea puede quedarse. Al echar una
 * línea en E o en O sus tablas ponen PutM, y aquí van los nombres de su tabla 6.4, PutE y PutO.
 */
import { describe, expect, it } from 'vitest';
import { AJENOS, PROPIOS, TABLAS, estaSola, estadosDe, filaDe, responde, sePuedeLeer } from './tabla.ts';
import type { CasillaAjena, CasillaPropia, Protocolo } from './tabla.ts';

const DESTINOS = { 'quien-la-pide': 'quien la pide', 'la-memoria': 'memoria' } as const;

const propia = ({ mensaje, queda, siEstaSola, conLaLinea }: CasillaPropia): string =>
  `${mensaje === null ? 'usa' : `${mensaje}${conLaLinea ? '+línea' : ''}`}/${queda}${siEstaSola === undefined ? '' : ` o ${siEstaSola}`}`;
const ajena = ({ queda, manda }: CasillaAjena): string =>
  `${manda.length === 0 ? '-' : `a ${manda.map((destino) => DESTINOS[destino]).join(' y ')}`}/${queda}`;

const escrita = (protocolo: Protocolo): readonly (readonly string[])[] =>
  estadosDe(protocolo).map((estado) => {
    const fila = filaDe(protocolo, estado);
    return [
      estado,
      ...PROPIOS.map((suceso) => propia(fila[suceso])),
      ...AJENOS.map((suceso) => ajena(fila[suceso])),
    ];
  });

describe('la tabla de cada protocolo es la del libro, con PutE y PutO aparte de PutM', () => {
  // Estado, el núcleo lee, escribe, hace falta el sitio, GetS de otro, GetM de otro.
  it('MSI: tabla 7.5', () => {
    expect(escrita('msi')).toEqual([
      ['M', 'usa/M', 'usa/M', 'PutM+línea/I', 'a quien la pide y memoria/S', 'a quien la pide/I'],
      ['S', 'usa/S', 'GetM/M', 'usa/I', '-/S', '-/I'],
      ['I', 'GetS/S', 'GetM/M', 'usa/I', '-/I', '-/I'],
    ]);
  });

  it('MESI: tabla 7.11, donde quien echa una línea en E avisa sin mandarla', () => {
    expect(escrita('mesi')).toEqual([
      ['M', 'usa/M', 'usa/M', 'PutM+línea/I', 'a quien la pide y memoria/S', 'a quien la pide/I'],
      ['E', 'usa/E', 'usa/M', 'PutE/I', 'a quien la pide y memoria/S', 'a quien la pide/I'],
      ['S', 'usa/S', 'GetM/M', 'usa/I', '-/S', '-/I'],
      ['I', 'GetS/S o E', 'GetM/M', 'usa/I', '-/I', '-/I'],
    ]);
  });

  it('MOESI: las filas de M y O de la tabla 7.14 y la de E de la 7.11', () => {
    expect(escrita('moesi')).toEqual([
      ['M', 'usa/M', 'usa/M', 'PutM+línea/I', 'a quien la pide/O', 'a quien la pide/I'],
      ['O', 'usa/O', 'GetM/M', 'PutO+línea/I', 'a quien la pide/O', 'a quien la pide/I'],
      ['E', 'usa/E', 'usa/M', 'PutE/I', 'a quien la pide y memoria/S', 'a quien la pide/I'],
      ['S', 'usa/S', 'GetM/M', 'usa/I', '-/S', '-/I'],
      ['I', 'GetS/S o E', 'GetM/M', 'usa/I', '-/I', '-/I'],
    ]);
  });

  it('MESI con directorio: tabla 8.3, donde también hay que avisar al echar una línea en S', () => {
    expect(escrita('directorio')).toEqual([
      ['M', 'usa/M', 'usa/M', 'PutM+línea/I', 'a quien la pide y memoria/S', 'a quien la pide/I'],
      ['E', 'usa/E', 'usa/M', 'PutE/I', 'a quien la pide y memoria/S', 'a quien la pide/I'],
      ['S', 'usa/S', 'GetM/M', 'PutS/I', '-/S', '-/I'],
      ['I', 'GetS/S o E', 'GetM/M', 'usa/I', '-/I', '-/I'],
    ]);
  });
});

describe('lo que significa cada estado (§6.4.1 y figura 6.4)', () => {
  it('todos menos I se pueden leer; M, O y E responden de la línea; M y E no la comparten', () => {
    expect(estadosDe('moesi').filter(sePuedeLeer)).toEqual(['M', 'O', 'E', 'S']);
    expect(estadosDe('moesi').filter(responde)).toEqual(['M', 'O', 'E']);
    expect(estadosDe('moesi').filter(estaSola)).toEqual(['M', 'E']);
  });

  it('un estado que el protocolo no tiene se trata como una copia que no vale', () => {
    expect(filaDe('msi', 'O')).toBe(TABLAS.msi.I);
    expect(filaDe('mesi', 'O')).toBe(TABLAS.mesi.I);
  });
});
