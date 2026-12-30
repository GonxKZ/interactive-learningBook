import { describe, expect, it } from 'vitest';
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { mesaDelPrograma } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const SENTENCIA: Accion = { tipo: 'sentencia' };
const VUELTA: Accion = { tipo: 'vuelta' };
const SALIR: Accion = { tipo: 'salir' };
const FINAL: Accion = { tipo: 'final' };

const configuracion: Configuracion = { donde: 1, preguntas: 'en-orden', ritmo: 'sentencia' };

function dar(estado: Estado, ...acciones: readonly Accion[]): Estado {
  return acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);
}

const veces = (cuantas: number, accion: Accion): readonly Accion[] =>
  Array.from({ length: cuantas }, () => accion);

/** Lo que cuenta una acción, frase a frase. */
const relato = (estado: Estado, accion: Accion): readonly string[] =>
  motor.reducir(estado, accion).sucesos.map((suceso) => motor.narrar(suceso).texto);

function escena(id: string): Escenario<Configuracion, Estado, Accion> {
  const encontrada = mesaDelPrograma.escenarios.find((una) => una.id === id);
  if (encontrada === undefined) throw new Error(`no hay ninguna escena ${id}`);
  return encontrada;
}

function partida(id: string): Estado {
  const { configuracion: inicial, preparacion = [] } = escena(id);
  return dar(motor.iniciar(inicial), ...preparacion);
}

/** Todo lo que cuenta la escena si nadie toca nada. */
function historia(id: string): { readonly frases: readonly string[]; readonly final: Estado } {
  let estado = partida(id);
  const frases: string[] = [];
  for (let paso = 0; paso < escena(id).horizonte; paso += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    frases.push(...relato(estado, accion));
    estado = dar(estado, accion);
  }
  return { frases, final: estado };
}

describe('la hoja', () => {
  it('se llena entera de un tirón, con las diez filas que se hacen a mano', () => {
    const final = dar(motor.iniciar(configuracion), FINAL);
    expect(final.hoja).toHaveLength(10);
    expect(final.hoja.map(({ t }) => t)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(final.hoja[0]).toEqual({
      t: 0,
      dibujo: 'o..o...o.o',
      particulas: [
        { x: 0, v: 1 },
        { x: 3, v: -1 },
        { x: 7, v: 1 },
        { x: 9, v: -1 },
      ],
    });
    expect(final.hoja[9]?.dibujo).toBe('o.o...o..o');
    expect(final.hoja[9]?.particulas.map(({ x }) => x)).toEqual([9, 6, 2, 0]);
    expect(final.maquina.codigo).toBe(0);
  });

  it('gana una fila cada vez que se imprime, y no antes', () => {
    const antes = dar(motor.iniciar(configuracion), ...veces(8, SENTENCIA), SALIR);
    expect(antes.hoja).toHaveLength(0);
    expect(dar(antes, SENTENCIA).hoja).toHaveLength(1);
  });
});

describe('las acciones', () => {
  it('una vuelta lleva hasta la siguiente pregunta del bucle en el que se está', () => {
    const inicio = partida('vuelta-a-vuelta');
    expect(motor.examinar(inicio, 'linea')?.valor).toBe('23');
    const tras = dar(inicio, VUELTA);
    expect(motor.examinar(tras, 'linea')?.valor).toBe('23');
    expect(tras.hoja).toHaveLength(1);
    expect(relato(inicio, VUELTA)).toEqual([
      'Escribe `t=0 o..o...o.o`.',
      'Da una vuelta al bucle de la línea 23.',
    ]);
  });

  it('la vuelta número once solo mira la condición y sale', () => {
    const diez = dar(partida('vuelta-a-vuelta'), ...veces(10, VUELTA));
    expect(diez.hoja).toHaveLength(10);
    expect(relato(diez, VUELTA)).toEqual(['El bucle de la línea 23 acaba: su condición ya no se cumple.']);
    expect(motor.examinar(dar(diez, VUELTA), 'linea')?.valor).toBe('31');
  });

  it('una vuelta desde dentro de un bucle interior termina la suya', () => {
    const { maquina, ...resto } = partida('un-rebote');
    const tras = dar({ ...resto, maquina }, VUELTA);
    expect(motor.examinar(tras, 'linea')?.valor).toBe('26');
    expect(motor.examinar(tras, 'llamada-1/i')?.valor).toBe('`3`');
  });

  it('una vuelta interrumpida por un `return` acaba al volver', () => {
    const inicio = dar(partida('un-rebote'), SENTENCIA);
    expect(motor.examinar(inicio, 'linea')?.valor).toBe('58');
    expect(relato(inicio, VUELTA)).toEqual(['La línea 58 no está dentro de ningún bucle.']);
    expect(motor.reducir(inicio, VUELTA).estado).toBe(inicio);
  });

  it('salir ejecuta lo que queda de la función y vuelve a quien la llamó', () => {
    const dentro = dar(partida('un-rebote'), SENTENCIA);
    expect(relato(dentro, SALIR)).toEqual(['`paso` acaba, devuelve `1` y se vuelve a la línea 27.']);
    expect(motor.examinar(dar(dentro, SALIR), 'linea')?.valor).toBe('27');
    expect(relato(partida('un-rebote'), SALIR)).toEqual([
      'Nadie ha llamado a `main` desde el programa, así que no hay adónde volver.',
    ]);
  });

  it('cuando el programa ha terminado, ninguna hace nada', () => {
    const final = dar(motor.iniciar(configuracion), FINAL);
    for (const accion of [SENTENCIA, VUELTA, SALIR, FINAL]) {
      expect(motor.reducir(final, accion).estado).toBe(final);
      expect(relato(final, accion)).toEqual(['El programa ya ha terminado.']);
    }
    expect(motor.siguiente(final)).toBeNull();
  });

  it('hasta el final cuenta cada línea que escribe y con qué acaba', () => {
    const frases = relato(motor.iniciar(configuracion), FINAL);
    expect(frases).toHaveLength(16);
    expect(frases[10]).toBe('Escribe `4 rebotes; huella del estado final: 3bd5f`.');
    expect(frases.at(-1)).toBe('`main` devuelve `0` y el programa termina.');
  });
});

describe('las escenas del capítulo', () => {
  it('el rebote de C, contado línea a línea', () => {
    expect(historia('un-rebote').frases).toEqual([
      'Llama a `paso` con `p = &caja[2]`.',
      'Aparece `nueva` y empieza valiendo `10`.',
      '`nueva < 0 || nueva >= ANCHO` se cumple, así que entra en el bloque.',
      'Guarda `-1` en `p->v`, que es `caja[2].v` y valía `1`.',
      'Guarda `8` en `p->x`, que es `caja[2].x` y valía `9`.',
      '`paso` acaba, devuelve `1` y se vuelve a la línea 27.',
      'Guarda `1` en `rebotes`, que valía `0`.',
    ]);
  });

  it('buscar en la casilla 1 mira la condición tres veces y encuentra a C', () => {
    const { frases, final } = historia('buscar-en-la-uno');
    expect(frases.filter((frase) => frase.startsWith('`i < n && caja[i].x != x`'))).toEqual([
      '`i < n && caja[i].x != x` se cumple y empieza otra vuelta.',
      '`i < n && caja[i].x != x` se cumple y empieza otra vuelta.',
      '`i < n && caja[i].x != x` no se cumple, y el bucle acaba.',
    ]);
    expect(motor.examinar(final, 'llamada-1/p')?.valor).toBe('`&caja[2]`');
  });

  it('con las preguntas al revés, y nadie en la casilla, el programa lee fuera del array', () => {
    const { comparar, preparacion = [], horizonte } = escena('preguntas-al-reves');
    let estado = dar(
      motor.iniciar(comparar?.configuracion ?? configuracion),
      ...(comparar?.preparacion ?? preparacion),
    );
    let ultimas: readonly string[] = [];
    for (let paso = 0; paso < horizonte; paso += 1) {
      const accion = motor.siguiente(estado);
      if (accion === null) break;
      ultimas = relato(estado, accion);
      estado = dar(estado, accion);
    }
    expect(ultimas).toEqual([
      'La línea 82 lee `caja[4].x`, que no existe. La norma no dice qué ocurre a partir de ahí, así que esta máquina se para.',
    ]);
    expect(relato(estado, SENTENCIA)).toEqual(['El programa se quedó parado en la línea 82.']);
    expect(historia('preguntas-al-reves').final.maquina.problema).toBeNull();
  });

  it('de un tirón llega hasta el final del programa', () => {
    const { final } = historia('de-un-tiron');
    expect(final.maquina.codigo).toBe(0);
    expect(motor.siguiente(final)).toBeNull();
  });

  it('línea a línea acaba cuando la primera que rebota ya está apuntada', () => {
    const { frases, final } = historia('linea-a-linea');
    expect(frases.at(-1)).toBe('Guarda `1` en `rebotes`, que valía `0`.');
    expect(final.hoja).toHaveLength(3);
  });
});

describe('antes de hacer algo', () => {
  const describir = (estado: Estado, accion: Accion = SENTENCIA): string => motor.describir(accion, estado);

  it('dice qué va a hacer la línea', () => {
    let estado = partida('un-rebote');
    const dichas: string[] = [];
    for (let paso = 0; paso < 7; paso += 1) {
      dichas.push(describir(estado));
      estado = dar(estado, SENTENCIA);
    }
    expect(dichas).toEqual([
      'Llama a `paso(&caja[i])`',
      'Crea `nueva`',
      'Mira si se cumple `nueva < 0 || nueva >= ANCHO`',
      'Ejecuta `p->v = -p->v`',
      'Ejecuta `p->x = p->x + p->v`',
      'Devuelve `1`',
      'Ejecuta `rebotes += paso(&caja[i])` con lo que ha devuelto `paso`',
    ]);
  });

  it('dice hasta dónde llegan las acciones largas', () => {
    const inicio = partida('un-rebote');
    const dentro = dar(inicio, SENTENCIA);
    expect(describir(inicio, VUELTA)).toBe('Termina esta vuelta del bucle de la línea 26');
    expect(describir(dentro, SALIR)).toBe('Sigue hasta que `paso` acabe');
    expect(describir(dentro, FINAL)).toBe('Sigue hasta el final');
    expect(describir(dentro, VUELTA)).toBe('Aquí no hay ningún bucle');
    expect(describir(inicio, SALIR)).toBe('`main` no tiene adónde volver');
  });

  it('en una función sin valor dice adónde vuelve, y en `main`, que termina', () => {
    let estado = motor.iniciar(configuracion);
    while (motor.examinar(estado, 'linea')?.valor !== '77') estado = dar(estado, SENTENCIA);
    expect(describir(estado)).toBe('Vuelve a `main`');
    while (motor.examinar(estado, 'linea')?.valor !== '53') estado = dar(estado, SENTENCIA);
    expect(describir(estado)).toBe('Devuelve `0` y termina');
    expect(describir(dar(estado, SENTENCIA))).toBe('El programa ya ha terminado');
  });
});

describe('las piezas', () => {
  const dentro = dar(partida('un-rebote'), SENTENCIA, SENTENCIA);

  it('cada función en marcha enseña sus variables, y la que espera dice a quién', () => {
    expect(motor.piezas(dentro)).toEqual(['linea', 'llamada-1', 'llamada-15', 'hoja', 'salida']);
    expect(motor.examinar(dentro, 'llamada-1')).toMatchObject({
      nombre: '`main`',
      valor: 'espera en la línea 27',
      partes: ['caja', 'n', 'pasos', 'rebotes', 'fila', 't', 'i'].map((una) => `llamada-1/${una}`),
      relaciones: [{ tipo: 'espera', hacia: 'llamada-15' }],
    });
    expect(motor.examinar(dentro, 'llamada-15')).toMatchObject({
      nombre: '`paso`',
      valor: 'va por la línea 59',
      partes: ['llamada-15/p', 'llamada-15/nueva'],
      relaciones: [],
    });
  });

  it('un puntero señala la pieza que hay al otro lado', () => {
    expect(motor.examinar(dentro, 'llamada-15/p')).toMatchObject({
      padre: 'llamada-15',
      nombre: '`p` de `paso`',
      valor: '`&caja[2]`',
      relaciones: [{ tipo: 'apunta', hacia: 'llamada-1/caja/2' }],
    });
  });

  it('un array se abre en sus elementos, y una partícula, en sus dos números', () => {
    expect(motor.examinar(dentro, 'llamada-1/caja')).toMatchObject({
      valor: '4 partículas',
      partes: [0, 1, 2, 3].map((cual) => `llamada-1/caja/${String(cual)}`),
    });
    expect(motor.examinar(dentro, 'llamada-1/caja/2')).toMatchObject({
      padre: 'llamada-1/caja',
      nombre: '`caja[2]`, la partícula C',
      valor: 'casilla 9, velocidad +1',
      partes: ['llamada-1/caja/2/x', 'llamada-1/caja/2/v'],
    });
    expect(motor.examinar(dentro, 'llamada-1/caja/2/v')).toMatchObject({
      padre: 'llamada-1/caja/2',
      nombre: '`caja[2].v`',
      valor: '`1`',
      partes: [],
    });
  });

  it('un texto se lee letra a letra, con su cero al final', () => {
    expect(motor.examinar(dentro, 'llamada-1/fila')).toMatchObject({ valor: '`.oo....o.o\\0`' });
    expect(motor.examinar(dentro, 'llamada-1/fila/10')).toMatchObject({
      nombre: '`fila[10]`',
      valor: "`'\\0'`",
    });
    const recien = dar(motor.iniciar(configuracion), ...veces(5, SENTENCIA));
    expect(motor.examinar(recien, 'llamada-1/fila')?.valor).toBe('sin valor');
    expect(motor.examinar(recien, 'llamada-1/fila/3')?.valor).toBe('sin valor');
  });

  it('la hoja tiene una fila por instante, y la salida, lo último que se ha escrito', () => {
    expect(motor.examinar(dentro, 'hoja')).toMatchObject({
      valor: '3 filas',
      partes: ['hoja/0', 'hoja/1', 'hoja/2'],
    });
    expect(motor.examinar(dentro, 'hoja/2')).toMatchObject({
      padre: 'hoja',
      nombre: 'Fila de `t = 2`',
      valor: '`.oo....o.o`',
      explicacion:
        'A está en 2 y va a la derecha. B está en 1 y va a la izquierda. C está en 9 y va a la derecha. D está en 7 y va a la izquierda.',
    });
    expect(motor.examinar(dentro, 'salida')?.valor).toBe('`t=2 .oo....o.o`');
    expect(motor.examinar(motor.iniciar(configuracion), 'salida')?.valor).toBe('nada todavía');
    expect(motor.examinar(motor.iniciar(configuracion), 'hoja')?.valor).toBe('en blanco');
  });

  it('al terminar no queda ninguna función, y la línea lo dice', () => {
    const final = dar(motor.iniciar(configuracion), FINAL);
    expect(motor.piezas(final)).toEqual(['linea', 'hoja', 'salida']);
    expect(motor.examinar(final, 'linea')?.valor).toBe('ninguna');
  });

  it.each([
    'llamada-9',
    'llamada-1/nada',
    'llamada-1/caja/4',
    'llamada-1/caja/2/w',
    'hoja/7',
    'otra',
    'llamada-1/n/0',
  ])('%s no existe', (id) => {
    expect(motor.examinar(dentro, id)).toBeNull();
  });
});

describe('lo que cambia el lector', () => {
  it('puede buscar en otra casilla, y un número que no es entero o no cabe se recorta', () => {
    const donde = (valor: number): number => motor.iniciar({ ...configuracion, donde: valor }).donde;
    expect([donde(5), donde(5.7), donde(-3), donde(1e9), donde(-1e9), donde(Number.NaN)]).toEqual([
      5, 5, -3, 99, -99, 0,
    ]);
    const final = dar(motor.iniciar({ ...configuracion, donde: -3 }), FINAL);
    expect(final.maquina.escrito).toContain('la casilla -3 esta vacia');
  });

  it('al ritmo de las vueltas, el piloto da vueltas donde hay un bucle y sentencias donde no', () => {
    const inicio = motor.iniciar({ ...configuracion, ritmo: 'vuelta' });
    expect(motor.siguiente(inicio)).toEqual(SENTENCIA);
    expect(motor.siguiente(dar(inicio, ...veces(6, SENTENCIA)))).toEqual(VUELTA);
  });
});
