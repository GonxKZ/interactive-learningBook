/** Las reglas de los avisos, una a una. Que son las de Linux se comprueba en `pruebas/lab11/sucesos`. */
import { describe, expect, it } from 'vitest';
import type { ModoDeAviso, Nucleo } from './nucleo.ts';
import {
  abrirNucleo,
  apuntarHecha,
  buzonDe,
  cerrar,
  colgar,
  copiadosSinRecoger,
  hayAlgo,
  leer,
  llegar,
  pedirLectura,
  recogerAvisos,
  recogerHechas,
} from './nucleo.ts';

const BUFER = 512;
const abrir = (modo: ModoDeAviso): Nucleo => abrirNucleo(modo, 4, BUFER);

/** Recoge los avisos una vez detrás de otra, hasta `maximo` cada vez, y devuelve lo que sale en cada una. */
function preguntar(nucleo: Nucleo, veces: number, maximo: number): readonly (readonly number[])[] {
  const salen: (readonly number[])[] = [];
  let actual = nucleo;
  for (let vez = 0; vez < veces; vez += 1) {
    const recogida = recogerAvisos(actual, maximo);
    actual = recogida.nucleo;
    salen.push(recogida.avisos);
  }
  return salen;
}

const conTres = (modo: ModoDeAviso): Nucleo =>
  [2, 0, 1].reduce((nucleo, conexion) => llegar(nucleo, conexion, 10), abrir(modo));

describe('por nivel', () => {
  it('avisa en el orden en que llegó cada una, y repite mientras quede algo', () => {
    expect(preguntar(conTres('nivel'), 2, 8)).toEqual([
      [2, 0, 1],
      [2, 0, 1],
    ]);
  });

  it('si no caben todas, van por turnos', () => {
    expect(preguntar(conTres('nivel'), 3, 2)).toEqual([
      [2, 0],
      [1, 2],
      [0, 1],
    ]);
  });

  it('deja de avisar de la que alguien ha vaciado', () => {
    const { nucleo, leidos } = leer(conTres('nivel'), 0, BUFER);
    expect(leidos).toBe(10);
    expect(preguntar(nucleo, 2, 8)).toEqual([
      [2, 1],
      [2, 1],
    ]);
  });

  it('una que ya está en la lista no se apunta otra vez ni cambia de sitio', () => {
    expect(preguntar(llegar(conTres('nivel'), 2, 5), 1, 8)).toEqual([[2, 0, 1]]);
  });
});

describe('por flanco', () => {
  it('avisa una vez por llegada, aunque quede algo sin leer', () => {
    expect(preguntar(conTres('flanco'), 2, 8)).toEqual([[2, 0, 1], []]);
  });

  it('las que no cupieron siguen en la lista', () => {
    expect(preguntar(conTres('flanco'), 3, 2)).toEqual([[2, 0], [1], []]);
  });

  it('avisa otra vez si llega algo más', () => {
    const { nucleo } = recogerAvisos(conTres('flanco'), 8);
    expect(preguntar(llegar(nucleo, 0, 1), 2, 8)).toEqual([[0], []]);
  });

  it('junta en un solo aviso lo que llega antes de preguntar', () => {
    expect(preguntar(llegar(conTres('flanco'), 0, 99), 1, 8)).toEqual([[2, 0, 1]]);
  });
});

describe('cuando el cliente cuelga', () => {
  it.each(['nivel', 'flanco'] as const)('es un aviso como otro (%s)', (modo) => {
    const nucleo = colgar(abrir(modo), 3);
    expect(hayAlgo(nucleo, 3)).toBe(true);
    expect(preguntar(nucleo, 1, 8)).toEqual([[3]]);
  });

  it('primero se lee lo que quedaba, y después, cero', () => {
    const colgado = colgar(llegar(abrir('nivel'), 3, 7), 3);
    const primera = leer(colgado, 3, BUFER);
    expect(primera.leidos).toBe(7);
    expect(leer(primera.nucleo, 3, BUFER).leidos).toBe(0);
  });
});

describe('leer', () => {
  it('se lleva lo que quepa y deja el resto', () => {
    const { nucleo, leidos } = leer(llegar(abrir('nivel'), 1, 900), 1, BUFER);
    expect(leidos).toBe(BUFER);
    expect(buzonDe(nucleo, 1).bytes).toBe(388);
  });

  it('si no hay nada, lo dice y no cambia nada', () => {
    const nucleo = abrir('nivel');
    expect(leer(nucleo, 1, BUFER)).toEqual({ nucleo, leidos: null });
  });
});

describe('las lecturas pedidas', () => {
  const pedidas = (): Nucleo => [0, 1, 2, 3].reduce(pedirLectura, abrir('terminada'));

  it('se hacen solas al llegar algo, y se apuntan en el orden en que se terminan', () => {
    const nucleo = llegar(llegar(pedidas(), 2, 10), 0, 20);
    expect(nucleo.hechas).toEqual([
      { que: 'lectura', conexion: 2, bytes: 10 },
      { que: 'lectura', conexion: 0, bytes: 20 },
    ]);
    expect(buzonDe(nucleo, 2)).toEqual({ bytes: 0, colgado: false, pedida: false });
    expect(copiadosSinRecoger(nucleo, 0)).toBe(20);
    expect(copiadosSinRecoger(nucleo, 1)).toBe(0);
  });

  it('sin otra lectura pedida, lo siguiente se queda en el sistema hasta que se pida', () => {
    const nucleo = llegar(llegar(pedidas(), 2, 10), 2, 30);
    expect(buzonDe(nucleo, 2).bytes).toBe(30);
    expect(nucleo.hechas).toHaveLength(1);
    expect(pedirLectura(nucleo, 2).hechas).toHaveLength(2);
  });

  it('una lectura no se lleva más de lo que cabe en su búfer', () => {
    const nucleo = llegar(pedidas(), 1, 900);
    expect(nucleo.hechas).toEqual([{ que: 'lectura', conexion: 1, bytes: BUFER }]);
    expect(buzonDe(nucleo, 1).bytes).toBe(388);
  });

  it('si el cliente cuelga, la lectura termina con cero bytes', () => {
    expect(colgar(pedidas(), 1).hechas).toEqual([{ que: 'lectura', conexion: 1, bytes: 0 }]);
  });

  it('no pone nada en la lista de avisos', () => {
    expect(llegar(pedidas(), 1, 5).lista).toEqual([]);
  });

  it('se recogen por orden, hasta las que se pidan', () => {
    const nucleo = apuntarHecha(llegar(llegar(pedidas(), 2, 10), 0, 20), {
      que: 'disco',
      conexion: 3,
      bytes: 0,
    });
    const primera = recogerHechas(nucleo, 2);
    expect(primera.recogidas.map(({ conexion }) => conexion)).toEqual([2, 0]);
    expect(recogerHechas(primera.nucleo, 8).recogidas.map(({ que }) => que)).toEqual(['disco']);
    // Solo cuentan como copiados los bytes que vienen de una conexión.
    expect(copiadosSinRecoger(nucleo, 3)).toBe(0);
  });
});

it('al cerrar una conexión se tira lo que quedaba y no se avisa más de ella', () => {
  const nucleo = cerrar(conTres('nivel'), 0);
  expect(preguntar(nucleo, 1, 8)).toEqual([[2, 1]]);
  expect(hayAlgo(nucleo, 0)).toBe(false);
});

it('una conexión que no existe está vacía', () => {
  expect(buzonDe(abrir('nivel'), 99)).toEqual({ bytes: 0, colgado: false, pedida: false });
});
