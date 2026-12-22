import { describe, expect, it } from 'vitest';
import { lineasDe, medidas } from './componentes.ts';
import type { Componente } from './componentes.ts';
import {
  dispersosVacios,
  grupoPara,
  lugarDe,
  poner,
  quienLlevaLaConsulta,
  quitar,
  visitasEnDispersos,
} from './dispersos.ts';
import type { Dispersos } from './dispersos.ts';

const MEDIDAS = medidas(16);

/** Pone componentes con el valor 100 × el turno, para reconocerlos después. */
const con = (
  lista: readonly (readonly [number, Componente])[],
  grupo: readonly Componente[] | null = null,
): Dispersos =>
  lista.reduce(
    (actual, [indice, componente], turno) =>
      poner(actual, { indice, componente, valor: 100 * turno }, MEDIDAS).dispersos,
    dispersosVacios(grupo),
  );

describe('poner', () => {
  it('añade al final y lo apunta en el disperso, sin copiar nada', () => {
    const antes = con([
      [5, 'vida'],
      [2, 'vida'],
    ]);
    const hecho = poner(antes, { indice: 7, componente: 'vida', valor: 9 }, MEDIDAS);
    expect(hecho.dispersos.conjuntos.vida).toEqual({
      densa: [5, 2, 7],
      valores: [0, 100, 9],
      dispersa: [null, null, 1, null, null, 0, null, 2],
    });
    expect(hecho).toMatchObject({
      lugar: 2,
      tapa: null,
      enElGrupo: null,
      movimiento: { copias: 0, bytes: 0 },
    });
    // Una línea del disperso, una de las entidades y una de los valores.
    expect(lineasDe(hecho.movimiento.toques).size).toBe(3);
    expect(hecho.dispersos.conjuntos.dibujo).toBe(antes.conjuntos.dibujo);
  });
});

describe('quitar', () => {
  const tres = con([
    [0, 'dibujo'],
    [1, 'dibujo'],
    [2, 'dibujo'],
  ]);

  it('tapa el hueco con la última', () => {
    const hecho = quitar(tres, { indice: 0, componente: 'dibujo' }, MEDIDAS);
    expect(hecho.dispersos.conjuntos.dibujo).toEqual({
      densa: [2, 1],
      valores: [200, 100],
      dispersa: [null, 1, 0],
    });
    expect(hecho).toMatchObject({ lugar: 0, tapa: 2, movimiento: { copias: 1, bytes: 16 } });
  });

  it('si es la última, solo acorta', () => {
    const hecho = quitar(tres, { indice: 2, componente: 'dibujo' }, MEDIDAS);
    expect(hecho.dispersos.conjuntos.dibujo.densa).toEqual([0, 1]);
    expect(hecho).toMatchObject({ lugar: 2, tapa: null, movimiento: { copias: 0, bytes: 0 } });
    expect(hecho.movimiento.toques).toHaveLength(2);
  });

  it('a quien no lo tiene no le quita nada', () => {
    expect(quitar(tres, { indice: 9, componente: 'dibujo' }, MEDIDAS).dispersos).toBe(tres);
    expect(quitar(tres, { indice: 0, componente: 'vida' }, MEDIDAS).dispersos).toBe(tres);
  });
});

describe('un grupo', () => {
  const DE = ['posicion', 'velocidad'] as const;
  // La 0 solo tiene posición; la 1 y la 2 tienen las dos cosas.
  const agrupados = con(
    [
      [0, 'posicion'],
      [1, 'posicion'],
      [2, 'posicion'],
      [2, 'velocidad'],
      [1, 'velocidad'],
    ],
    DE,
  );

  it('lleva delante a las que lo tienen todo, y en el mismo orden', () => {
    expect(agrupados.grupo?.cuantas).toBe(2);
    expect(agrupados.conjuntos.posicion.densa).toEqual([2, 1, 0]);
    expect(agrupados.conjuntos.velocidad.densa).toEqual([2, 1]);
    // Cada valor ha viajado con su entidad.
    expect(agrupados.conjuntos.posicion.valores).toEqual([200, 100, 0]);
    expect(agrupados.conjuntos.velocidad.valores).toEqual([300, 400]);
  });

  it('al entrar una, cuenta lo que se ha movido en los conjuntos en los que no estaba en su sitio', () => {
    const hecho = poner(agrupados, { indice: 0, componente: 'velocidad', valor: 1 }, MEDIDAS);
    // Ya iba detrás de las dos en ambos.
    expect(hecho).toMatchObject({ lugar: 2, enElGrupo: { copias: 0, bytes: 0 } });
    const otra = con([[3, 'posicion']], DE);
    const conDos = poner(
      poner(otra, { indice: 4, componente: 'posicion', valor: 2 }, MEDIDAS).dispersos,
      { indice: 4, componente: 'velocidad', valor: 3 },
      MEDIDAS,
    );
    // La 4 pasa delante de la 3 en las posiciones: se copian las dos, de 8 bytes.
    expect(conDos.enElGrupo).toMatchObject({ copias: 2, bytes: 16 });
    expect(conDos.dispersos.conjuntos.posicion.densa).toEqual([4, 3]);
  });

  it('al salir una, se cambia por la última de dentro y después se quita', () => {
    const hecho = quitar(agrupados, { indice: 2, componente: 'velocidad' }, MEDIDAS);
    expect(hecho.dispersos.grupo?.cuantas).toBe(1);
    expect(hecho.dispersos.conjuntos.posicion.densa).toEqual([1, 2, 0]);
    expect(hecho.dispersos.conjuntos.velocidad.densa).toEqual([1]);
    expect(hecho.enElGrupo).toMatchObject({ copias: 4, bytes: 32 });
    expect(hecho.movimiento).toMatchObject({ copias: 4, bytes: 32 });
  });

  it('quitarle algo suyo a una que no está dentro no lo toca', () => {
    const hecho = quitar(agrupados, { indice: 0, componente: 'posicion' }, MEDIDAS);
    expect(hecho).toMatchObject({ enElGrupo: null });
    expect(hecho.dispersos.grupo?.cuantas).toBe(2);
  });

  it('ni poner o quitar algo que no es suyo', () => {
    const conVida = poner(agrupados, { indice: 1, componente: 'vida', valor: 1 }, MEDIDAS);
    expect(conVida.enElGrupo).toBeNull();
    const sinVida = quitar(conVida.dispersos, { indice: 1, componente: 'vida' }, MEDIDAS);
    expect(sinVida.enElGrupo).toBeNull();
    expect(sinVida.dispersos.grupo).toEqual(agrupados.grupo);
  });

  it('solo sirve para la consulta que pide justo lo suyo', () => {
    expect(grupoPara(agrupados, ['velocidad', 'posicion'])).toBe(agrupados.grupo);
    expect(grupoPara(agrupados, ['posicion'])).toBeNull();
    expect(grupoPara(agrupados, ['posicion', 'vida'])).toBeNull();
    expect(grupoPara(con([]), DE)).toBeNull();
  });

  it('se recorre sin preguntar nada, del final al principio', () => {
    const visitas = visitasEnDispersos(agrupados, DE, MEDIDAS);
    expect(visitas.map(({ indice, lugar, encaja }) => [indice, lugar, encaja])).toEqual([
      [1, 1, true],
      [2, 0, true],
    ]);
    expect(visitas.every(({ preguntas }) => preguntas.length === 0)).toBe(true);
  });
});

describe('consultar sin grupo', () => {
  const sueltos = con([
    [0, 'posicion'],
    [1, 'posicion'],
    [2, 'posicion'],
    [2, 'velocidad'],
    [0, 'velocidad'],
    [2, 'vida'],
    [1, 'vida'],
  ]);

  it('lo lleva el conjunto más corto, y si empatan, el primero que se pide', () => {
    expect(quienLlevaLaConsulta(sueltos, ['posicion', 'velocidad'])).toBe('velocidad');
    expect(quienLlevaLaConsulta(sueltos, ['velocidad', 'vida'])).toBe('velocidad');
    expect(quienLlevaLaConsulta(sueltos, ['vida', 'velocidad'])).toBe('vida');
    expect(quienLlevaLaConsulta(sueltos, ['posicion', 'veneno'])).toBe('veneno');
  });

  it('pregunta a los demás, y para en cuanto uno dice que no', () => {
    const visitas = visitasEnDispersos(sueltos, ['posicion', 'velocidad', 'vida'], MEDIDAS);
    expect(visitas.map(({ indice, encaja, preguntas }) => ({ indice, encaja, preguntas }))).toEqual([
      {
        indice: 0,
        encaja: false,
        preguntas: [
          { componente: 'posicion', esta: true },
          { componente: 'vida', esta: false },
        ],
      },
      {
        indice: 2,
        encaja: true,
        preguntas: [
          { componente: 'posicion', esta: true },
          { componente: 'vida', esta: true },
        ],
      },
    ]);
    // La que no encaja no lee ningún valor.
    expect(visitas[0]?.toques.some(({ array }) => array.endsWith('valores'))).toBe(false);
    expect(visitas[1]?.toques.filter(({ array }) => array.endsWith('valores'))).toHaveLength(3);
  });

  it('con un solo componente no hay a quién preguntar', () => {
    expect(visitasEnDispersos(sueltos, ['vida'], MEDIDAS).map(({ indice }) => indice)).toEqual([1, 2]);
    expect(lugarDe(sueltos, 'vida', 0)).toBeNull();
  });
});
