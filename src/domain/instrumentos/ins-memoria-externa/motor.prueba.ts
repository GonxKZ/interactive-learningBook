import { describe, expect, it } from 'vitest';
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { mesaDeLaMemoriaExterna } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const LEER: Accion = { tipo: 'leer' };
const VIAJE: Accion = { tipo: 'hasta-el-viaje' };
const LINEA: Accion = { tipo: 'linea' };

const configuracion: Configuracion = {
  filas: 4,
  columnas: 8,
  porBloque: 4,
  caben: 2,
  recorrido: 'por-filas',
  semilla: 1,
  ritmo: 'dato',
};

const con = (cambios: Partial<Configuracion>): Estado => motor.iniciar({ ...configuracion, ...cambios });

const dar = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);

const relato = (estado: Estado, accion: Accion): readonly string[] =>
  motor.reducir(estado, accion).sucesos.map((suceso) => motor.narrar(suceso).texto);

/** El recorrido entero, de una lectura en una. */
function entero(cambios: Partial<Configuracion>): Estado {
  let estado = con(cambios);
  while (estado.hechas < estado.orden.length) estado = dar(estado, LEER);
  return estado;
}

function escena(id: string): Escenario<Configuracion, Estado, Accion> {
  const encontrada = mesaDeLaMemoriaExterna.escenarios.find((una) => una.id === id);
  if (encontrada === undefined) throw new Error(`no hay ninguna escena ${id}`);
  return encontrada;
}

describe('el orden en que se leen', () => {
  it('por filas es el de la memoria', () => {
    expect(con({}).orden).toEqual(Array.from({ length: 32 }, (_, i) => i));
  });

  it('por columnas salta una fila cada vez', () => {
    expect(con({ recorrido: 'por-columnas' }).orden.slice(0, 6)).toEqual([0, 8, 16, 24, 1, 9]);
  });

  it('barajado pasa una vez por cada dato y no va en orden', () => {
    const { orden } = con({ recorrido: 'barajado' });
    expect(orden.toSorted((a, b) => a - b)).toEqual(con({}).orden);
    expect(orden).not.toEqual(con({}).orden);
  });

  it('la semilla cambia la baraja', () => {
    expect(con({ recorrido: 'barajado', semilla: 2 }).orden).not.toEqual(
      con({ recorrido: 'barajado' }).orden,
    );
  });
});

describe('una lectura', () => {
  it('la primera hace un viaje y trae el bloque entero', () => {
    const estado = dar(con({}), LEER);
    expect(estado).toMatchObject({ hechas: 1, viajes: 1, gratis: 0 });
    expect(estado.cerca).toEqual([{ bloque: 0, usado: 1 }]);
  });

  it('las del mismo bloque salen gratis', () => {
    const estado = dar(con({}), LEER, LEER, LEER, LEER);
    expect(estado).toMatchObject({ hechas: 4, viajes: 1, gratis: 3 });
  });

  it('cuando no cabe otro bloque se va el que lleva más tiempo sin usarse', () => {
    const estado = dar(con({ recorrido: 'por-columnas' }), LEER, LEER, LEER);
    expect(estado.cerca.map(({ bloque }) => bloque)).toEqual([2, 4]);
    expect(relato(dar(con({ recorrido: 'por-columnas' }), LEER, LEER), LEER)).toEqual([
      'El dato 16 está en el bloque 4, que no está cerca. Se va a por él, y para hacerle sitio se olvida el bloque 0.',
    ]);
  });

  it('usar un bloque lo salva de ser el siguiente en irse', () => {
    // Dos filas de ocho: 0, 8, 1, 9. El bloque 0 se usa otra vez antes de que haga falta sitio.
    const estado = dar(con({ filas: 3, caben: 2, recorrido: 'por-columnas' }), LEER, LEER);
    expect(estado.cerca.map(({ bloque }) => bloque)).toEqual([0, 2]);
    const usado = dar(con({ filas: 2, caben: 2, recorrido: 'por-columnas' }), LEER, LEER, LEER);
    expect(usado.cerca).toEqual([
      { bloque: 0, usado: 3 },
      { bloque: 2, usado: 2 },
    ]);
  });

  it('se cuenta en una frase', () => {
    expect(relato(con({}), LEER)).toEqual([
      'El dato 0 está en el bloque 0, que no está cerca. Se va a por él y vuelve con los datos del 0 al 3.',
    ]);
    expect(relato(dar(con({}), LEER), LEER)).toEqual([
      'El dato 1 está en el bloque 0, que ya está cerca. Sale gratis.',
    ]);
  });

  it('al acabar no queda nada que leer', () => {
    const final = entero({});
    expect(motor.siguiente(final)).toBeNull();
    expect(motor.reducir(final, LEER).estado).toBe(final);
    expect(relato(final, LEER)).toEqual(['Ya se han leído los 32 datos.']);
  });
});

describe('avanzar más de un dato', () => {
  it('hasta el viaje se para justo después de hacerlo', () => {
    const primero = dar(con({}), VIAJE);
    expect(primero).toMatchObject({ hechas: 1, viajes: 1 });
    expect(dar(primero, VIAJE)).toMatchObject({ hechas: 5, viajes: 2 });
    expect(relato(primero, VIAJE)).toEqual([
      'Después de 3 lecturas gratis hace falta un viaje. El dato 4 está en el bloque 1, que no estaba cerca.',
    ]);
  });

  it('hasta el viaje llega al final si no hay ninguno más', () => {
    const ultimo = dar(con({}), ...Array.from({ length: 8 }, () => VIAJE));
    expect(ultimo).toMatchObject({ hechas: 29, viajes: 8 });
    expect(relato(ultimo, VIAJE)).toEqual(['Las 3 lecturas que quedaban han salido gratis.']);
    expect(dar(ultimo, VIAJE)).toMatchObject({ hechas: 32, viajes: 8 });
  });

  it('una línea es una fila o una columna, según por dónde se vaya', () => {
    expect(dar(con({}), LINEA)).toMatchObject({ hechas: 8, viajes: 2 });
    expect(dar(con({ recorrido: 'por-columnas' }), LINEA)).toMatchObject({ hechas: 4, viajes: 4 });
    expect(relato(con({}), LINEA)).toEqual(['La fila 0 ha costado 2 viajes. Las otras 6 lecturas, gratis.']);
    expect(relato(con({ recorrido: 'por-columnas' }), LINEA)).toEqual([
      'La columna 0 ha costado 4 viajes. No ha habido ninguna lectura gratis.',
    ]);
  });

  it('a mitad de una línea, acaba esa', () => {
    const estado = dar(con({}), LEER, LEER, LEER);
    expect(dar(estado, LINEA).hechas).toBe(8);
    expect(relato(estado, LINEA)).toEqual([
      'Lo que quedaba de la fila 0 ha costado 1 viaje. Las otras 4 lecturas, gratis.',
    ]);
  });

  it('una línea puede no costar nada', () => {
    const estado = dar(con({ filas: 2, recorrido: 'por-columnas' }), LINEA);
    expect(relato(estado, LINEA)).toEqual(['La columna 1 no ha costado ningún viaje.']);
  });

  it('barajados, una línea son tantos datos como columnas', () => {
    const estado = con({ recorrido: 'barajado' });
    expect(dar(estado, LINEA).hechas).toBe(8);
    expect(relato(estado, LINEA)[0]).toMatch(/^Estos 8 datos han costado \d viajes?\./u);
  });

  it('el ritmo decide qué hace la simulación sola', () => {
    expect(motor.siguiente(con({}))).toEqual(LEER);
    expect(motor.siguiente(con({ ritmo: 'linea' }))).toEqual(LINEA);
  });

  it('dice lo que va a hacer antes de hacerlo', () => {
    expect(motor.describir(LEER, con({}))).toBe('Leer el dato 0');
    expect(motor.describir(VIAJE, con({}))).toBe('Leer hasta que haga falta un viaje');
    expect(motor.describir(LINEA, con({}))).toBe('Leer la fila 0');
    expect(motor.describir(LINEA, con({ recorrido: 'por-columnas' }))).toBe('Leer la columna 0');
    expect(motor.describir(LINEA, con({ recorrido: 'barajado' }))).toBe('Leer 8 datos');
    expect(motor.describir(LEER, entero({}))).toBe('No queda ningún dato por leer');
  });
});

describe('lo que cuesta el recorrido entero', () => {
  const dieciseis = { filas: 16, columnas: 16, porBloque: 4 } as const;

  it('por filas, un viaje por bloque', () => {
    expect(entero({ ...dieciseis, caben: 1 }).viajes).toBe(64);
    expect(entero({ ...dieciseis, caben: 16 }).viajes).toBe(64);
  });

  it('por columnas, un viaje por dato mientras no quepa un bloque de cada fila', () => {
    expect(entero({ ...dieciseis, caben: 1, recorrido: 'por-columnas' }).viajes).toBe(256);
    expect(entero({ ...dieciseis, caben: 15, recorrido: 'por-columnas' }).viajes).toBe(256);
    expect(entero({ ...dieciseis, caben: 16, recorrido: 'por-columnas' }).viajes).toBe(64);
  });

  it('barajados queda entre los dos', () => {
    const { viajes } = entero({ ...dieciseis, caben: 4, recorrido: 'barajado' });
    expect(viajes).toBeGreaterThan(200);
    expect(viajes).toBeLessThan(256);
  });
});

describe('las piezas', () => {
  const estado = dar(con({}), LEER, LEER);

  it('de primer nivel son las dos memorias y la cuenta', () => {
    expect(motor.piezas(estado)).toEqual(['cerca', 'lejos', 'cuenta']);
  });

  it('la memoria lejana tiene un bloque por cada trozo, y cada bloque, sus datos', () => {
    expect(motor.examinar(estado, 'lejos')?.partes).toHaveLength(8);
    const bloque = motor.examinar(estado, 'lejos/0');
    expect(bloque?.partes).toEqual(['lejos/0/0', 'lejos/0/1', 'lejos/0/2', 'lejos/0/3']);
    expect(bloque?.valor).toBe('datos 0 a 3');
  });

  it('un dato dice en qué casilla de la tabla está y si se ha leído', () => {
    expect(motor.examinar(estado, 'lejos/0/1')).toMatchObject({
      nombre: 'Dato 1',
      padre: 'lejos/0',
      valor: 'leído',
      explicacion: 'Está en la fila 0, columna 1. Ha sido la lectura número 2.',
    });
    expect(motor.examinar(estado, 'lejos/2/9')).toMatchObject({
      valor: 'pendiente',
      explicacion: 'Está en la fila 1, columna 1. Se leerá en la lectura número 10.',
    });
  });

  it('lo que está cerca es una copia de lo que está lejos', () => {
    const copia = motor.examinar(estado, 'cerca/0');
    expect(copia).toMatchObject({ nombre: 'Copia del bloque 0', padre: 'cerca', valor: 'datos 0 a 3' });
    expect(copia?.relaciones).toEqual([expect.objectContaining({ tipo: 'copia', hacia: 'lejos/0' })]);
    expect(motor.examinar(estado, 'cerca/1')).toBeNull();
  });

  it('la cuenta suma los viajes y lo que ha salido gratis', () => {
    expect(motor.examinar(estado, 'cuenta')).toMatchObject({
      valor: '1 viaje',
      cifras: [
        { nombre: 'viajes', valor: '1' },
        { nombre: 'lecturas gratis', valor: '1' },
        { nombre: 'lecturas', valor: '2 de 32' },
      ],
    });
  });

  it('no hay piezas inventadas', () => {
    for (const id of ['', 'nada', 'lejos/99', 'lejos/0/9', 'cerca/x', 'lejos/0/1/2']) {
      expect(motor.examinar(estado, id)).toBeNull();
    }
  });
});

describe('las escenas', () => {
  it('por filas cuesta la cuarta parte que por columnas', () => {
    const { configuracion: filas, comparar } = escena('filas-o-columnas');
    expect(entero(filas).viajes).toBe(16);
    expect(comparar === undefined ? null : entero(comparar.configuracion).viajes).toBe(64);
  });

  it('en la del ejercicio, por columnas cuesta 256 viajes con la memoria que trae puesta', () => {
    const { configuracion: columnas } = escena('cuanta-memoria-hace-falta');
    expect(columnas).toMatchObject({ filas: 16, columnas: 16, porBloque: 4, recorrido: 'por-columnas' });
    expect(entero(columnas).viajes).toBe(256);
  });
});
