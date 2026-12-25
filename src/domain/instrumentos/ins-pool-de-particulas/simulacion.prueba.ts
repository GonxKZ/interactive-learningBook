import { describe, expect, it } from 'vitest';
import {
  encendidas,
  estaEncendida,
  iniciar,
  laLista,
  lasQueCuentaElJuego,
  reducir,
  UNA_POSICION,
  vidaDe,
} from './simulacion.ts';
import type { Accion, Configuracion, Estado } from './simulacion.ts';

const encender: Accion = { tipo: 'encender' };
const avanzar: Accion = { tipo: 'avanzar' };
const apagar = (casilla: number): Accion => ({ tipo: 'apagar', casilla });
const con = (resto: Partial<Configuracion> = {}): Estado =>
  iniciar({ caben: 5, siNoCabe: 'no-nace', comprueba: true, guion: [], ...resto });
const tras = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => reducir(actual, accion).estado, estado);
const suceso = (estado: Estado, accion: Accion) => reducir(estado, accion).sucesos[0];
const CINCO = [encender, encender, encender, encender, encender];

describe('la lista va dentro de las apagadas', () => {
  it('sale como en el programa: se apagan la 1, la 3 y la 0, y nacen en la 0, la 3 y la 1', () => {
    let estado = tras(con(), ...CINCO, apagar(1), apagar(3), apagar(0));
    expect(laLista(estado)).toEqual([0, 3, 1]);
    const donde = [1, 2, 3].map(() => {
      const nace = suceso(estado, encender);
      estado = tras(estado, encender);
      return nace?.tipo === 'nace' ? nace.casilla : null;
    });
    expect(donde).toEqual([0, 3, 1]);
    expect(suceso(estado, encender)).toEqual({ tipo: 'no-cabe', caben: 5 });
    expect(tras(estado, encender)).toMatchObject({ noNacidas: 1, nacidas: 8 });
  });

  it('con la lista se mira una casilla, y buscando, hasta la primera apagada', () => {
    const estado = tras(con(), ...CINCO, apagar(3), encender);
    expect(estado.miradas).toEqual({ conLista: 6, buscando: 1 + 2 + 3 + 4 + 5 + 4 });
  });

  it('al empezar cada una lleva a la de al lado', () => {
    expect(laLista(con())).toEqual([0, 1, 2, 3, 4]);
    expect(laLista(tras(con(), encender))).toEqual([1, 2, 3, 4]);
  });
});

describe('apagar dos veces la misma', () => {
  const rota = tras(con({ comprueba: false }), encender, apagar(0), apagar(0));

  it('la deja señalándose, y las otras cuatro se pierden', () => {
    expect(rota.casillas[0]).toMatchObject({ queda: 0, siguiente: 0 });
    expect(laLista(rota)).toEqual([0]);
  });

  it('dos chispas nacen en la misma casilla y la tercera sale de la reserva', () => {
    const roja = tras(rota, encender);
    expect(suceso(roja, encender)).toMatchObject({ tipo: 'nace', casilla: 0, chispa: 3, encimaDe: 2 });
    const azul = tras(roja, encender);
    expect(azul).toMatchObject({ libre: UNA_POSICION, tapadas: [{ chispa: 2, casilla: 0 }] });
    expect(suceso(azul, encender)).toEqual({ tipo: 'fuera', chispa: 4, libre: UNA_POSICION, caben: 5 });
    const verde = tras(azul, encender);
    expect(verde.fuera).toEqual([4]);
    expect([encendidas(verde), lasQueCuentaElJuego(verde)]).toEqual([1, 3]);
  });

  it('si se apaga la casilla que comparten, el juego sigue contando la otra hasta que también la apaga', () => {
    const una = tras(rota, encender, encender, apagar(0));
    expect([encendidas(una), lasQueCuentaElJuego(una)]).toEqual([0, 1]);
    expect(lasQueCuentaElJuego(tras(una, apagar(0)))).toBe(0);
  });

  it('comprobándolo no pasa nada', () => {
    const antes = tras(con(), encender, apagar(0));
    expect(reducir(antes, apagar(0))).toEqual({
      estado: antes,
      sucesos: [{ tipo: 'ya-lo-estaba', casilla: 0 }],
    });
  });
});

describe('cuando no caben', () => {
  it('con la lista se sabe sin mirar ninguna, y buscando hay que mirarlas todas', () => {
    const llena = tras(con(), ...CINCO);
    expect(tras(llena, encender).miradas).toEqual({ conLista: 5, buscando: 1 + 2 + 3 + 4 + 5 + 5 });
  });

  it('se corta la que menos le queda, y se miran todas para elegirla', () => {
    const llena = tras(con({ siNoCabe: 'corta' }), ...CINCO);
    // De las cinco primeras, la que menos dura es la segunda.
    expect([1, 2, 3, 4, 5].map(vidaDe)).toEqual([7, 4, 8, 5, 9]);
    const nace = suceso(llena, encender);
    expect(nace).toMatchObject({ tipo: 'nace', casilla: 1, chispa: 6, cortada: { chispa: 2, quedaba: 4 } });
    const cortando = tras(llena, encender);
    expect(cortando).toMatchObject({ cortadas: 1, miradas: { conLista: 10, buscando: 20 } });
    expect(lasQueCuentaElJuego(cortando)).toBe(5);
  });
});

describe('al pasar un fotograma', () => {
  it('se apagan las que llegan a cero, y la de más atrás queda la primera', () => {
    const estado = tras(con(), ...CINCO, avanzar, avanzar, avanzar);
    expect(suceso(estado, avanzar)).toMatchObject({ apagadas: [1], encendidas: [0, 2, 3, 4] });
    const despues = tras(estado, avanzar, avanzar);
    expect(despues.casillas.map(estaEncendida)).toEqual([true, false, true, false, true]);
    expect(laLista(despues)).toEqual([3, 1]);
  });
});

it('una casilla que no existe no cambia nada', () => {
  const estado = con();
  expect(reducir(estado, apagar(9))).toEqual({ estado, sucesos: [{ tipo: 'no-existe', casilla: 9 }] });
  expect(reducir(estado, { tipo: 'seguir' })).toEqual({ estado, sucesos: [{ tipo: 'nada-que-hacer' }] });
});
