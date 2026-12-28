import { fc, test as propiedad } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { cabeOtra, conOtra, grupoCon, grupoEn, GRUPOS, vaciasDe } from './corro.ts';
import type { Paso } from './corro.ts';
import { mesaDelCorro } from './instrumento.ts';
import { dondeEsta } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const { motor, escenarios } = mesaDelCorro;

const meter = (clave: string, desde: number): Accion => ({ tipo: 'meter', clave, desde });
const buscar = (clave: string, desde: number): Accion => ({ tipo: 'buscar', clave, desde });
const cambiar = (grupo: number): Accion => ({ tipo: 'cambiar', grupo });
const SEGUIR: Accion = { tipo: 'seguir' };

const unGrupo = fc.nat(8);
const unaClave = fc.constantFrom('a', 'k', 'x', 'z');
probarAccionesDelLector(
  mesaDelCorro,
  fc.oneof(
    { weight: 4, arbitrary: fc.constant(SEGUIR) },
    { weight: 2, arbitrary: fc.tuple(unaClave, unGrupo).map(([clave, desde]) => meter(clave, desde)) },
    { weight: 2, arbitrary: fc.tuple(unaClave, unGrupo).map(([clave, desde]) => buscar(clave, desde)) },
    unGrupo.map(cambiar),
  ),
);

const con = (llenas: readonly number[], paso: Paso = 'creciente', mas: Partial<Configuracion> = {}): Estado =>
  motor.iniciar({
    ...{ paso, grupos: llenas.map((cuantas) => grupoCon(cuantas)) },
    ...{ conocidas: [], trucada: false, guion: [], ...mas },
  });

/** Hace una cosa y sigue hasta que acaba. Devuelve lo que se ha dicho. */
function hasta(estado: Estado, accion: Accion) {
  const dicho: string[] = [];
  let actual = estado;
  for (let toca: Accion | null = accion; toca !== null; toca = actual.enCurso === null ? null : SEGUIR) {
    const paso = motor.reducir(actual, toca);
    dicho.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    actual = paso.estado;
  }
  return { estado: actual, dicho };
}

const LLENOS = Array.from({ length: GRUPOS }, () => 16);

describe('los saltos', () => {
  it('con ocho grupos se pasa por 0, 1, 3, 6, 2, 7, 5 y 4, como dice el capítulo', () => {
    expect(hasta(con(LLENOS), buscar('x', 0)).estado.camino).toEqual([0, 1, 3, 6, 2, 7, 5, 4]);
    expect(hasta(con(LLENOS, 'de-uno-en-uno'), buscar('x', 6)).estado.camino).toEqual([
      ...[6, 7, 0, 1, 2, 3, 4, 5],
    ]);
  });

  propiedad.prop([fc.nat(7), fc.constantFrom<Paso>('creciente', 'de-uno-en-uno')])(
    'se empiece donde se empiece, en ocho intentos se pasa por los ocho',
    (desde, paso) => {
      const camino = Array.from({ length: GRUPOS }, (_, intento) => grupoEn(paso, desde, intento));
      expect(new Set(camino).size).toBe(GRUPOS);
    },
  );
});

describe('meter', () => {
  it('se queda en el primero de su camino en el que cabe', () => {
    const { estado } = hasta(con([16, 16, 0, 16, 0, 0, 5, 0]), meter('a', 0));
    expect(estado.camino).toEqual([0, 1, 3, 6]);
    expect(dondeEsta(estado, 'a')).toBe(6);
    expect(estado).toMatchObject({ miradas: 4, enCurso: null, acabadas: [{ clave: 'a', donde: 6 }] });
  });

  it('gasta antes una vacía que una borrada, y si solo hay borradas, una de esas', () => {
    expect(conOtra(grupoCon(10, 2), 'a')).toEqual(grupoCon(10, 2, ['a']));
    expect(conOtra(grupoCon(14, 2), 'a')).toEqual(grupoCon(14, 1, ['a']));
    expect(cabeOtra(grupoCon(15, 1))).toBe(true);
    expect(cabeOtra(grupoCon(16))).toBe(false);
    expect(vaciasDe(grupoCon(9, 1, ['a', 'b']))).toBe(4);
  });

  it('si no cabe en ninguno, se para después de mirarlos todos', () => {
    const { estado, dicho } = hasta(con(LLENOS), meter('a', 0));
    expect(estado.acabadas).toEqual([{ hace: 'meter', clave: 'a', donde: null }]);
    expect(dicho.at(-1)).toBe('Salta 7 grupos y mira el 4. Era el último que quedaba por mirar.');
  });
});

describe('buscar', () => {
  const k = { conocidas: [{ clave: 'k', desde: 0 }] };
  const laTabla = (primero: Estado['grupos'][number]): Estado => ({
    ...con(LLENOS, 'creciente', k),
    grupos: [primero, grupoCon(12, 0, ['k']), ...LLENOS.slice(2).map((llenas) => grupoCon(llenas))],
  });

  it('una borrada no corta el camino', () => {
    const { estado, dicho } = hasta(laTabla(grupoCon(15, 1)), buscar('k', 0));
    expect(estado.acabadas).toEqual([{ hace: 'buscar', clave: 'k', donde: 1 }]);
    expect(dicho).toEqual([
      'La clave k empieza en el grupo 0. No está, y no queda ninguna casilla vacía. Pudo irse a otro.',
      'Salta un grupo y mira el 1. Ahí está.',
    ]);
  });

  it('una vacía sí, aunque la clave esté más adelante, y se dice dónde está', () => {
    const { estado, dicho } = hasta(laTabla(grupoCon(15)), buscar('k', 0));
    expect(estado.acabadas).toEqual([{ hace: 'buscar', clave: 'k', donde: null }]);
    expect(dicho).toEqual([
      'La clave k empieza en el grupo 0. No está, y queda una casilla vacía, así que se deja de buscar. Pero la clave sí está, en el grupo 1.',
    ]);
  });

  it('si no está, la primera vacía basta para saberlo', () => {
    expect(hasta(con([3, 16, 16, 16, 16, 16, 16, 16]), buscar('x', 0)).dicho).toEqual([
      'La clave x empieza en el grupo 0. No está, y queda una casilla vacía. Al meterla se habría quedado en ella, así que no está en la tabla.',
    ]);
  });
});

describe('cambiar un grupo a mano', () => {
  it('llena el que tiene sitio, y del que no lo tiene vacía seis', () => {
    const lleno = motor.reducir(con([3, ...LLENOS.slice(1)]), cambiar(0)).estado;
    expect(lleno.grupos[0]).toEqual(grupoCon(16));
    expect(lleno.trucada).toBe(false);
    const abierto = motor.reducir(lleno, cambiar(0)).estado;
    expect(abierto.grupos[0]).toEqual(grupoCon(10));
    expect(abierto.trucada).toBe(true);
  });

  it('las claves que se siguen no se borran', () => {
    const { estado } = hasta(con([3, ...LLENOS.slice(1)]), meter('a', 0));
    expect(motor.reducir(estado, cambiar(0)).estado.grupos[0]).toEqual(grupoCon(15, 0, ['a']));
  });
});

describe('lo que se dice', () => {
  const enMarcha = motor.reducir(con(LLENOS), meter('a', 0)).estado;

  it('antes de cada paso', () => {
    expect(motor.describir(meter('a', 2), enMarcha)).toBe('Meter la clave a, que empieza en el grupo 2');
    expect(motor.describir(buscar('a', 2), enMarcha)).toBe('Buscar la clave a, que empieza en el grupo 2');
    expect(motor.describir(SEGUIR, enMarcha)).toBe('Saltar al grupo 1');
    expect(motor.describir(SEGUIR, con(LLENOS))).toBe('Saltar al grupo siguiente');
    expect(motor.describir(cambiar(0), enMarcha)).toBe('Vaciar seis casillas del grupo 0');
    expect(motor.describir(cambiar(0), con([3]))).toBe('Llenar el grupo 0');
  });

  it('después, qué se ha encontrado', () => {
    expect(hasta(con([16, 16, 16, 2, 16, 16, 16, 16]), meter('a', 0)).dicho).toEqual([
      'La clave a empieza en el grupo 0. Está lleno, así que hay que saltar.',
      'Salta un grupo y mira el 1. Está lleno, así que hay que saltar.',
      'Salta 2 grupos y mira el 3. Hay sitio, y ahí se queda.',
    ]);
    const { dicho } = hasta(con([3]), cambiar(0));
    expect(dicho).toEqual(['El grupo 0 se llena.']);
    expect(hasta(con(LLENOS), cambiar(5)).dicho).toEqual([
      'Se vacían seis casillas del grupo 5 sin dejar marca.',
    ]);
  });

  it.each([
    [enMarcha, meter('b', 1), 'Antes hay que acabar con la clave que está en marcha.'],
    [con(LLENOS), SEGUIR, 'No hay ninguna clave en marcha.'],
    [con(LLENOS), cambiar(8), 'Los grupos van del 0 al 7.'],
    [con(LLENOS), meter('a', 8), 'Los grupos van del 0 al 7.'],
    [hasta(con([3]), meter('a', 0)).estado, meter('a', 0), 'La clave a ya está en la tabla.'],
  ])('y lo que no se puede, sin cambiar nada', (estado, accion, dice) => {
    const paso = motor.reducir(estado, accion);
    expect(paso.estado).toBe(estado);
    expect(paso.sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([dice]);
  });
});

describe('las piezas', () => {
  it('un grupo dice qué tiene y adónde se saltó desde él', () => {
    const { estado } = hasta(con([16, 9, 16, 16, 16, 16, 16, 16]), meter('a', 0));
    expect(motor.examinar(estado, 'grupo-0')).toMatchObject({
      valor: '16 llenas',
      relaciones: [{ tipo: 'precede', hacia: 'grupo-1' }],
    });
    expect(motor.examinar(estado, 'grupo-1')).toMatchObject({
      valor: '10 llenas y 6 vacías, y dentro a',
      relaciones: [],
    });
    const conBorrada = { ...estado, grupos: [grupoCon(14, 1), grupoCon(15, 1)] };
    expect(motor.examinar(conBorrada, 'grupo-0')?.valor).toBe('14 llenas, 1 borrada y 1 vacía');
    expect(motor.examinar(conBorrada, 'grupo-1')?.explicacion).toContain('La borrada se puede volver a usar');
    expect(motor.examinar(conBorrada, 'grupo-2')).toBeNull();
  });

  it('la clave dice qué ha mirado y cómo acabó', () => {
    expect(motor.examinar(con(LLENOS), 'clave')).toMatchObject({
      nombre: 'La clave',
      valor: 'todavía ninguna',
    });
    const enMarcha = motor.reducir(con(LLENOS), meter('a', 0)).estado;
    expect(motor.examinar(enMarcha, 'clave')).toMatchObject({
      nombre: 'La clave a',
      valor: 'ha mirado 0',
      explicacion: 'Todavía no ha acabado.',
    });
    expect(motor.examinar(hasta(con(LLENOS), buscar('a', 0)).estado, 'clave')?.explicacion).toBe(
      'Se ha dejado de buscar.',
    );
    const dentro = hasta(con([3]), meter('a', 0)).estado;
    expect(motor.examinar(dentro, 'clave')?.explicacion).toBe('Está en el grupo 0.');
    expect(motor.examinar(dentro, 'miradas')?.valor).toBe('1 grupo');
    expect(motor.examinar(dentro, 'grupo-12')).toBeNull();
  });
});

it('en la primera escena las cuatro acaban juntas o repartidas en tres', () => {
  const [{ configuracion, comparar }] = escenarios;
  const acaban = (una: Configuracion) => {
    let estado = motor.iniciar(una);
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      ({ estado } = motor.reducir(estado, accion));
    }
    return { donde: estado.acabadas.map(({ donde }) => donde), miradas: estado.miradas };
  };
  expect(acaban(configuracion)).toEqual({ donde: [4, 4, 4, 4], miradas: 14 });
  expect(acaban(comparar?.configuracion ?? configuracion)).toEqual({ donde: [6, 4, 5, 4], miradas: 12 });
});
