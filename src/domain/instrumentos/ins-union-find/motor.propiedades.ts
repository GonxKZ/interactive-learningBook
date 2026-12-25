import { fc } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { alturaDe } from './conjuntos.ts';
import { mesaDelBosque } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const { motor, escenarios } = mesaDelBosque;

const unir = (uno: number, otro: number): Accion => ({ tipo: 'unir', uno, otro });
const buscar = (quien: number): Accion => ({ tipo: 'buscar', quien });

const quien = fc.oneof({ weight: 12, arbitrary: fc.nat(15) }, fc.constantFrom(-1, 16, 1.5));
probarAccionesDelLector(
  mesaDelBosque,
  fc.oneof(
    { weight: 4, arbitrary: fc.tuple(quien, quien).map(([uno, otro]) => unir(uno, otro)) },
    quien.map(buscar),
  ),
);

const NADA: Configuracion = { cuantos: 5, porRango: false, aplanando: false, guion: [] };

const desde = (configuracion: Partial<Configuracion>, ...acciones: readonly Accion[]): Estado => {
  let estado = motor.iniciar({ ...NADA, ...configuracion });
  for (const accion of acciones) ({ estado } = motor.reducir(estado, accion));
  return estado;
};

const loQueDice = (estado: Estado, accion: Accion): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

const alFinal = (id: string, otra = false): Estado => {
  const escena = escenarios.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`no hay ninguna escena «${id}»`);
  const { configuracion, comparar, preparacion = [] } = escena;
  let estado = motor.iniciar(otra ? (comparar?.configuracion ?? configuracion) : configuracion);
  for (const accion of preparacion) ({ estado } = motor.reducir(estado, accion));
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
};

describe('unir', () => {
  it('hace dos búsquedas, y cuenta los enlaces de las dos', () => {
    const estado = desde({}, unir(0, 1), unir(0, 2), unir(3, 0));
    // 0 → 1 → 2, y el 3 cuelga del 2. Para la segunda se sube un enlace, y para la tercera, dos.
    expect(estado.padre).toEqual([1, 2, 2, 2, 4]);
    expect(estado).toMatchObject({ enlaces: 3, busquedas: 6 });
  });

  it('si ya estaban juntos, busca y no cambia ningún enlace', () => {
    const estado = desde({}, unir(0, 1), unir(1, 0));
    expect(estado.padre).toEqual([1, 1, 2, 3, 4]);
    expect(estado).toMatchObject({ enlaces: 1, busquedas: 4 });
    expect(loQueDice(desde({}, unir(0, 1)), unir(1, 0))).toContain(
      'Los dos llegan al 1, así que ya estaban juntos.',
    );
  });

  it('con el rango, la cadena no llega a hacerse', () => {
    const uniones = [unir(0, 1), unir(0, 2), unir(0, 3), unir(0, 4)];
    expect(alturaDe(desde({}, ...uniones).padre)).toBe(4);
    const conRango = desde({ porRango: true }, ...uniones);
    expect(conRango.padre).toEqual([1, 1, 1, 1, 1]);
    expect(conRango.rango).toEqual([0, 1, 0, 0, 0]);
  });

  it('quien no existe no se une, y lo dice', () => {
    const estado = desde({});
    expect(motor.reducir(estado, unir(0, 9)).estado).toBe(estado);
    expect(loQueDice(estado, unir(0, 9))).toBe('No hay ningún elemento que sea el 9.');
    expect(loQueDice(estado, buscar(-1))).toBe('No hay ningún elemento que sea el -1.');
  });
});

describe('buscar', () => {
  const cadena = [unir(0, 1), unir(0, 2), unir(0, 3), unir(0, 4)];

  it('sin aplanar cuesta lo mismo cada vez', () => {
    const estado = desde({}, ...cadena);
    const una = motor.reducir(estado, buscar(0)).estado;
    expect(una.enlaces - estado.enlaces).toBe(4);
    expect(motor.reducir(una, buscar(0)).estado.enlaces - una.enlaces).toBe(4);
    expect(una.padre).toEqual(estado.padre);
  });

  it('aplanando, la segunda vez cuesta un enlace, y también a los que estaban en el camino', () => {
    const estado = desde({ aplanando: true }, ...cadena);
    // Siempre se ha preguntado por el 0: es el único que no está en la cadena.
    expect(estado.padre).toEqual([3, 2, 3, 4, 4]);
    const una = motor.reducir(estado, buscar(1)).estado;
    expect(una.padre).toEqual([3, 4, 4, 4, 4]);
    expect(motor.reducir(una, buscar(2)).estado.enlaces - una.enlaces).toBe(1);
  });
});

describe('cómo se cuenta', () => {
  const cadena = desde({ aplanando: true }, unir(3, 4), unir(2, 3), unir(1, 2));

  it('la búsqueda dice por dónde pasa y quién se queda colgando del jefe', () => {
    expect(loQueDice(desde({}, unir(0, 1), unir(0, 2), unir(0, 3)), buscar(0))).toBe(
      'Del 0 se sube por el 1 y el 2 hasta el 3, que es su jefe. Son tres enlaces.',
    );
    const larga = desde({ aplanando: false }, unir(0, 1), unir(0, 2), unir(0, 3), unir(0, 4));
    expect(loQueDice({ ...larga, aplanando: true }, buscar(0))).toBe(
      'Del 0 se sube por el 1, el 2 y el 3 hasta el 4, que es su jefe. Son cuatro enlaces. A la vuelta, el 0, el 1 y el 2 se quedan colgando de él.',
    );
    const corta = { ...larga, aplanando: true };
    expect(loQueDice(corta, buscar(2))).toContain('A la vuelta, el 2 se queda colgando de él.');
    expect(loQueDice(cadena, buscar(4))).toBe('El 4 se apunta a sí mismo, así que es el jefe de su grupo.');
    expect(loQueDice(cadena, buscar(3))).toBe('Del 3 se sube al 4, que es su jefe. Es un enlace.');
  });

  it('la unión dice por qué cuelga uno y no el otro', () => {
    expect(loQueDice(desde({}), unir(0, 1))).toContain('El 0 pasa a colgar del 1.');
    const conRango = desde({ porRango: true });
    expect(loQueDice(conRango, unir(0, 1))).toContain(
      'Los dos tienen el mismo rango. El 0 pasa a colgar del 1, que ahora tiene rango 1.',
    );
    expect(loQueDice(motor.reducir(conRango, unir(0, 1)).estado, unir(0, 2))).toContain(
      'El 2 tiene menos rango que el 1, y cuelga de él.',
    );
  });

  it('antes de hacerlo dice qué se va a hacer', () => {
    expect(motor.describir(unir(0, 3), cadena)).toBe('Unir el 0 con el 3');
    expect(motor.describir(buscar(2), cadena)).toBe('Buscar al jefe del 2');
  });

  it('cada suceso cita el camino y las piezas que cambian', () => {
    const [sube, , cuelga] = motor.reducir(desde({}, unir(0, 1)), unir(0, 2)).sucesos;
    expect(sube?.piezas).toEqual(['elemento-0', 'elemento-1', 'enlaces']);
    expect(cuelga?.piezas).toEqual(['elemento-0', 'elemento-1', 'elemento-2', 'padre', 'altura']);
  });
});

describe('las escenas', () => {
  it('la fila cuesta 21 enlaces sin cuidado y 6 por rango', () => {
    expect(escenarios.map(({ id }) => id)).toEqual(['en-fila', 'aplanar', 'libre']);
    expect(alFinal('en-fila')).toMatchObject({ enlaces: 21, busquedas: 13 });
    expect(alFinal('en-fila', true)).toMatchObject({ enlaces: 6, busquedas: 13 });
  });

  it('preguntar por los siguientes sale a un enlace si se ha aplanado', () => {
    expect(alFinal('aplanar').enlaces - 15).toBe(5 + 4 + 3 + 2);
    expect(alFinal('aplanar', true).enlaces - 9).toBe(5 + 1 + 1 + 1);
  });

  it('juntando siempre dos árboles iguales, con dieciséis se llega a cuatro de alto', () => {
    const vueltas = [1, 2, 4, 8].flatMap((salto) =>
      Array.from({ length: 8 / salto }, (_, lugar) => unir(2 * salto * lugar, 2 * salto * lugar + salto)),
    );
    expect(alturaDe(desde({ cuantos: 16, porRango: true }, ...vueltas).padre)).toBe(4);
  });
});

describe('las piezas', () => {
  const estado = desde({ porRango: true }, unir(0, 1), unir(2, 3), unir(0, 2));

  it('un elemento dice de quién cuelga y a cuántos enlaces está', () => {
    expect(estado.padre).toEqual([1, 3, 3, 3, 4]);
    expect(motor.examinar(estado, 'elemento-0')).toMatchObject({
      nombre: 'El 0',
      valor: 'cuelga del 1',
      explicacion: 'Está a dos enlaces de su jefe, que es el 3.',
      cifras: [{ nombre: 'Enlaces hasta el jefe', valor: '2' }],
      relaciones: [{ tipo: 'apunta', hacia: 'elemento-1' }],
    });
    expect(motor.examinar(estado, 'elemento-2')?.explicacion).toBe(
      'Está a un enlace de su jefe, que es lo menos que se puede.',
    );
  });

  it('un jefe dice cuántos tiene debajo', () => {
    expect(motor.examinar(estado, 'elemento-3')).toMatchObject({
      valor: 'se apunta a sí mismo',
      explicacion:
        'Es el jefe de un grupo de cuatro elementos. Desde cualquiera de los demás se llega a él siguiendo enlaces.',
      cifras: [{ valor: '4' }, { nombre: 'Rango', valor: '2' }],
      relaciones: [],
    });
    expect(motor.examinar(estado, 'elemento-4')).toMatchObject({
      explicacion: 'Está solo, y es el jefe de un grupo en el que no hay nadie más.',
      cifras: [{ valor: '1' }, { valor: '0' }],
    });
    expect(motor.examinar({ ...estado, porRango: false }, 'elemento-4')?.cifras).toHaveLength(1);
  });

  it('los dos arrays, la altura y lo que ha costado', () => {
    expect(motor.examinar(estado, 'padre')?.valor).toBe('1 3 3 3 4');
    expect(motor.examinar(estado, 'rango')?.valor).toBe('0 1 0 2 0');
    expect(motor.examinar(estado, 'altura')?.valor).toBe('2');
    expect(motor.examinar(estado, 'enlaces')?.valor).toBe('2 enlaces en 6 búsquedas');
    expect(motor.examinar(desde({}, buscar(0)), 'enlaces')?.valor).toBe('0 enlaces en 1 búsqueda');
    expect(motor.examinar({ ...estado, porRango: false }, 'rango')).toBeNull();
    expect(motor.piezas({ ...estado, porRango: false })).not.toContain('rango');
  });

  it.each(['elemento-5', 'elemento-05', 'elemento-', 'elemento--1', 'nada'])('no existe «%s»', (id) => {
    expect(motor.examinar(estado, id)).toBeNull();
  });
});
