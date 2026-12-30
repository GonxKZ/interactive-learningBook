import { describe, expect, it } from 'vitest';
import { componerObjetos } from './objetos.ts';
import type { CampoDeObjeto, InstanteDeObjetos, ObjetoObservado, ValorDeObjeto } from './objetos.ts';

const MAQUINA = { carpeta: '/tmp/ejemplo', casas: ['/home/usuario'], usuario: 'usuario', nombre: 'torre' };

const vale = (texto: string, tipo = 'int'): ValorDeObjeto => ({ tipo, texto, a: null });
const lleva = (a: number, tipo = 'list'): ValorDeObjeto => ({ tipo, texto: '', a });
const objeto = (numero: number, campos: readonly CampoDeObjeto[] = [], vivo = true): ObjetoObservado => ({
  numero,
  tipo: 'list',
  texto: '',
  campos,
  vivo,
});
const instante = (cambios: Partial<InstanteDeObjetos> = {}): InstanteDeObjetos => ({
  archivo: 'nombres.py',
  linea: 3,
  pila: [{ numero: 1, funcion: '<module>', archivo: 'nombres.py', linea: 3, datos: [] }],
  estaticas: [],
  objetos: [],
  devuelto: null,
  salida: '',
  ...cambios,
});
const componer = (visto: InstanteDeObjetos) => {
  const [uno] = componerObjetos([visto], MAQUINA);
  if (uno === undefined) throw new Error('no ha salido ningún instante');
  return uno;
};

describe('lo que lleva cada nombre', () => {
  it('dos nombres que llevan al mismo objeto señalan el mismo bloque, y un número va dentro del suyo', () => {
    const { hilos, dinamica } = componer(
      instante({
        pila: [
          {
            numero: 1,
            funcion: '<module>',
            archivo: 'nombres.py',
            linea: 3,
            datos: [
              { nombre: 'a', linea: 1, valor: lleva(1) },
              { nombre: 'b', linea: 2, valor: lleva(1) },
              { nombre: 'n', linea: 2, valor: vale('7') },
            ],
          },
        ],
        objetos: [objeto(1, [{ nombre: '[0]', valor: vale('5') }])],
      }),
    );
    expect(hilos[0].pila[0]?.datos.map(({ id, valor, apuntaA }) => [id, valor, apuntaA])).toEqual([
      ['marco-1/a:1', '', 'bloque-1'],
      ['marco-1/b:2', '', 'bloque-1'],
      ['marco-1/n:2', '7', null],
    ]);
    expect(dinamica).toEqual([
      {
        id: 'bloque-1',
        bytes: null,
        estado: 'reservado',
        contenido: [
          expect.objectContaining({
            id: 'bloque-1/0',
            nombre: 'bloque 1',
            tipo: 'list',
            desplazamiento: null,
            bytes: null,
            representacion: null,
            partes: [expect.objectContaining({ id: 'bloque-1/0[0]', nombre: '[0]', valor: '5' })],
          }),
        ],
      },
    ]);
  });

  it('un objeto que ha muerto se queda en la lista, vacío, para que los demás no cambien de número', () => {
    const { dinamica } = componer(instante({ objetos: [objeto(1, [], false), objeto(2)] }));
    expect(dinamica.map(({ id, estado, contenido }) => [id, estado, contenido.length])).toEqual([
      ['bloque-1', 'liberado', 0],
      ['bloque-2', 'reservado', 1],
    ]);
  });

  it('dos variables con el mismo nombre y de la misma línea tienen identificadores distintos', () => {
    const { hilos } = componer(
      instante({
        pila: [
          {
            numero: 1,
            funcion: '<module>',
            archivo: 'nombres.py',
            linea: 1,
            datos: [
              { nombre: 'n', linea: 1, valor: vale('7') },
              { nombre: 'n', linea: 1, valor: vale('0') },
            ],
          },
        ],
      }),
    );
    expect(hilos[0].pila[0]?.datos.map(({ id, valor }) => [id, valor])).toEqual([
      ['marco-1/n:1', '7'],
      ['marco-1/n:1#2', '0'],
    ]);
  });

  it('dos campos con el mismo nombre tienen identificadores distintos', () => {
    const repetidos = [
      { nombre: 'valor', valor: vale('1') },
      { nombre: 'valor', valor: vale('2') },
      { nombre: "['a']", valor: vale('3') },
    ];
    const { dinamica, regiones } = componer(
      instante({
        objetos: [objeto(1, repetidos)],
        estaticas: [{ de: 'clase', nombre: 'Nodo', datos: repetidos }],
      }),
    );
    expect(dinamica[0]?.contenido[0]?.partes.map(({ id }) => id)).toEqual([
      'bloque-1/0.valor',
      'bloque-1/0.valor#2',
      "bloque-1/0['a']",
    ]);
    expect(regiones).toMatchObject([
      {
        id: 'region-Nodo',
        nombre: 'Nodo',
        datos: [{ id: 'global/Nodo.valor' }, { id: 'global/Nodo.valor#2' }, {}],
      },
    ]);
  });
});

describe('lo que devuelve una función', () => {
  const devuelve = (valor: ValorDeObjeto, objetos: readonly ObjetoObservado[]) =>
    componer(instante({ devuelto: { marco: 4, valor }, objetos })).devuelto;

  it('un valor se escribe, y un objeto se señala y se dice de qué tipo es', () => {
    expect(devuelve(vale('3'), [])).toEqual({ marco: 'marco-4', valor: '3', apuntaA: null });
    // La función puede decir un tipo más general que el del objeto.
    expect(devuelve(lleva(1, 'object'), [objeto(1)])).toEqual({
      marco: 'marco-4',
      valor: 'list',
      apuntaA: 'bloque-1',
    });
  });

  it('de un objeto con el que no se ha quedado nadie solo se dice el tipo', () => {
    expect(devuelve(lleva(1, 'Cuenta'), [objeto(1, [], false)])).toEqual({
      marco: 'marco-4',
      valor: 'Cuenta',
      apuntaA: null,
    });
  });

  it('si no ha devuelto nada, no está la clave', () => {
    expect(componer(instante())).not.toHaveProperty('devuelto');
  });
});

it('el archivo de un marco solo se dice si no es el del hilo, y lo escrito no delata a la máquina', () => {
  const { hilos, salida } = componer(
    instante({
      pila: [
        { numero: 1, funcion: 'main', archivo: 'otro.py', linea: 8, datos: [] },
        { numero: 2, funcion: 'f', archivo: 'nombres.py', linea: 3, datos: [] },
      ],
      salida: 'File "/tmp/ejemplo/nombres.py", line 3\n',
    }),
  );
  expect(hilos[0].pila).toEqual([
    { id: 'marco-1', funcion: 'main', archivo: 'otro.py', linea: 8, datos: [] },
    { id: 'marco-2', funcion: 'f', linea: 3, datos: [] },
  ]);
  expect(salida).toBe('File "nombres.py", line 3\n');
});
