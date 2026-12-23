import { describe, expect, it } from 'vitest';
import {
  destinoDe,
  esTexto,
  indexar,
  mismoSitio,
  nombrar,
  rutaDe,
  sinLasQueEsperanSuSitio,
} from './memoria.ts';
import { bloque, dato, instante, marco } from './_pruebas/fabrica.ts';

const nodo = dato('n/0', {
  nombre: 'bloque 1',
  tipo: 'struct nodo',
  bytes: 16,
  partes: [
    dato('n/0.valor', { nombre: 'valor', valor: '7', bytes: 4 }),
    dato('n/0.siguiente', { nombre: 'siguiente', valor: 'NULL', bytes: 8, desplazamiento: 8 }),
  ],
});
const memoria = indexar(
  instante({
    pila: [
      marco('m1', 'main', [
        dato('m1:v', {
          nombre: 'v',
          tipo: 'int [2]',
          bytes: 8,
          desplazamiento: -32,
          partes: [
            dato('m1:v[0]', { nombre: '[0]', valor: '1', desplazamiento: -32 }),
            dato('m1:v[1]', { nombre: '[1]', valor: '2', desplazamiento: -28 }),
          ],
        }),
        dato('m1:s', {
          nombre: 's',
          tipo: 'char [4]',
          bytes: 4,
          valor: '"Ana"',
          representacion: '416e6100',
        }),
        dato('m1:c', {
          nombre: 'c',
          tipo: 'struct caja',
          bytes: 8,
          partes: [dato('m1:c.alto', { nombre: 'alto', valor: '3' })],
        }),
      ]),
      marco('m2', 'sumar', [dato('m2:a', { nombre: 'a', valor: '1' })]),
    ],
    bloques: [bloque('n', 16, [nodo]), bloque('libre', 8, [], 'liberado')],
    regiones: [
      { id: 'r', nombre: '.data', queGuarda: 'x', datos: [dato('r:g', { nombre: 'g', valor: '9' })] },
    ],
  }),
);

describe('el índice de un instante', () => {
  it('sabe qué se ejecuta y encuentra cualquier dato con su contenedor', () => {
    expect(memoria.activo?.id).toBe('m2');
    expect(memoria.fichas.get('m1:v[1]')?.contenedor.id).toBe('m1');
    expect(memoria.fichas.get('m1:v[1]')?.padre?.id).toBe('m1:v');
    expect(memoria.fichas.get('n/0.valor')?.contenedor.clase).toBe('bloque');
    expect([...memoria.contenedores.keys()]).toEqual(['m1', 'm2', 'r', 'n', 'libre']);
  });

  it('se calcula una vez por instante', () => {
    expect(indexar(memoria.instante)).toBe(memoria);
  });

  it('un puntero señala un dato, un contenedor o un carácter de un texto', () => {
    expect(destinoDe(memoria, 'm1:v')).toEqual({ id: 'm1:v', byte: 0 });
    expect(destinoDe(memoria, 'm1:v[1]')).toEqual({ id: 'm1:v[1]', byte: 0 });
    expect(destinoDe(memoria, 'libre')).toEqual({ id: 'libre', byte: 0 });
    expect(destinoDe(memoria, 'm1:s[2]')).toEqual({ id: 'm1:s', byte: 2 });
    expect(destinoDe(memoria, 'm9:s[2]')).toBeNull();
    expect(destinoDe(memoria, 'm9')).toBeNull();
  });

  it('un array y su primer elemento, o un bloque y su primer campo, son el mismo sitio', () => {
    expect(mismoSitio(memoria, 'm1:v', 'm1:v[0]')).toBe(true);
    expect(mismoSitio(memoria, 'm1:v', 'm1:v[1]')).toBe(false);
    expect(mismoSitio(memoria, 'n', 'n/0')).toBe(true);
    expect(mismoSitio(memoria, 'n', 'n/0.valor')).toBe(true);
    expect(mismoSitio(memoria, 'n', 'n/0.siguiente')).toBe(false);
    expect(mismoSitio(memoria, 'm1:s', 'm1:s[0]')).toBe(true);
    expect(mismoSitio(memoria, 'm1:s', 'm1:s[1]')).toBe(false);
    expect(mismoSitio(memoria, 'perdido', 'perdido')).toBe(true);
  });

  it('si no se sabe dónde está un objeto, un atributo suyo no es el mismo sitio que él', () => {
    const sinSaber = { desplazamiento: null, bytes: null } as const;
    const partes = ['x', 'y'].map((nombre) => dato(`p/0.${nombre}`, { nombre, valor: '1', ...sinSaber }));
    const objeto = dato('p/0', { partes, ...sinSaber });
    const suya = indexar(instante({ bloques: [{ ...bloque('p', 0, [objeto]), bytes: null }] }));
    expect(mismoSitio(suya, 'p', 'p/0')).toBe(true);
    expect(mismoSitio(suya, 'p/0', 'p/0.x')).toBe(false);
    expect(mismoSitio(suya, 'p/0.x', 'p/0.y')).toBe(false);
  });
});

describe('cómo se nombra cada cosa', () => {
  it('la ruta de un dato no repite el bloque del que cuelga', () => {
    expect(rutaDe(memoria, 'm1:v[1]')).toBe('v[1]');
    expect(rutaDe(memoria, 'm1:c.alto')).toBe('c.alto');
    expect(rutaDe(memoria, 'n/0.valor')).toBe('valor');
    expect(rutaDe(memoria, 'nadie')).toBe('nadie');
  });

  it('lo de la función en curso va a secas y lo demás, con su dueño', () => {
    expect(nombrar(memoria, 'm2:a')).toBe('`a`');
    expect(nombrar(memoria, 'm1:v[1]')).toBe('`v[1]` de `main`');
    expect(nombrar(memoria, 'n/0.valor')).toBe('`valor` de bloque 1');
    expect(nombrar(memoria, 'r:g')).toBe('`g`');
  });

  it('un bloque se llama por su orden de nacimiento, diga lo que diga su identificador', () => {
    expect(nombrar(memoria, 'n')).toBe('bloque 1');
    expect(nombrar(memoria, 'n/0')).toBe('bloque 1');
    expect(nombrar(memoria, 'libre')).toBe('bloque 2');
    expect(nombrar(memoria, 'm1')).toBe('`main`');
    expect(nombrar(memoria, 'r')).toBe('.data');
    expect(nombrar(memoria, 'nadie')).toBe('nadie');
  });

  it('un texto se reconoce por su valor o, si aún no lo tiene, por su tipo', () => {
    expect(esTexto(dato('x', { tipo: 'char [8]', bytes: 8, valor: '' }))).toBe(true);
    expect(esTexto(dato('x', { tipo: 'char [8]', bytes: 8, valor: '"Ana"' }))).toBe(true);
    expect(esTexto(dato('x', { tipo: 'int', bytes: 4, valor: '3' }))).toBe(false);
    expect(esTexto(dato('x', { tipo: 'str', bytes: 0, valor: '"Ana"' }))).toBe(false);
  });
});

describe('dos variables en los mismos bytes', () => {
  const [tabla, robin, suelta] = [
    dato('m1/tabla:46', { nombre: 'tabla', bytes: 40, desplazamiento: -64 }),
    dato('m1/robin:51', { nombre: 'robin', bytes: 40, desplazamiento: -64, estado: 'sin-inicializar' }),
    dato('m1/i:52', { nombre: 'i', bytes: 4, desplazamiento: -24, estado: 'sin-inicializar' }),
  ];
  const nombres = (datos: Parameters<typeof sinLasQueEsperanSuSitio>[0]) =>
    sinLasQueEsperanSuSitio(datos).map(({ nombre }) => nombre);

  it('la que aún no ha nacido espera a que la otra se vaya', () => {
    expect(nombres([tabla, robin, suelta])).toEqual(['tabla', 'i']);
    expect(nombres([robin, tabla])).toEqual(['tabla']);
    expect(nombres([robin, suelta])).toEqual(['robin', 'i']);
  });

  it('si ninguna de las dos ha nacido, se ve la primera', () => {
    expect(nombres([{ ...tabla, estado: 'sin-inicializar' }, robin])).toEqual(['tabla']);
  });

  it('dos que están vivas a la vez se ven las dos', () => {
    expect(nombres([tabla, { ...robin, estado: 'vivo' }])).toEqual(['tabla', 'robin']);
  });

  it('la que está justo al lado no le quita el sitio a nadie', () => {
    expect(nombres([tabla, { ...robin, desplazamiento: -24 }])).toEqual(['tabla', 'robin']);
    expect(nombres([tabla, { ...robin, desplazamiento: null }])).toEqual(['tabla', 'robin']);
  });
});
