/** Las escenas de las teselas: por dónde pasan, lo que contestan y lo que explican. */
import { describe, expect, it } from 'vitest';
import type { Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { atender, motor, multiplicar } from './_pruebas/historia.ts';
import { ESCENAS } from './escenas.ts';
import type { Acabado } from './montaje.ts';
import type { EstadoDeTeselas } from './motor.ts';
import type { Producto } from './programa.ts';

it('cada escena empieza donde dice y hace lo que dice', () => {
  expect(Object.fromEntries(ESCENAS.map(({ id, configuracion }) => [id, configuracion]))).toEqual({
    'traer-y-llevar': {
      programa: { que: 'producto', lado: 24, orden: 'ijk', tesela: 1, grande: 0 },
      sitios: [100],
      guion: [
        { tipo: 'avanzar', bucle: 2 },
        { tipo: 'avanzar', bucle: 2 },
        { tipo: 'avanzar', bucle: 1 },
        { tipo: 'avanzar', bucle: 2 },
        { tipo: 'avanzar', bucle: 1 },
        { tipo: 'avanzar', bucle: 1 },
        { tipo: 'avanzar', bucle: 1 },
        { tipo: 'avanzar', bucle: 0 },
        { tipo: 'avanzar', bucle: 0 },
        { tipo: 'avanzar', bucle: -1 },
      ],
    },
    'el-tamano-justo': {
      programa: { que: 'producto', lado: 24, orden: 'ijk', tesela: 2, grande: 0 },
      sitios: [100],
      guion: [
        { tipo: 'avanzar', bucle: -1 },
        { tipo: 'cambiar', cambio: { mando: 'tesela', a: 4 } },
        { tipo: 'avanzar', bucle: -1 },
        { tipo: 'cambiar', cambio: { mando: 'tesela', a: 8 } },
        { tipo: 'avanzar', bucle: -1 },
        { tipo: 'cambiar', cambio: { mando: 'tesela', a: 12 } },
        { tipo: 'avanzar', bucle: -1 },
      ],
    },
    'parece-que-cabe': {
      programa: { que: 'producto', lado: 24, orden: 'ijk', tesela: 2, grande: 0 },
      sitios: [25],
      guion: [
        { tipo: 'avanzar', bucle: -1 },
        { tipo: 'cambiar', cambio: { mando: 'tesela', a: 3 } },
        { tipo: 'avanzar', bucle: -1 },
        { tipo: 'cambiar', cambio: { mando: 'tesela', a: 4 } },
        { tipo: 'avanzar', bucle: -1 },
      ],
    },
    'la-cota': {
      programa: { que: 'producto', lado: 24, orden: 'ijk', tesela: 8, grande: 0 },
      sitios: [100],
      guion: [
        { tipo: 'avanzar', bucle: -1 },
        { tipo: 'cambiar', cambio: { mando: 'orden', a: 'ikj' } },
        { tipo: 'avanzar', bucle: -1 },
        { tipo: 'cambiar', cambio: { mando: 'orden', a: 'kji' } },
        { tipo: 'avanzar', bucle: -1 },
        { tipo: 'cambiar', cambio: { mando: 'orden', a: 'ijk' } },
        { tipo: 'cambiar', cambio: { mando: 'sitio', a: 25 } },
        { tipo: 'avanzar', bucle: -1 },
        { tipo: 'cambiar', cambio: { mando: 'tesela', a: 3 } },
        { tipo: 'avanzar', bucle: -1 },
      ],
    },
    'una-mesa-detras-de-otra': {
      programa: { que: 'producto', lado: 24, orden: 'ijk', tesela: 3, grande: 0 },
      sitios: [25, 450],
      guion: [
        { tipo: 'avanzar', bucle: -1 },
        { tipo: 'cambiar', cambio: { mando: 'grande', a: 12 } },
        { tipo: 'avanzar', bucle: -1 },
      ],
    },
    'la-matriz-que-nunca-se-guarda': {
      programa: { que: 'atencion', posiciones: 24, ancho: 4, manera: 'guardada', tesela: 1 },
      sitios: [100],
      guion: [
        { tipo: 'avanzar', bucle: 2 },
        { tipo: 'avanzar', bucle: 1 },
        { tipo: 'avanzar', bucle: 0 },
        { tipo: 'avanzar', bucle: 2 },
        { tipo: 'avanzar', bucle: 0 },
        { tipo: 'avanzar', bucle: -1 },
        { tipo: 'cambiar', cambio: { mando: 'tesela', a: 8 } },
        { tipo: 'avanzar', bucle: -1 },
        { tipo: 'cambiar', cambio: { mando: 'manera', a: 'sin-guardar' } },
        { tipo: 'avanzar', bucle: 3 },
        { tipo: 'avanzar', bucle: 3 },
        { tipo: 'avanzar', bucle: 2 },
        { tipo: 'avanzar', bucle: 1 },
        { tipo: 'avanzar', bucle: 0 },
        { tipo: 'avanzar', bucle: -1 },
      ],
    },
    libre: {
      programa: { que: 'producto', lado: 24, orden: 'ijk', tesela: 4, grande: 0 },
      sitios: [64],
      guion: [
        { tipo: 'avanzar', bucle: 5 },
        { tipo: 'avanzar', bucle: 2 },
      ],
    },
  });
});

const EXPLICACIONES: Readonly<Record<string, string>> = {
  'traer-y-llevar':
    'Sale 24 veces, y cada uno de A, una. Una fila de A se usa 24 veces seguidas y cabe en la mesa. Un número de B no vuelve a hacer falta hasta la fila siguiente del resultado, y para entonces han pasado por la mesa los otros 575 de B y hace mucho que salió.',
  'el-tamano-justo':
    'De 2 a 8 los viajes bajan de 14 844 a 4608, porque los números que se traen sirven para más cuentas. Con 12 suben a 29 952. La tesela de C tiene entonces 144 números y en la mesa caben 100: cuando se va a usar uno, ya ha salido para hacer sitio a los demás, y así en todas las vueltas. El mejor tamaño es el más grande que cabe, contando también lo que hace falta de A y de B a la vez.',
  'parece-que-cabe':
    'Las de 3, con 10 368. Las de 2 hacen 14 976 y las de 4, 32 904, aunque sus 16 números quepan de sobra. La tesela de C solo se queda quieta si caben con ella una columna de A, el número que la va sustituyendo y dos filas de B, la que se acaba de usar y la siguiente. Con teselas de 3 son 19 números y con teselas de 4, 29: faltan 4 sitios, y por ellos C va y vuelve en casi todas las cuentas.',
  'la-cota':
    'Con 25 sitios, en ningún orden se puede hacer trayendo menos de 5480 números, y con 100, menos de 2565. Depende de la raíz del tamaño de la mesa, y por eso cuatro veces más sitio lo deja en la mitad. Está demostrado que no se puede bajar de ahí, pero no que se pueda llegar: las mejores teselas de cada una traen 9792 y 4032. Cambiar el orden cambia cuántos vuelven, pero ninguno pasa al otro lado de la línea.',
  'una-mesa-detras-de-otra':
    'Del estante a la mesa grande pasan de traerse 5760 números a 3384. A la mesa pequeña llegan 9792 con un nivel y 10 368 con dos, más o menos los mismos, porque dentro de la tesela grande se sigue trabajando de 3 en 3. Cada tamaño de tesela arregla los viajes de una mesa. En la GPU, la memoria compartida hace de mesa pequeña y la L2, de grande.',
  'la-matriz-que-nunca-se-guarda':
    'Salen los mismos: de una manera a la otra ningún número cambia ni en una milmillonésima. La softmax parece necesitar la fila entera, pero le basta con el mayor parecido y la suma, que se van corrigiendo. Los viajes bajan primero de 7200 a 3888, solo por trocear los dos productos. Al dejar de guardar los parecidos bajan a 1584: son 4 viajes menos por cada uno de los 576 parecidos, que se escribía al calcularlo, se leía y se escribía en la softmax y se volvía a leer para usarlo. Con 65 536 posiciones y números `float`, la matriz de parecidos ocuparía 16 GiB, más de lo que cabe en la memoria de esta GPU.',
};

it.each(ESCENAS.filter((escena) => 'prediccion' in escena))('$id explica lo que ha pasado', (escena) => {
  const respuesta = responderEscena(motor, escena);
  expect(respuesta !== null && 'explicacion' in respuesta ? respuesta.explicacion : null).toBe(
    EXPLICACIONES[escena.id],
  );
});

/** La opción que sale con un estado puesto a mano. */
function opcion(id: (typeof ESCENAS)[number]['id'], estado: EstadoDeTeselas): number {
  const escena = ESCENAS.find((una) => una.id === id);
  if (escena === undefined || !('prediccion' in escena)) return Number.NaN;
  const final: Final<EstadoDeTeselas> = { estado, terminada: true };
  return escena.prediccion.segun === 'esta-historia' ? escena.prediccion.correcta([final]) : Number.NaN;
}

describe('la respuesta sale de los viajes', () => {
  const base = multiplicar({ lado: 24 });
  const { programa } = base;
  const acabado = (cambios: Partial<Producto>, traidos: readonly number[], devueltos = [0]): Acabado => ({
    programa: programa.que === 'producto' ? { ...programa, ...cambios } : programa,
    sitios: [100],
    traidos,
    devueltos,
  });
  const con = (...rastro: readonly Acabado[]): EstadoDeTeselas => ({ ...base, rastro });

  it('cuántas veces sale cada número de B', () => {
    const conB = (veces: number): EstadoDeTeselas => ({
      ...base,
      trabajo: {
        hechas: 0,
        mesas: [{ dentro: [], viajes: { traidos: [9999, veces * 576, 9999], devueltos: [] } }],
      },
    });
    expect([1, 1.5, 3, 4, 24].map((veces) => opcion('traer-y-llevar', conB(veces)))).toEqual([0, 1, 1, 2, 2]);
  });

  it('qué pasa al agrandar la tesela, contando la ida y la vuelta', () => {
    expect(
      [800, 850, 1000, 1300, 1400].map((doce) =>
        opcion(
          'el-tamano-justo',
          con(acabado({ tesela: 8 }, [900], [100]), acabado({ tesela: 12 }, [doce], [100])),
        ),
      ),
    ).toEqual([0, 1, 1, 1, 2]);
  });

  it('qué tesela hace menos viajes en la mesa de 25', () => {
    const con3 = (dos: number, tres: number, cuatro: number): EstadoDeTeselas =>
      con(acabado({ tesela: 2 }, [dos]), acabado({ tesela: 3 }, [tres]), acabado({ tesela: 4 }, [cuatro]));
    expect(
      [con3(1, 2, 3), con3(2, 1, 3), con3(3, 2, 1)].map((estado) => opcion('parece-que-cabe', estado)),
    ).toEqual([0, 1, 2]);
  });

  it('cuánto baja el mínimo, que depende del lado de las matrices', () => {
    const conLado = (lado: number): EstadoDeTeselas =>
      con({ ...acabado({ lado }, [0]), sitios: [25] }, { ...acabado({ lado }, [0]), sitios: [100] });
    expect([24, 2].map((lado) => opcion('la-cota', conLado(lado)))).toEqual([1, 2]);
  });

  it('dónde se ahorra al trocear dos veces', () => {
    const conDos = (cerca: number, lejos: number): EstadoDeTeselas =>
      con(acabado({ grande: 0 }, [1000, 1000]), acabado({ grande: 12 }, [cerca, lejos]));
    expect(
      [
        [800, 900],
        [900, 800],
        [800, 800],
        [900, 900],
      ].map(([cerca = 0, lejos = 0]) => opcion('una-mesa-detras-de-otra', conDos(cerca, lejos))),
    ).toEqual([0, 1, 2, 3]);
  });

  it('si cambia el resultado al no guardar los parecidos', () => {
    expect(opcion('la-matriz-que-nunca-se-guarda', atender())).toBe(1);
    expect(opcion('la-matriz-que-nunca-se-guarda', multiplicar())).toBe(0);
  });

  it('un programa que no ha acabado no se puede contar', () => {
    expect(() => opcion('el-tamano-justo', con())).toThrow('Ese programa no ha acabado en esta historia');
  });
});
