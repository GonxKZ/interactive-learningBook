import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDePlanificacion } from './instrumento.ts';
import type { Configuracion, Encargo, Estado, Politica } from './maquina.ts';
import { conComa } from './textos.ts';

const { motor, escenarios } = mesaDePlanificacion;

const escena = (id: string) => {
  const encontrada = escenarios.find((candidata) => candidata.id === id);
  if (encontrada === undefined) throw new Error(`No hay ninguna escena ${id}`);
  return encontrada;
};

/** Lo que se lee al dejar correr la simulación, y el estado en que queda. */
function seguir(configuracion: Configuracion, pasos: number): { estado: Estado; lineas: readonly string[] } {
  let estado = motor.iniciar(configuracion);
  const lineas: string[] = [];
  for (let paso = 0; paso < pasos; paso += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    const antes = motor.describir(accion, estado);
    const { estado: despues, sucesos } = motor.reducir(estado, accion);
    lineas.push(`${antes} → ${sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ')}`);
    estado = despues;
  }
  return { estado, lineas };
}
const enEscena = (id: string, pasos: number, cambio: Partial<Configuracion> = {}) =>
  seguir({ ...escena(id).configuracion, ...cambio }, pasos);
const otra = (id: string, pasos: number) => {
  const { comparar } = escena(id);
  if (comparar === undefined) throw new Error(`«${id}» no compara nada`);
  return seguir(comparar.configuracion, pasos);
};

describe('lo que se lee en cada paso', () => {
  it('por orden de llegada', () => {
    expect(enEscena('convoy', 9).lineas).toEqual([
      'Corre A, porque es el que lleva más tiempo en la cola → A corre del 0 al 60 y termina.',
      'Corre B, porque es el que lleva más tiempo en la cola → B corre del 60 al 90 y termina.',
      'Corre C, porque no hay nadie más → C corre del 90 al 96 y termina.',
    ]);
  });

  it('el más corto, y al que menos le queda', () => {
    expect(enEscena('llega-tarde', 2).lineas).toEqual([
      'Corre A, porque no hay nadie más → A corre del 0 al 60 y termina. En el 20 llega C. En el 45 llega B.',
      'Corre C, porque es el más corto de los que hay → C corre del 60 al 66 y termina.',
    ]);
    expect(otra('llega-tarde', 2).lineas).toEqual([
      'Corre A, porque no hay nadie más → A corre del 0 al 20. En el 20 llega C.',
      'Corre C, porque es al que menos le queda → C corre del 20 al 26 y termina.',
    ]);
  });

  it('por turnos, con lo que cuesta cambiar', () => {
    expect(enEscena('turnos-cortos', 2).lineas).toEqual([
      'Corre A, porque es el primero de la cola → A corre del 0 al 2 y se le acaba el turno.',
      'Corre B, porque es el primero de la cola → Cambiar de trabajo cuesta 1 ms. B corre del 3 al 5 y se le acaba el turno.',
    ]);
  });

  it('con el disco, soltando el procesador y sin soltarlo', () => {
    expect(enEscena('solapar', 1).lineas).toEqual([
      'Corre A, porque es al que menos le queda → A corre del 0 al 6 y espera 14 ms al disco sin soltar el procesador.',
    ]);
    expect(otra('solapar', 2).lineas).toEqual([
      'Corre A, porque es al que menos le queda → A corre del 0 al 6 y suelta el procesador para esperar 14 ms al disco.',
      'Corre B, porque no hay nadie más → B corre del 6 al 20. En el 20 contesta el disco, y A vuelve a la cola.',
    ]);
  });

  it('con varias colas y con el impulso', () => {
    const { lineas } = otra('hambre', 7);
    expect(lineas[0]).toBe(
      'Corre A, porque no hay nadie más → A corre del 0 al 10 y agota su cupo, así que baja a la cola 1.',
    );
    expect(lineas[2]).toContain('A corre del 20 al 25. En el 25 suben todos a la cola 2.');
    expect(lineas[5]).toMatch(/^Corre A, porque es el primero de la cola 2 → /u);
    expect(lineas[6]).toContain('En el 50 llega D. En el 50 suben todos a la cola 2.');
    expect(enEscena('tramposo', 1).lineas[0]).toMatch(/^Corre A, porque es el primero de la cola 2 → /u);
  });

  it('por sorteo, por pasos y a mano', () => {
    expect(enEscena('billetes', 1).lineas[0]).toContain('porque ha salido uno de sus billetes');
    expect(otra('billetes', 1).lineas[0]).toContain('Corre A, porque lleva el recuento más bajo');
    const estado = motor.iniciar(escena('el-mejor-orden').configuracion);
    expect(motor.describir({ elige: 'C' }, estado)).toBe('Corre C, porque lo has elegido tú');
  });

  it('cuando no hay nadie listo', () => {
    const { lineas } = seguir(
      { ...escena('convoy').configuracion, encargos: [{ nombre: 'A', llega: 4, dura: 1 }] },
      1,
    );
    expect(lineas).toEqual([
      'El procesador se queda parado hasta que llegue alguien → El procesador está parado del 0 al 4, porque no hay nadie listo. En el 4 llega A.',
    ]);
  });

  it('cuando se pide lo que no se puede', () => {
    const inicial = motor.iniciar(escena('convoy').configuracion);
    const { estado: final } = enEscena('convoy', 9);
    const negar = (estado: Estado, elige: string | null): string =>
      motor
        .reducir(estado, { elige })
        .sucesos.map((suceso) => motor.narrar(suceso).texto)
        .join(' ');
    expect(negar(inicial, 'B')).toBe('No es el turno de B. El siguiente es A.');
    expect(negar(inicial, null)).toBe('El procesador no se puede quedar parado, porque A está en la cola.');
    expect(negar(final, null)).toBe('Ya han terminado todos.');
    expect(negar(final, 'B')).toBe('B no está en la cola, y no hay nadie más.');
    expect(motor.describir({ elige: 'Z' }, inicial)).toBe('Correría Z, que no está en la cola');
    expect(motor.narrar({ tipo: 'no-le-toca', quien: 'B', leToca: 'A' })).not.toHaveProperty('piezas');
  });

  it('señala las piezas que cambian', () => {
    const afectadas = (suceso: Parameters<typeof motor.narrar>[0]) => motor.narrar(suceso).piezas;
    const corre = { tipo: 'corre', quien: 'A', desde: 0, hasta: 1, cambio: 0, cuanto: 0 } as const;
    expect(afectadas({ ...corre, motivo: 'turno' })).toEqual(['procesador', 'trabajo-a', 'medidas']);
    expect(afectadas({ tipo: 'llega', quien: 'B', cuando: 1 })).toEqual(['trabajo-b']);
    expect(afectadas({ tipo: 'vuelve', quien: 'B', cuando: 1 })).toEqual(['trabajo-b']);
    expect(afectadas({ tipo: 'parado', desde: 0, hasta: 1 })).toEqual(['procesador', 'medidas']);
    expect(afectadas({ tipo: 'impulso', cuando: 1, suben: ['A', 'C'] })).toEqual(['trabajo-a', 'trabajo-c']);
    expect(motor.narrar({ tipo: 'impulso', cuando: 1, suben: [] })).not.toHaveProperty('piezas');
  });

  it('el reloj es el tiempo que ha pasado', () => {
    const { estado } = enEscena('convoy', 1);
    expect(motor.reloj?.momento(estado)).toBe(60);
    expect(motor.reloj?.describir(60)).toBe('60 ms');
    expect(conComa(1.25)).toBe('1,3');
  });
});

describe('las piezas', () => {
  const ver = (estado: Estado, id: string): string => {
    const pieza = motor.examinar(estado, id);
    if (pieza === null) return 'no existe';
    const { nombre, padre, valor, explicacion, partes, relaciones } = pieza;
    const vinculos = relaciones.map(({ tipo, hacia }) => `${tipo} ${hacia}`);
    return [nombre, padre ?? '-', valor, explicacion, [...partes].join(' '), vinculos.join(' ')].join(' | ');
  };

  it('son otras si hay varias colas o si hay disco', () => {
    const de = (id: string) => motor.piezas(motor.iniciar(escena(id).configuracion));
    expect(de('convoy')).toEqual(['procesador', 'cola', 'llegadas', 'terminados', 'medidas']);
    expect(de('solapar')).toEqual(['procesador', 'cola', 'disco', 'llegadas', 'terminados', 'medidas']);
    expect(de('aprende')).toEqual([
      'procesador',
      'cola-2',
      'cola-1',
      'cola-0',
      'llegadas',
      'terminados',
      'medidas',
    ]);
  });

  it('al empezar nadie ha hecho nada', () => {
    const estado = motor.iniciar(escena('convoy').configuracion);
    expect(ver(estado, 'procesador')).toBe(
      'El procesador | - | Va a entrar A | Todavía no ha corrido nadie. Reparte así: por orden de llegada. |  | necesita trabajo-a',
    );
    expect(ver(estado, 'cola')).toBe(
      'La cola | - | 3 trabajos | Los que podrían correr ahora mismo. | trabajo-a trabajo-b trabajo-c | ',
    );
    expect(ver(estado, 'trabajo-a')).toBe('Trabajo A | cola | 0 de 60 ms | Le quedan 60 ms. |  | ');
    expect(ver(estado, 'trabajo-b')).toBe(
      'Trabajo B | cola | 0 de 30 ms | Le quedan 30 ms. |  | espera trabajo-a',
    );
    expect(ver(estado, 'medidas/retorno')).toBe(
      'Tiempo de retorno | medidas | aún no ha acabado ninguno | De media, lo que pasa desde que un trabajo llega hasta que acaba. |  | ',
    );
    expect(ver(estado, 'medidas/respuesta')).toContain('| aún no ha corrido ninguno |');
    expect(ver(estado, 'nada')).toBe('no existe');
    expect(ver(estado, 'disco')).toBe('no existe');
  });

  it('a mitad, dicen cuánto lleva esperando cada uno y de cuántos es la media', () => {
    const { estado } = enEscena('convoy', 2);
    expect(ver(estado, 'procesador')).toBe(
      'El procesador | - | Hasta el 90 ha sido de B | De 90 ms, ha estado 90 ms haciendo el trabajo de alguien. Reparte así: por orden de llegada. | procesador/desde-0 procesador/desde-60 | necesita trabajo-c',
    );
    expect(ver(estado, 'trabajo-a')).toBe(
      'Trabajo A | terminados | 60 de 60 ms | Llegó en el 0. Tardó 0 ms en empezar y 60 ms en acabar. |  | ',
    );
    expect(ver(estado, 'trabajo-c')).toBe(
      'Trabajo C | cola | 0 de 6 ms | Le quedan 6 ms. Lo más que ha estado sin correr son 90 ms. |  | ',
    );
    expect(ver(estado, 'cola')).toContain('| 1 trabajo |');
    expect(ver(estado, 'terminados')).toBe(
      'Terminados | - | 2 | Los que ya no necesitan nada. | trabajo-a trabajo-b | ',
    );
    expect(ver(estado, 'medidas/retorno')).toContain(
      '| 75 ms | De media, lo que pasa desde que un trabajo llega hasta que acaba. Cuenta 2 de 3. |',
    );
    expect(ver(estado, 'medidas')).toBe(
      'Las medidas | - | Van 90 ms | Lo que se compara entre una política y otra. | medidas/retorno medidas/respuesta medidas/de-a medidas/de-b medidas/de-c | ',
    );
  });

  it('si el procesador ha estado parado, lo dice', () => {
    const encargos = [{ nombre: 'A', llega: 4, dura: 1 }];
    const { estado } = seguir({ ...escena('convoy').configuracion, encargos }, 1);
    expect(ver(estado, 'procesador')).toContain('| Parado hasta el 4 | De 4 ms, ha estado 0 ms haciendo');
  });

  it('al acabar, no hay siguiente', () => {
    const { estado } = enEscena('convoy', 9);
    expect(ver(estado, 'procesador')).toMatch(/\|\s*$/u);
    expect(ver(estado, 'cola')).toContain('| vacía |');
    expect(ver(estado, 'medidas/respuesta')).toBe(
      'Tiempo de respuesta | medidas | 50 ms | De media, lo que pasa desde que un trabajo llega hasta que corre por primera vez. |  | ',
    );
  });

  it('los que aún no han llegado y los que esperan al disco', () => {
    expect(ver(motor.iniciar(escena('llega-tarde').configuracion), 'trabajo-b')).toBe(
      'Trabajo B | llegadas | 0 de 30 ms | Llegará en el 45 y necesitará 30 ms. |  | ',
    );
    expect(ver(motor.iniciar(escena('llega-tarde').configuracion), 'llegadas')).toBe(
      'Por llegar | - | 2 | Los que todavía no han llegado. El planificador no sabe que existen. | trabajo-b trabajo-c | ',
    );
    const { estado } = otra('solapar', 1);
    expect(ver(estado, 'trabajo-a')).toBe(
      'Trabajo A | disco | 6 de 24 ms | Le quedan 18 ms. El disco le contestará en el 20. |  | ',
    );
    expect(ver(estado, 'disco')).toBe(
      'El disco | - | 1 | Los que esperan un dato. Aunque el procesador esté libre, no pueden seguir. | trabajo-a | ',
    );
    expect(ver(motor.iniciar(escena('solapar').configuracion), 'trabajo-a')).toContain(
      'Le quedan 24 ms. Dentro de 6 ms tendrá que esperar al disco.',
    );
  });

  it('las colas dicen quién entra en cada una', () => {
    const { estado } = enEscena('aprende', 5);
    expect(ver(estado, 'cola-2')).toBe(
      'La cola 2 | - | 1 trabajo | Aquí entran todos. Mientras haya alguien, los de abajo esperan. Quien corre 10 ms baja. | trabajo-b | ',
    );
    expect(ver(estado, 'cola-1')).toBe(
      'La cola 1 | - | vacía | Los que ya han gastado un cupo. Con otros 10 ms bajan otra vez. |  | ',
    );
    expect(ver(estado, 'cola-0')).toBe(
      'La cola 0 | - | 1 trabajo | La de los trabajos largos. Se reparten el procesador en turnos de 10 ms cuando no hay nadie más arriba. | trabajo-a | ',
    );
    expect(ver(estado, 'trabajo-a')).toBe(
      'Trabajo A | cola-0 | 44 de 110 ms | Le quedan 66 ms. Ha gastado 4 ms de los 10 ms que puede correr en la cola 0. |  | ',
    );
    expect(ver(estado, 'procesador')).toContain('Reparte así: varias colas que aprenden.');
  });

  it('cada trozo del procesador dice por qué fue de ese y no de otro', () => {
    const { estado } = otra('llega-tarde', 9);
    expect(ver(estado, 'procesador')).toContain(
      '| procesador/desde-0 procesador/desde-20 procesador/desde-26 procesador/desde-66 |',
    );
    expect(ver(estado, 'procesador/desde-20')).toBe(
      'Corre C | procesador | del 20 al 26 | En el 20 podían correr A (le quedan 40 ms) y C (6 ms). Entró C, al que menos le quedaba. |  | posee trabajo-c compite trabajo-a',
    );
    expect(ver(estado, 'procesador/desde-26')).toBe(
      'Corre A | procesador | del 26 al 66 | En el 26 solo podía correr A. Luego se volvió a mirar. En el 45 podían correr A (le quedan 21 ms) y B (30 ms). Entró otra vez A, al que menos le quedaba. |  | posee trabajo-a compite trabajo-b',
    );
    expect(ver(estado, 'procesador/desde-1')).toBe('no existe');
  });

  it('lo que cuesta el cambio va con el que empieza, y no es un trozo aparte', () => {
    const { estado } = enEscena('turnos-cortos', 2);
    expect(estado.tramos.map(({ clase }) => clase)).toEqual(['corre', 'cambia', 'corre']);
    expect(ver(estado, 'procesador')).toContain('| procesador/desde-0 procesador/desde-3 |');
    expect(ver(estado, 'procesador/desde-3')).toContain('Entró B, el primero. Cambiar A por B costó 1 ms. |');
    expect(ver(estado, 'procesador/desde-0')).not.toContain('Cambiar');
    expect(ver(estado, 'procesador/desde-2')).toBe('no existe');
  });

  it('también cuando no corre nadie', () => {
    const { estado } = enEscena('solapar', 1);
    expect(ver(estado, 'procesador/desde-6')).toBe(
      'A no lo suelta | procesador | del 6 al 20 | A espera al disco y no suelta el procesador, así que no puede correr nadie. |  | posee trabajo-a',
    );
    expect(ver(otra('solapar', 9).estado, 'procesador/desde-58')).toBe(
      'Parado | procesador | del 58 al 60 | No hubo nadie en la cola hasta el 60. |  | ',
    );
  });

  it('la cuenta de cada uno separa lo que trabajó de lo que esperó', () => {
    const { estado } = otra('llega-tarde', 2);
    expect(ver(estado, 'medidas/de-c')).toBe(
      'Lo que tarda C | medidas | 6 ms | No ha esperado nunca: desde que llegó no ha dejado de correr. |  | describe trabajo-c',
    );
    expect(ver(estado, 'medidas/de-a')).toContain(
      '| van 26 ms | Empezó en cuanto llegó. De 26 ms, ha trabajado 20 ms. Lo demás ha sido esperar. |',
    );
    expect(ver(estado, 'medidas/de-b')).toContain(
      '| nada todavía | Se empieza a contar cuando llega, en el 45. |',
    );
    expect(ver(enEscena('convoy', 1).estado, 'medidas/de-b')).toContain(
      '| van 60 ms | Todavía no ha corrido. De 60 ms, ha trabajado 0 ms.',
    );
    expect(ver(enEscena('convoy', 2).estado, 'medidas/de-b')).toContain(
      '| 90 ms | Esperó 60 ms a correr por primera vez. De 90 ms, ha trabajado 30 ms.',
    );
  });

  it('los billetes y el recuento', () => {
    expect(ver(otra('billetes', 3).estado, 'trabajo-c')).toBe(
      'Trabajo C | cola | 10 de 1000 ms | Le quedan 990 ms. Tiene 20 billetes y su recuento va por 500. Lo más que ha estado sin correr son 20 ms. |  | espera trabajo-b',
    );
    expect(ver(motor.iniciar(escena('billetes').configuracion), 'trabajo-b')).toContain(
      'Tiene 30 billetes de los 100 que entran en el sorteo.',
    );
  });
});

describe('lo que descubre cada escena', () => {
  it.each([
    ['convoy', 2, 'Son 82 ms.'],
    ['el-mejor-orden', 0, 'Las medias posibles son 46 ms, 54 ms, 56 ms, 72 ms, 74 ms, 82 ms.'],
    [
      'llega-tarde',
      1,
      'Cuando llega B, A solo necesita ya 21 ms y sigue. C sí se lo había quitado, en el 20. Con ese único cambio, el retorno medio pasa de 52,3 ms a 41 ms.',
    ],
    ['turnos', 2, 'La respuesta media es de 6 ms contra 14 ms'],
    ['turnos-cortos', 2, 'En el 89. Con turnos de 12 ms habría sido en el 65.'],
    ['solapar', 2, 'Todo acaba en el 66 y no en el 106.'],
    ['aprende', 1, 'En la de en medio, en el 88. Ha gastado arriba los 10 ms y ha bajado con 8 por hacer.'],
    ['hambre', 2, 'Son 50 ms.'],
    [
      'tramposo',
      2,
      'El 82,6 %. Nunca agota el cupo y nunca baja. Contando lo que ha corrido en total en cada cola se queda en el 48,9 %.',
    ],
    [
      'billetes',
      2,
      'Con el sorteo han corrido A, 50 ms; B, 40 ms; C, 10 ms. Con el recuento, A, 50 ms; B, 30 ms; C, 20 ms.',
    ],
  ])('«%s» se contesta con la opción %i', (id, opcion, trozo) => {
    const respuesta = responderEscena(motor, escena(id));
    expect(respuesta).toMatchObject({ clase: 'respondida', opcion });
    if (respuesta?.clase === 'respondida') expect(respuesta.explicacion).toContain(trozo);
  });

  it('con el impulso, lo peor que espera A son 20 ms', () => {
    const respuesta = responderEscena(motor, escena('hambre'));
    if (respuesta?.clase !== 'respondida') throw new Error('«hambre» no se contesta');
    expect(respuesta.explicacion).toContain('lo más que espera A son 20 ms');
  });

  /** La respuesta la da el modelo: si el resultado fuera otro, tendría que señalar otra opción. */
  const contestar = (id: string, ...finales: readonly Estado[]): number => {
    const { prediccion } = escena(id);
    const [primero, segundo] = finales.map((estado) => ({ estado, terminada: true }));
    if (prediccion === undefined || primero === undefined) throw new Error(`«${id}» no pregunta nada`);
    switch (prediccion.segun) {
      case 'esta-historia':
        return prediccion.correcta([primero]);
      case 'todas-las-historias':
        return prediccion.correcta(segundo === undefined ? [primero] : [primero, segundo]);
      case 'las-dos-historias':
        return prediccion.correcta([primero, segundo ?? primero]);
    }
  };
  const con = (id: string, cambio: Partial<Configuracion>, pasos = 200): Estado =>
    enEscena(id, pasos, cambio).estado;

  it('señalaría otra opción si saliera otra cosa', () => {
    const tresDe = (...duran: readonly number[]): readonly Encargo[] =>
      duran.map((dura, lugar) => ({ nombre: 'ABC'[lugar] ?? '', llega: 0, dura }));
    expect(contestar('convoy', con('convoy', { politica: 'sjf' }))).toBe(1);
    expect(contestar('convoy', con('convoy', { encargos: tresDe(16, 16, 16) }))).toBe(0);
    const seguidos = con('convoy', {});
    expect(contestar('el-mejor-orden', seguidos)).toBe(2);
    expect(contestar('el-mejor-orden', seguidos, con('convoy', { encargos: tresDe(32, 32, 32) }))).toBe(1);
    expect(contestar('el-mejor-orden', seguidos, con('convoy', { politica: 'sjf' }))).toBe(0);

    const cortaPrimero = con('turnos', { politica: 'sjf' });
    expect(contestar('turnos', cortaPrimero, cortaPrimero)).toBe(0);
    expect(contestar('turnos', cortaPrimero, con('turnos', {}))).toBe(1);
    expect(contestar('turnos', cortaPrimero, seguidos)).toBe(3);

    expect(contestar('turnos-cortos', con('turnos-cortos', { cambio: 0 }))).toBe(0);
    expect(contestar('turnos-cortos', con('turnos-cortos', { cuanto: 12 }))).toBe(1);

    const reteniendo = con('solapar', {});
    expect(contestar('solapar', reteniendo, reteniendo)).toBe(0);
    expect(contestar('solapar', reteniendo, con('convoy', { encargos: tresDe(30, 30, 32) }))).toBe(1);
  });

  it('en «llega-tarde» mira si a A le quedaba menos', () => {
    const llegan = (dura: number, politica: Politica): Estado =>
      con('llega-tarde', {
        politica,
        encargos: [
          { nombre: 'A', llega: 0, dura: 60 },
          { nombre: 'B', llega: 45, dura },
        ],
      });
    const preguntar = (estado: Estado) => contestar('llega-tarde', estado, estado);
    expect(preguntar(llegan(10, 'stcf'))).toBe(0);
    expect(preguntar(llegan(15, 'stcf'))).toBe(1);
    expect(preguntar(llegan(14, 'fifo'))).toBe(2);
    expect(preguntar(con('convoy', { encargos: [{ nombre: 'A', llega: 0, dura: 1 }] }))).toBe(0);
  });

  it('señalaría otra opción si las colas se portaran de otra manera', () => {
    expect(contestar('aprende', con('aprende', { cupo: 20 }))).toBe(0);
    expect(contestar('aprende', con('aprende', { cupo: 5 }))).toBe(2);
    expect(contestar('aprende', con('aprende', { encargos: [] }))).toBe(0);
    const unoSolo = escena('hambre').configuracion.encargos.slice(0, 2);
    expect(contestar('hambre', con('hambre', { encargos: unoSolo }))).toBe(0);
    expect(contestar('hambre', con('hambre', { impulso: 25 }))).toBe(1);
    expect(contestar('tramposo', con('tramposo', { olvida: false }))).toBe(0);
    const casi = con('tramposo', {
      encargos: [
        { nombre: 'A', llega: 0, dura: 200 },
        { nombre: 'B', llega: 0, dura: 90, disco: { cada: 9, tarda: 4 } },
      ],
    });
    expect(contestar('tramposo', casi)).toBe(1);
  });

  it('en los billetes compara los dos repartos con el justo', () => {
    const sorteo = con('billetes', {}, 10);
    const pasos = con('billetes', { politica: 'pasos' }, 10);
    expect(contestar('billetes', pasos, pasos)).toBe(0);
    expect(contestar('billetes', pasos, sorteo)).toBe(1);
    expect(contestar('billetes', sorteo, sorteo)).toBe(3);
  });
});

describe('lo que se cumple siempre', () => {
  const [sinHuecos, loSuyo] = motor.invariantes;
  const { estado } = enEscena('turnos-cortos', 5);

  it('los ratos llenan el tiempo', () => {
    expect(sinHuecos?.seCumple(estado)).toBe(true);
    expect(sinHuecos?.seCumple({ ...estado, tramos: estado.tramos.slice(1) })).toBe(false);
    expect(sinHuecos?.seCumple({ ...estado, tramos: estado.tramos.slice(0, -1) })).toBe(false);
  });

  it('nadie corre más de lo que necesita ni de lo que dicen sus ratos', () => {
    expect(loSuyo?.seCumple(estado)).toBe(true);
    const conHecho = (hecho: number, dura: number): Estado => ({
      ...estado,
      trabajos: estado.trabajos.map((trabajo) =>
        trabajo.nombre === 'A' ? { ...trabajo, hecho, dura } : trabajo,
      ),
    });
    expect(loSuyo?.seCumple(conHecho(4, 4))).toBe(true);
    expect(loSuyo?.seCumple(conHecho(4, 3))).toBe(false);
    expect(loSuyo?.seCumple(conHecho(5, 20))).toBe(false);
  });
});
