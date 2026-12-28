import { describe, expect, it } from 'vitest';
import { CORREDORES, correr, DIRECCION, PREDICTORES, UMBRAL } from './predictores.ts';
import type { IdCorredor, Recorrido, Salto } from './predictores.ts';
import { alAzar, delTexto, SI_SON_DISTINTOS } from './tiras.ts';

const repetida = (texto: string, veces: number): readonly Salto[] =>
  Array.from({ length: veces }).flatMap(() => delTexto(texto));

/** Los fallos de cada vuelta a la tira, de principio a fin. */
function fallosPorVuelta(id: IdCorredor, texto: string, vueltas: number): readonly number[] {
  const { aciertos } = correr(id, repetida(texto, vueltas));
  const largo = delTexto(texto).length;
  return Array.from(
    { length: vueltas },
    (_, vuelta) => aciertos.slice(vuelta * largo, (vuelta + 1) * largo).filter((acierto) => !acierto).length,
  );
}
const alFinal = (id: IdCorredor, texto: string): number => fallosPorVuelta(id, texto, 40).at(-1) ?? -1;

describe('un bucle de cuatro vueltas', () => {
  it.each([
    ['siempre-si', 1],
    ['un-bit', 2],
    ['dos-bits', 1],
    ['gshare', 0],
    ['perceptron', 0],
  ] as const)('%s acaba fallando %i de cada cuatro', (id, fallos) => {
    expect(alFinal(id, 'SSSN')).toBe(fallos);
  });
});

describe('las tiras del capítulo', () => {
  it('el contador que empieza en 1 falla cuatro de doce en tres bucles', () => {
    expect(fallosPorVuelta('dos-bits', 'SSSN', 3)).toEqual([2, 1, 1]);
  });

  it('y las falla todas cuando el salto alterna', () => {
    expect(fallosPorVuelta('dos-bits', 'SNSNSNSN', 3)).toEqual([8, 8, 8]);
    expect(alFinal('gshare', 'SNSNSNSN')).toBe(0);
  });

  it('con SSNN el contador falla tres de cada cuatro, empiece donde empiece', () => {
    expect(['SSNN', 'SNNS', 'NNSS', 'NSSN'].map((tira) => alFinal('dos-bits', tira))).toEqual([3, 3, 3, 3]);
    expect(alFinal('gshare', 'SSNN')).toBe(0);
  });

  it('con una N suelta, gshare tarda más en aprender que el contador', () => {
    expect(fallosPorVuelta('dos-bits', 'SSSSSSSN', 3)).toEqual([2, 1, 1]);
    expect(fallosPorVuelta('gshare', 'SSSSSSSN', 3)).toEqual([6, 4, 1]);
  });

  it('ninguna tira de ocho hace que gshare siga peor que el contador cuando ya ha aprendido', () => {
    const tiras = Array.from({ length: 256 }, (_, numero) =>
      numero.toString(2).padStart(8, '0').replaceAll('1', 'S').replaceAll('0', 'N'),
    );
    expect(tiras.filter((tira) => alFinal('gshare', tira) > alFinal('dos-bits', tira))).toEqual([]);
  });
});

describe('un salto que se toma si los dos anteriores han sido distintos', () => {
  const fallosEn = (id: IdCorredor, sitio: string, ultimos = 20): number => {
    const { aciertos } = correr(id, SI_SON_DISTINTOS);
    const suyos = SI_SON_DISTINTOS.flatMap((salto, i) => (salto.sitio === sitio ? [aciertos[i]] : []));
    return suyos.slice(-ultimos).filter((acierto) => acierto === false).length;
  };

  it('gshare acaba sabiéndolo y el perceptrón no', () => {
    expect(fallosEn('gshare', 'C', 8)).toBe(0);
    expect(fallosEn('gshare', 'C')).toBeLessThanOrEqual(1);
    expect(fallosEn('perceptron', 'C')).toBeGreaterThanOrEqual(6);
  });

  it('los otros dos van al azar y no los aprende nadie', () => {
    for (const id of CORREDORES)
      for (const sitio of ['A', 'B']) expect(fallosEn(id, sitio)).toBeGreaterThanOrEqual(5);
  });
});

describe('las piezas de cada uno', () => {
  it('gshare mezcla la dirección con la historia', () => {
    const { entrada } = PREDICTORES.gshare;
    expect(entrada('A', [true, true, true, false])).toBe(DIRECCION.A ^ 0b1110);
    expect(entrada('A', [false, true, true, true])).toBe(DIRECCION.A ^ 0b0111);
  });

  it('los demás buscan solo por la dirección', () => {
    for (const id of ['un-bit', 'dos-bits', 'perceptron'] as const)
      expect(PREDICTORES[id].entrada('B', [true, false, true, false])).toBe(DIRECCION.B);
  });

  it('el perceptrón corrige los pesos como en la tabla del capítulo', () => {
    const { aprender, apostar } = PREDICTORES.perceptron;
    const seTomo = [false, false, false, true];
    const noSeTomo = [false, false, false, false];
    const soloEl = (pesos: readonly number[]) => pesos.slice(0, 2);
    const uno = aprender([0, 0, 0, 0, 0], seTomo, false);
    expect(soloEl(uno)).toEqual([-1, -1]);
    const dos = aprender([-1, -1, 0, 0, 0], noSeTomo, true);
    expect(soloEl(dos)).toEqual([0, -2]);
    expect(apostar([0, -2, 0, 0, 0], seTomo)).toBe(false);
    expect(apostar([0, -2, 0, 0, 0], noSeTomo)).toBe(true);
    expect(aprender([0, -2, 0, 0, 0], noSeTomo, true)).toEqual([0, -2, 0, 0, 0]);
  });

  it('una suma de cero se apuesta a que no', () => {
    expect(PREDICTORES.perceptron.apostar([0, 0, 0, 0, 0], [true, true, true, true])).toBe(false);
  });

  it('solo corrige una suma acertada si no pasa del umbral', () => {
    const { aprender } = PREDICTORES.perceptron;
    const todos = [true, true, true, true];
    expect(aprender([UMBRAL, 0, 0, 0, 0], todos, true)).toEqual([UMBRAL + 1, 1, 1, 1, 1]);
    expect(aprender([UMBRAL + 1, 0, 0, 0, 0], todos, true)).toEqual([UMBRAL + 1, 0, 0, 0, 0]);
  });
});

describe('las tiras', () => {
  it('se escriben con eses y enes', () => {
    expect(delTexto('SN')).toEqual([
      { sitio: 'A', tomado: true },
      { sitio: 'A', tomado: false },
    ]);
  });

  it('los números al azar salen siempre iguales y no se inclinan mucho a un lado', () => {
    const muchos = alAzar(7, 1000);
    expect(alAzar(7, 1000)).toEqual(muchos);
    const caras = muchos.filter((cara) => cara).length;
    expect(caras).toBeGreaterThan(450);
    expect(caras).toBeLessThan(550);
  });

  it('en la de los distintos, el tercero es siempre lo que dice', () => {
    for (let i = 0; i < SI_SON_DISTINTOS.length; i += 3) {
      const [a, b, c] = SI_SON_DISTINTOS.slice(i, i + 3);
      expect([a?.sitio, b?.sitio, c?.sitio]).toEqual(['A', 'B', 'C']);
      expect(c?.tomado).toBe(a?.tomado !== b?.tomado);
    }
  });
});

it('correr de una vez o de salto en salto da lo mismo', () => {
  const tira = repetida('SSNSNNSN', 6);
  for (const id of CORREDORES) {
    const deUnaVez = correr(id, tira);
    const aPasos = tira.reduce<Recorrido | undefined>(
      (antes, salto) => correr(id, [salto], antes),
      undefined,
    );
    expect(aPasos).toEqual(deUnaVez);
  }
});
