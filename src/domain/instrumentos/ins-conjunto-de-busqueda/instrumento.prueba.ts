import { describe, expect, test } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { terminar } from '../../laboratorios/nucleo/_pruebas/terminar.ts';
import { encontradas, VACIO } from './buscar.ts';
import type { Lugar, Programa } from './buscar.ts';
import { conjuntoDeBusqueda, haAcabado, lasQueHay } from './instrumento.ts';
import type { Accion, Estado } from './instrumento.ts';

const { motor, escenarios } = conjuntoDeBusqueda;
probarMesa(conjuntoDeBusqueda);

const SEGUIR: Accion = { tipo: 'seguir' };
const dar = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);
const abrir = (hay: Partial<Programa['hay']>, mas: Partial<Omit<Programa, 'hay'>> = {}): Estado =>
  motor.iniciar({ hay: { ...VACIO, ...hay }, argumento: 'punto', llamada: 'suelta', ...mas });
const contarUna = (estado: Estado, accion: Accion): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');
/** Lo que se cuenta en cada paso, hasta que no queda dónde mirar. */
function contar(estado: Estado): readonly string[] {
  const accion = motor.siguiente(estado);
  return accion === null ? [] : [contarUna(estado, accion), ...contar(dar(estado, accion))];
}

test('mira de dentro afuera, y después por el argumento', () => {
  expect(contar(abrir({ espacio: 'funcion', global: 'funcion', tipo: 'funcion' }))).toEqual([
    'En el bloque de `sonar` no hay ningún `avisar`. Se mira fuera.',
    'En `Alarma` no hay ningún `avisar`. Se mira en su clase base.',
    'En `Base` no hay ningún `avisar`. Se mira fuera.',
    'En `app` hay una función `avisar`. Aquí se para, y ya no se mira más afuera.',
    'Lo que ha encontrado es una función de un espacio de nombres. Se mira también donde se declaró el tipo de `p`.',
    '`p` es un `geo::Punto`, y en `geo` hay otra función `avisar`. Se añade.',
    '`Punto` no tiene ninguna amiga que se llame `avisar`. Ya no queda dónde mirar. Ha encontrado dos, y entre ellas se elige.',
  ]);
});

describe('cómo acaba', () => {
  const alFinal = (estado: Estado): string => contar(estado).at(-1) ?? '';

  test('un método cierra el paso', () => {
    expect(alFinal(abrir({ clase: 'funcion', tipo: 'funcion' }))).toBe(
      'Lo que ha encontrado es un método, y no se mira en ningún sitio más. Ha encontrado una sola, la de `Alarma`.',
    );
  });

  test('una variable, también, y además no se la puede llamar', () => {
    expect(alFinal(abrir({ global: 'variable', tipo: 'funcion' }))).toMatch(
      /^Lo que ha encontrado no es una función.*No compila, porque a una variable `int` no se la puede llamar\.$/u,
    );
  });

  test('si no la ha declarado nadie, no compila', () => {
    expect(alFinal(abrir({}))).toMatch(/No compila, porque no ha encontrado ningún `avisar`\.$/u);
  });

  test('con un `int` se dice que no hay más sitios', () => {
    expect(alFinal(abrir({ espacio: 'funcion' }, { argumento: 'entero' }))).toBe(
      'Se miraría también donde se declaró el tipo de `p`, pero `int` es del lenguaje y no está en ningún espacio de nombres. Ha encontrado una sola, la de `app`.',
    );
  });

  test('con un `std::vector<geo::Punto>` se mira en `std` y en `geo`', () => {
    expect(contar(abrir({ tipo: 'funcion' }, { argumento: 'vector' })).join(' ')).toContain(
      '`p` es un `std::vector<geo::Punto>`. En `std` no se ve ninguna, y en `geo`, sí.',
    );
  });

  test('una amiga es de `geo`, pero mirando en `geo` no se ve', () => {
    expect(contar(abrir({ amiga: 'funcion' })).join(' ')).toContain(
      'en `geo` no se ve ninguna función `avisar`. `Punto` tiene una amiga que se llama `avisar`. Se añade.',
    );
  });
});

describe('poner y quitar', () => {
  const inicial = abrir({ espacio: 'funcion', tipo: 'funcion' });

  test('cada toque cambia lo que hay, y vuelve al principio', () => {
    const toques = (lugar: Lugar): readonly string[] =>
      [1, 2, 3].map((veces) => {
        const estado = dar(
          inicial,
          ...Array.from({ length: veces }, () => ({ tipo: 'cambiar', lugar }) as const),
        );
        return estado.programa.hay[lugar];
      });
    expect(toques('global')).toEqual(['funcion', 'variable', 'nada']);
    expect(toques('clase')).toEqual(['funcion', 'nada', 'funcion']);
    // En `app` no se pone una variable. Una función declarada en el bloque es también de `app`, y no podrían estar las dos.
    expect(toques('espacio')).toEqual(['nada', 'funcion', 'nada']);
  });

  test('si ya se había acabado de buscar, se vuelve a buscar de golpe', () => {
    const final = terminar(motor, inicial);
    expect(lasQueHay(final)).toEqual(['espacio', 'tipo']);
    const tapada = dar(final, { tipo: 'cambiar', lugar: 'bloque' });
    expect(haAcabado(tapada)).toBe(true);
    expect(lasQueHay(tapada)).toEqual(['bloque']);
    expect(contarUna(final, { tipo: 'cambiar', lugar: 'bloque' })).toBe(
      'Ahora hay una función `avisar` en el bloque de `sonar`. Ha encontrado una sola, la del bloque.',
    );
  });

  test('a medias, lo que ya se ha mirado sigue mirado hasta donde haya cambiado algo', () => {
    const aMedias = dar(inicial, SEGUIR, SEGUIR, SEGUIR);
    expect(aMedias.dados).toBe(3);
    expect(dar(aMedias, { tipo: 'cambiar', lugar: 'tipo' }).dados).toBe(3);
    // Con un método en `Alarma` la búsqueda se habría parado en el segundo paso.
    expect(dar(aMedias, { tipo: 'cambiar', lugar: 'clase' }).dados).toBe(2);
  });
});

test('las respuestas salen de las historias', () => {
  const respuestas = escenarios.flatMap(({ configuracion, prediccion }) => {
    if (prediccion?.segun !== 'esta-historia') return [];
    const estado = terminar(motor, motor.iniciar(configuracion));
    return [prediccion.opciones[prediccion.correcta([{ estado, terminada: true }])]];
  });
  expect(respuestas).toEqual(['Dos', 'Solo al método', 'Sí']);
});

test('lo encontrado es lo que dice la búsqueda', () => {
  for (const { configuracion } of escenarios)
    expect(lasQueHay(terminar(motor, motor.iniciar(configuracion)))).toEqual(encontradas(configuracion));
});
