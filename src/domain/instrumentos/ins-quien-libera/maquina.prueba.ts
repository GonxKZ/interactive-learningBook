import { describe, expect, it } from 'vitest';
import { aplicar, compilar, empezar } from './maquina.ts';
import type { Accion, Configuracion, Estado, Linea } from './maquina.ts';

const a: Linea = { hace: 'crear', en: 'a' };
const b: Linea = { hace: 'crear', en: 'b' };
const mirarA: Linea = { hace: 'mirar', cual: 'a' };
const hueco = (id: string): Linea => ({ hace: 'hueco', id });

const con = (lineas: readonly Linea[], resto: Partial<Configuracion> = {}): Configuracion => ({
  lineas,
  falla: false,
  puestos: [],
  ...resto,
});
const seguir: Accion = { tipo: 'seguir' };
const correr = (estado: Estado): Estado =>
  estado.fin === null ? correr(aplicar(estado, seguir).estado) : estado;
const acabar = (configuracion: Configuracion) => correr(empezar(configuracion));
const libera = (hueco_: string, variable: string) => ({ hueco: hueco_, variable });

describe('un programa que lo hace bien', () => {
  it('termina sin perder nada', () => {
    const final = acabar(con([a, mirarA, hueco('1')], { puestos: [libera('1', 'a')] }));
    expect(final.fin).toEqual({ como: 'limpio' });
    expect(final.trozos).toEqual([{ nombre: 'a', liberado: true }]);
  });

  it('avanza una línea cada vez y pasa de largo por los huecos vacíos', () => {
    const inicial = empezar(con([a, hueco('1'), mirarA]));
    expect(inicial.ahora).toBe(0);
    const trasCrear = aplicar(inicial, seguir);
    expect(trasCrear.sucesos).toEqual([{ tipo: 'crea', variable: 'a' }]);
    expect(trasCrear.estado.ahora).toBe(1);
    expect(aplicar(trasCrear.estado, seguir).sucesos).toEqual([{ tipo: 'usa', variable: 'a', trozo: 'a' }]);
  });
});

describe('las fugas', () => {
  it('lo que queda sin liberar al salir se ha perdido', () => {
    const final = acabar(con([a, b, hueco('1')], { puestos: [libera('1', 'b')] }));
    expect(final.fin).toEqual({ como: 'fuga', trozos: ['a'] });
  });

  it('se cuentan todas, en el orden en que se pidieron', () => {
    expect(acabar(con([a, b])).fin).toEqual({ como: 'fuga', trozos: ['a', 'b'] });
  });
});

describe('las copias', () => {
  const copiar: Linea = { hace: 'copiar', en: 'c', de: 'a' };

  it('guardan la misma dirección, y por cualquiera de las dos se libera', () => {
    const final = acabar(con([a, copiar, hueco('1')], { puestos: [libera('1', 'c')] }));
    expect(final.variables).toEqual([
      { nombre: 'a', trozo: 'a' },
      { nombre: 'c', trozo: 'a' },
    ]);
    expect(final.fin).toEqual({ como: 'limpio' });
  });

  it('liberar por las dos es liberar dos veces el mismo trozo', () => {
    const final = acabar(con([a, copiar, hueco('1')], { puestos: [libera('1', 'a'), libera('1', 'c')] }));
    expect(final.fin).toEqual({ como: 'doble-liberacion', variable: 'c', trozo: 'a', donde: 3 });
  });
});

describe('copiar una dirección que ya no vale', () => {
  it('también es usarla: desde C23, un puntero a algo que ya no existe no se puede ni leer', () => {
    const final = acabar(
      con([a, hueco('1'), { hace: 'copiar', en: 'c', de: 'a' }], { puestos: [libera('1', 'a')] }),
    );
    expect(final.fin).toEqual({ como: 'uso-tras-liberar', variable: 'a', trozo: 'a', donde: 2 });
    expect(final.variables).toEqual([{ nombre: 'a', trozo: 'a' }]);
  });
});

describe('prestar y ceder', () => {
  const guardarB: Linea = { hace: 'guardar', cual: 'b' };

  it('quien recibe un trozo prestado lo deja como estaba', () => {
    const { trozos } = aplicar(aplicar(empezar(con([a, mirarA])), seguir).estado, seguir).estado;
    expect(trozos).toEqual([{ nombre: 'a', liberado: false }]);
  });

  it('guardar se lo queda y lo libera', () => {
    const final = acabar(con([b, guardarB]));
    expect(final.trozos).toEqual([{ nombre: 'b', liberado: true }]);
    expect(final.fin).toEqual({ como: 'limpio' });
  });

  it('liberar lo que ya se había cedido es liberarlo dos veces', () => {
    const final = acabar(con([b, guardarB, hueco('1')], { puestos: [libera('1', 'b')] }));
    expect(final.fin).toEqual({ como: 'doble-liberacion', variable: 'b', trozo: 'b', donde: 2 });
  });

  it('mirar algo ya liberado es usarlo después de liberar', () => {
    const final = acabar(con([a, hueco('1'), mirarA], { puestos: [libera('1', 'a')] }));
    expect(final.fin).toEqual({ como: 'uso-tras-liberar', variable: 'a', trozo: 'a', donde: 2 });
  });

  it('ceder algo ya liberado también, porque guardar empieza por leerlo', () => {
    const final = acabar(con([b, hueco('1'), guardarB], { puestos: [libera('1', 'b')] }));
    expect(final.fin?.como).toBe('uso-tras-liberar');
  });
});

describe('la salida de en medio', () => {
  const salida: Linea = { hace: 'si-falla', dentro: [hueco('mal'), { hace: 'salir' }] };
  const lineas = [a, salida, mirarA, hueco('bien')];

  it('si no falla, se salta entera', () => {
    const final = acabar(con(lineas, { puestos: [libera('bien', 'a')] }));
    expect(final.fin).toEqual({ como: 'limpio' });
  });

  it('si falla, solo cuenta lo que se libera dentro', () => {
    const puestos = [libera('bien', 'a')];
    expect(acabar(con(lineas, { falla: true, puestos })).fin).toEqual({ como: 'fuga', trozos: ['a'] });
    const arreglado = [...puestos, libera('mal', 'a')];
    expect(acabar(con(lineas, { falla: true, puestos: arreglado })).fin).toEqual({ como: 'limpio' });
  });

  it('dice por dónde sigue', () => {
    const enLaPregunta = aplicar(empezar(con(lineas)), seguir).estado;
    expect(aplicar(enLaPregunta, seguir).sucesos).toEqual([{ tipo: 'comprueba', falla: false }]);
    expect(aplicar(enLaPregunta, seguir).estado.ahora).toBe(3);
  });
});

describe('compilar', () => {
  it('pone cada free en su hueco, en el orden en que se colocaron, y quita los huecos', () => {
    const configuracion = con([a, b, hueco('1'), mirarA, hueco('2')], {
      puestos: [libera('2', 'a'), libera('1', 'b'), libera('2', 'b')],
    });
    expect(compilar(configuracion)).toEqual([
      a,
      b,
      { hace: 'liberar', cual: 'b', hueco: '1' },
      mirarA,
      { hace: 'liberar', cual: 'a', hueco: '2' },
      { hace: 'liberar', cual: 'b', hueco: '2' },
    ]);
  });

  it('la pregunta sabe cuántas líneas hay que saltar', () => {
    const lineas: readonly Linea[] = [
      a,
      { hace: 'si-falla', dentro: [hueco('1'), { hace: 'salir' }] },
      mirarA,
    ];
    expect(compilar(con(lineas))[1]).toEqual({ hace: 'preguntar', salta: 1 });
    expect(compilar(con(lineas, { puestos: [libera('1', 'a')] }))[1]).toEqual({
      hace: 'preguntar',
      salta: 2,
    });
  });
});

describe('colocar y quitar free', () => {
  const inicial = empezar(con([a, hueco('1'), b, hueco('2')]));
  const poner = (donde: string, variable: string): Accion => ({ tipo: 'poner', hueco: donde, variable });

  it('coloca, y el programa vuelve a empezar', () => {
    const { estado, sucesos } = aplicar(aplicar(inicial, seguir).estado, poner('2', 'a'));
    expect(sucesos).toEqual([{ tipo: 'pone', hueco: '2', variable: 'a' }]);
    expect(estado).toEqual(empezar(con([a, hueco('1'), b, hueco('2')], { puestos: [libera('2', 'a')] })));
  });

  it('volver a colocarlo lo quita', () => {
    const puesto = aplicar(inicial, poner('2', 'a')).estado;
    const { estado, sucesos } = aplicar(puesto, poner('2', 'a'));
    expect(sucesos).toEqual([{ tipo: 'quita', hueco: '2', variable: 'a' }]);
    expect(estado).toEqual(inicial);
  });

  it('en dos huecos distintos caben los dos', () => {
    const estado = aplicar(aplicar(inicial, poner('1', 'a')).estado, poner('2', 'a')).estado;
    expect(estado.configuracion.puestos).toEqual([libera('1', 'a'), libera('2', 'a')]);
  });

  it.each([
    ['3', 'a', 'hueco-desconocido'],
    ['1', 'b', 'aun-no-existe'],
    ['2', 'z', 'aun-no-existe'],
  ])('en el hueco %s no se puede liberar %s: %s', (donde, variable, razon) => {
    const { estado, sucesos } = aplicar(inicial, poner(donde, variable));
    expect(estado).toBe(inicial);
    expect(sucesos).toEqual([{ tipo: 'no-procede', razon, hueco: donde, variable }]);
  });

  it('en un hueco de la salida mala solo existe lo declarado antes de ella', () => {
    const conSalida = empezar(
      con([a, { hace: 'si-falla', dentro: [hueco('mal'), { hace: 'salir' }] }, b, hueco('bien')]),
    );
    expect(aplicar(conSalida, poner('mal', 'b')).sucesos[0].tipo).toBe('no-procede');
    expect(aplicar(conSalida, poner('mal', 'a')).sucesos[0].tipo).toBe('pone');
    expect(aplicar(conSalida, poner('bien', 'b')).sucesos[0].tipo).toBe('pone');
  });
});

describe('cambiar de camino', () => {
  const conSalida = [a, { hace: 'si-falla', dentro: [{ hace: 'salir' }] }] as const;

  it('vuelve a empezar por el otro', () => {
    const { estado, sucesos } = aplicar(empezar(con(conSalida)), { tipo: 'camino', falla: true });
    expect(sucesos).toEqual([{ tipo: 'cambia-de-camino', falla: true }]);
    expect(estado).toEqual(empezar(con(conSalida, { falla: true })));
  });

  it('no hace nada si ya iba por él, o si el programa solo tiene uno', () => {
    const inicial = empezar(con(conSalida));
    const repetida = aplicar(inicial, { tipo: 'camino', falla: false });
    expect(repetida.estado).toBe(inicial);
    expect(repetida.sucesos).toEqual([{ tipo: 'no-procede', razon: 'mismo-camino' }]);
    const recto = empezar(con([a]));
    expect(aplicar(recto, { tipo: 'camino', falla: true })).toEqual({
      estado: recto,
      sucesos: [{ tipo: 'no-procede', razon: 'un-solo-camino' }],
    });
  });
});

describe('los bordes', () => {
  it('después de acabar no se puede seguir', () => {
    const final = acabar(con([a]));
    const { estado, sucesos } = aplicar(final, seguir);
    expect(estado).toBe(final);
    expect(sucesos).toEqual([{ tipo: 'no-procede', razon: 'terminado' }]);
  });

  it.each<[string, readonly Linea[]]>([
    ['mira', [mirarA]],
    ['copia', [{ hace: 'copiar', en: 'c', de: 'a' }]],
    ['guarda', [{ hace: 'guardar', cual: 'a' }]],
  ])('un programa que %s una variable sin declarar no se puede empezar', (_, lineas) => {
    expect(() => empezar(con(lineas))).toThrow('`a` se usa antes de declararla');
  });

  it('ni uno que declara dos veces la misma', () => {
    expect(() => empezar(con([a, a]))).toThrow('`a` se declara dos veces');
  });
});
