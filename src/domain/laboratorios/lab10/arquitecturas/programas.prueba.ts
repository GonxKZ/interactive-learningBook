import { describe, expect, it } from 'vitest';
import { ladoDeCaja } from '../../../particulas/modelo.ts';
import { disponer } from './disposicion.ts';
import type { IdPrograma, Mundo } from './disposicion.ts';
import { cargar, moverFotograma, particulasDe, visitar } from './programas.ts';

const mundo: Mundo = { cuantas: 3, semilla: 7, clases: 3, bytesFrios: 4, barajados: false };

/** Los accesos de una visita, escritos con el nombre de lo que tocan: «L vx», «E y». */
function nombrar(programa: IdPrograma, visita: number): string[] {
  const disposicion = disponer(programa, mundo);
  const { particula } = disposicion.visitas[visita] ?? { particula: -1 };
  const ficha = disposicion.fichas[particula];
  if (ficha === undefined) throw new Error('No existe esa visita');
  const nombres = new Map<number, string>([
    ...ficha.llegar.map(({ direccion }, i): [number, string] => [direccion, `llegar-${i}`]),
    ...(['x', 'y', 'vx', 'vy', 'fx', 'fy', 'brillo'] as const).map((campo): [number, string] => [
      ficha[campo],
      campo,
    ]),
    ...(ficha.regla === null
      ? []
      : (['peso', 'freno', 'ligereza', 'rebote'] as const).map((dato): [number, string] => [
          ficha.regla?.[dato] ?? -1,
          dato,
        ])),
  ]);
  // Una caja enorme: así nadie rebota y se ve lo que se lee siempre.
  const { accesos } = visitar(disposicion, cargar(disposicion, mundo), 1000, visita);
  return accesos.map(
    ({ tipo, direccion }) => `${tipo === 'lectura' ? 'L' : 'E'} ${nombres.get(direccion) ?? '?'}`,
  );
}

// GCC lee los argumentos del último al primero, y el empujón es uno de ellos.
const EMPUJON = ['L fy', 'L fx'];
const CAER = ['L vx', 'E vx', 'L vy', 'E vy'];
const FRENAR = CAER;
const MOVER = ['L x', 'L vx', 'E x', 'L y', 'L vy', 'E y'];
const PAREDES = ['L x', 'L x', 'L y', 'L y'];
const APAGARSE = ['L brillo', 'E brillo'];

describe('lo que hace un programa cada vez que pasa por una partícula', () => {
  it('los objetos siguen el puntero, el puntero a la tabla virtual y la entrada', () => {
    expect(nombrar('objetos', 0)).toEqual([
      ...['L llegar-0', 'L llegar-1', 'L llegar-2'],
      ...EMPUJON,
      ...CAER,
      ...MOVER,
      ...PAREDES,
      ...APAGARSE,
    ]);
  });

  it('el humo, además, frena', () => {
    expect(nombrar('campos', 1)).toEqual([...EMPUJON, ...CAER, ...FRENAR, ...MOVER, ...PAREDES, ...APAGARSE]);
  });

  it('la función de C recibe un puntero y lee cada empujón cuando le hace falta', () => {
    expect(nombrar('tabla', 0)).toEqual([
      ...['L llegar-0', 'L llegar-1'],
      ...['L vx', 'L fx', 'E vx', 'L vy', 'L fy', 'E vy'],
      ...MOVER,
      ...PAREDES,
      ...APAGARSE,
    ]);
  });

  it('en el ECS cada sistema lee lo suyo, y las constantes también son datos', () => {
    expect(nombrar('ecs', 0)).toEqual(['L fx', 'L ligereza', 'E fx', 'L fy', 'L ligereza', 'E fy']);
    expect(nombrar('ecs', 1)).toEqual(['L vx', 'L fx', 'E vx', 'L vy', 'L fy', 'L peso', 'E vy']);
    expect(nombrar('ecs', 4)).toEqual(['L vx', 'L freno', 'E vx', 'L vy', 'L freno', 'E vy']);
    expect(nombrar('ecs', 5)).toEqual(MOVER);
    expect(nombrar('ecs', 8)).toEqual(['L rebote', ...PAREDES, ...APAGARSE]);
  });

  it('una partícula que rebota lee y escribe otra vez su posición y su velocidad, y no lee el brillo', () => {
    const disposicion = disponer('tabla', mundo);
    const { accesos } = visitar(disposicion, cargar(disposicion, mundo), 0, 0);
    // Con la caja a cero, la primera pared no se toca y la segunda sí, en x y en y.
    const deUnEje = 'LLLELELE'; // dos comparaciones, la posición, la velocidad y lo que pierde al rebotar
    expect(accesos.map(({ tipo }) => (tipo === 'lectura' ? 'L' : 'E')).join('')).toMatch(
      new RegExp(`E${deUnEje}${deUnEje}E$`, 'u'),
    );
  });
});

describe('la memoria de un programa', () => {
  it('se carga con los identificadores, las marcas y las cabeceras de malloc', () => {
    const disposicion = disponer('tabla', mundo);
    const memoria = cargar(disposicion, mundo);
    const palabra = (direccion: number) => memoria[(direccion - disposicion.base) / 4];
    const [particulas] = disposicion.bloques.filter(({ id }) => id === 'particulas');
    const inicio = particulas?.direccion ?? 0;
    expect(memoria).toHaveLength((disposicion.hasta - disposicion.base) / 4);
    // 3 elementos de 64 bytes son 192, y con su cabecera, un bloque de 208: 209 con el bit de «el de antes está en uso».
    expect(palabra(inicio - 8)).toBe(209);
    expect(palabra(inicio + 2 * 64)).toBe(2);
    expect(palabra(inicio + 2 * 64 + 4)).toBe(2);
    expect(palabra(inicio + 2 * 64 + 36)).toBe((2 * 2654435761) % 2 ** 32);
  });

  it('guarda los punteros de los objetos y los de sus tablas virtuales', () => {
    const disposicion = disponer('objetos', mundo);
    const memoria = cargar(disposicion, mundo);
    const palabra = (direccion: number) => memoria[(direccion - disposicion.base) / 4];
    const objeto = disposicion.bloques.find(({ id }) => id === 'objeto-2')?.direccion ?? 0;
    const tabla = disposicion.bloques.find(({ id }) => id === 'tabla-virtual-metralla')?.direccion ?? 0;
    expect(palabra((disposicion.fichas[2]?.llegar[0]?.direccion ?? 0) + 0)).toBe(objeto);
    expect(palabra(objeto)).toBe(tabla + 16);
  });

  it('no cambia la que recibe', () => {
    const disposicion = disponer('ecs', mundo);
    const antes = cargar(disposicion, mundo);
    const copia = [...antes];
    const { memoria } = moverFotograma(disposicion, antes, ladoDeCaja(3));
    expect(antes).toEqual(copia);
    expect(particulasDe(disposicion, memoria)).not.toEqual(particulasDe(disposicion, antes));
  });

  it('una visita que no existe no toca nada', () => {
    const disposicion = disponer('ecs', mundo);
    const memoria = cargar(disposicion, mundo);
    expect(visitar(disposicion, memoria, 1, 99)).toEqual({ memoria, accesos: [] });
  });
});
