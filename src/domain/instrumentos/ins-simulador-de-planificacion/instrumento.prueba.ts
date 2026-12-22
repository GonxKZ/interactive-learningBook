import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDePlanificacion } from './instrumento.ts';
import type { Configuracion, Estado } from './maquina.ts';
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
      'Corre A, porque es el que lleva más tiempo en la cola → A corre del 0 al 100 y termina.',
      'Corre B, porque es el que lleva más tiempo en la cola → B corre del 100 al 110 y termina.',
      'Corre C, porque no hay nadie más → C corre del 110 al 120 y termina.',
    ]);
  });

  it('el más corto, y al que menos le queda', () => {
    expect(enEscena('llega-tarde', 2).lineas).toEqual([
      'Corre A, porque no hay nadie más → A corre del 0 al 100 y termina. En el 10 llega B. En el 10 llega C.',
      'Corre B, porque es el más corto de los que hay → B corre del 100 al 110 y termina.',
    ]);
    expect(otra('llega-tarde', 2).lineas).toEqual([
      'Corre A, porque no hay nadie más → A corre del 0 al 10. En el 10 llega B. En el 10 llega C.',
      'Corre B, porque es al que menos le queda → B corre del 10 al 20 y termina.',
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
      'Corre A, porque es al que menos le queda → A corre del 0 al 10 y espera 10 ms al disco sin soltar el procesador.',
    ]);
    expect(otra('solapar', 2).lineas).toEqual([
      'Corre A, porque es al que menos le queda → A corre del 0 al 10 y suelta el procesador para esperar 10 ms al disco.',
      'Corre B, porque no hay nadie más → B corre del 10 al 20. En el 20 contesta el disco, y A vuelve a la cola.',
    ]);
  });

  it('con varias colas y con el impulso', () => {
    const { lineas } = otra('hambre', 5);
    expect(lineas[0]).toBe(
      'Corre A, porque no hay nadie más → A corre del 0 al 10 y agota su cupo, así que baja a la cola 1.',
    );
    expect(lineas[2]).toContain('y se le acaba el turno. En el 30 suben todos a la cola 2.');
    expect(lineas[4]).toMatch(/^Corre B, porque es el primero de la cola 2 → /u);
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
    expect(motor.reloj?.momento(estado)).toBe(100);
    expect(motor.reloj?.describir(100)).toBe('100 ms');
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
    expect(ver(estado, 'trabajo-a')).toBe('Trabajo A | cola | 0 de 100 ms | Le quedan 100 ms. |  | ');
    expect(ver(estado, 'trabajo-b')).toBe(
      'Trabajo B | cola | 0 de 10 ms | Le quedan 10 ms. |  | espera trabajo-a',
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
      'El procesador | - | Hasta el 110 ha sido de B | De 110 ms, ha estado 110 ms haciendo el trabajo de alguien. Reparte así: por orden de llegada. |  | necesita trabajo-c',
    );
    expect(ver(estado, 'trabajo-a')).toBe(
      'Trabajo A | terminados | 100 de 100 ms | Llegó en el 0. Tardó 0 ms en empezar y 100 ms en acabar. |  | ',
    );
    expect(ver(estado, 'trabajo-c')).toBe(
      'Trabajo C | cola | 0 de 10 ms | Le quedan 10 ms. Lo más que ha estado sin correr son 110 ms. |  | ',
    );
    expect(ver(estado, 'cola')).toContain('| 1 trabajo |');
    expect(ver(estado, 'terminados')).toBe(
      'Terminados | - | 2 | Los que ya no necesitan nada. | trabajo-a trabajo-b | ',
    );
    expect(ver(estado, 'medidas/retorno')).toContain(
      '| 105 ms | De media, lo que pasa desde que un trabajo llega hasta que acaba. Cuenta 2 de 3. |',
    );
    expect(ver(estado, 'medidas')).toBe(
      'Las medidas | - | Van 110 ms | Lo que se compara entre una política y otra. | medidas/retorno medidas/respuesta | ',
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
      'Tiempo de respuesta | medidas | 70 ms | De media, lo que pasa desde que un trabajo llega hasta que corre por primera vez. |  | ',
    );
  });

  it('los que aún no han llegado y los que esperan al disco', () => {
    expect(ver(motor.iniciar(escena('llega-tarde').configuracion), 'trabajo-b')).toBe(
      'Trabajo B | llegadas | 0 de 10 ms | Llegará en el 10 y necesitará 10 ms. |  | ',
    );
    expect(ver(motor.iniciar(escena('llega-tarde').configuracion), 'llegadas')).toBe(
      'Por llegar | - | 2 | Los que todavía no han llegado. El planificador no sabe que existen. | trabajo-b trabajo-c | ',
    );
    const { estado } = otra('solapar', 1);
    expect(ver(estado, 'trabajo-a')).toBe(
      'Trabajo A | disco | 10 de 50 ms | Le quedan 40 ms. El disco le contestará en el 20. |  | ',
    );
    expect(ver(estado, 'disco')).toBe(
      'El disco | - | 1 | Los que esperan un dato. Aunque el procesador esté libre, no pueden seguir. | trabajo-a | ',
    );
    expect(ver(motor.iniciar(escena('solapar').configuracion), 'trabajo-a')).toContain(
      'Le quedan 50 ms. Dentro de 10 ms tendrá que esperar al disco.',
    );
  });

  it('las colas dicen quién entra en cada una', () => {
    const { estado } = enEscena('aprende', 6);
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
      'Trabajo A | cola-0 | 60 de 120 ms | Le quedan 60 ms. Ha gastado 0 ms de los 10 ms que puede correr en la cola 0. |  | ',
    );
    expect(ver(estado, 'procesador')).toContain('Reparte así: varias colas que aprenden.');
  });

  it('los billetes y el recuento', () => {
    expect(ver(otra('billetes', 3).estado, 'trabajo-c')).toBe(
      'Trabajo C | cola | 10 de 1000 ms | Le quedan 990 ms. Tiene 250 billetes y su recuento va por 40. Lo más que ha estado sin correr son 20 ms. |  | espera trabajo-b',
    );
    expect(ver(motor.iniciar(escena('billetes').configuracion), 'trabajo-b')).toContain(
      'Tiene 50 billetes de los 400 que entran en el sorteo.',
    );
  });
});

describe('lo que descubre cada escena', () => {
  it.each([
    ['convoy', 2, 'Son 110 ms.'],
    ['el-mejor-orden', 0, 'De los seis órdenes salen tres medias: 50 ms, 80 ms, 110 ms.'],
    ['llega-tarde', 2, 'Pasa de 103,3 ms a 50 ms.'],
    ['turnos', 2, 'El retorno medio sube de 10 ms a 14 ms. La respuesta baja de 5 ms a 1 ms.'],
    ['turnos-cortos', 2, 'En el 89. Con turnos de 10 ms habría sido en el 65.'],
    ['solapar', 1, 'Los dos acaban en el 100 y no en el 140.'],
    ['aprende', 0, 'Tarda 20 ms'],
    ['hambre', 2, 'Son 120 ms.'],
    [
      'tramposo',
      2,
      'El 82,6 %. Nunca agota el cupo y nunca baja. Contando lo que ha corrido en total en cada cola se queda en el 48,9 %.',
    ],
    [
      'billetes',
      2,
      'Con el sorteo han corrido A, 30 ms; B, 0 ms; C, 50 ms. Con el recuento, A, 20 ms; B, 10 ms; C, 50 ms.',
    ],
  ])('«%s» se contesta con la opción %i', (id, opcion, trozo) => {
    const respuesta = responderEscena(motor, escena(id));
    expect(respuesta).toMatchObject({ clase: 'respondida', opcion });
    if (respuesta?.clase === 'respondida') expect(respuesta.explicacion).toContain(trozo);
  });

  it('con el impulso, lo peor que espera A son 20 ms', () => {
    const respuesta = responderEscena(motor, escena('hambre'));
    expect(respuesta).toMatchObject({
      explicacion: expect.stringContaining('lo más que espera A son 20 ms'),
    });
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
    const tresIguales = (dura: number) => ['A', 'B', 'C'].map((nombre) => ({ nombre, llega: 0, dura }));
    expect(contestar('convoy', con('convoy', { politica: 'sjf' }))).toBe(1);
    expect(contestar('convoy', con('convoy', { encargos: tresIguales(20) }))).toBe(0);
    const seguidos = con('convoy', {});
    expect(contestar('el-mejor-orden', seguidos)).toBe(2);
    expect(contestar('el-mejor-orden', seguidos, con('convoy', { encargos: tresIguales(40) }))).toBe(1);
    expect(contestar('el-mejor-orden', seguidos, con('convoy', { politica: 'sjf' }))).toBe(0);

    const largo = con('llega-tarde', {});
    expect(contestar('llega-tarde', largo, largo)).toBe(0);
    expect(
      contestar(
        'llega-tarde',
        con('convoy', { encargos: tresIguales(20) }),
        con('convoy', { encargos: tresIguales(15) }),
      ),
    ).toBe(1);

    const seguido = con('turnos', { politica: 'fifo' });
    expect(contestar('turnos', seguido, seguido)).toBe(1);
    expect(contestar('turnos', seguido, con('turnos', {}))).toBe(0);

    expect(contestar('turnos-cortos', con('turnos-cortos', { cambio: 0 }))).toBe(0);
    expect(contestar('turnos-cortos', con('turnos-cortos', { cuanto: 10 }))).toBe(1);

    const reteniendo = con('solapar', {});
    expect(contestar('solapar', reteniendo, reteniendo)).toBe(0);
    const calcula = con('convoy', { encargos: tresIguales(30) });
    expect(contestar('solapar', reteniendo, calcula)).toBe(2);
  });

  it('señalaría otra opción si las colas se portaran de otra manera', () => {
    expect(contestar('aprende', con('aprende', { politica: 'turnos' }))).toBe(1);
    expect(contestar('aprende', con('aprende', { politica: 'fifo' }))).toBe(2);
    expect(contestar('hambre', con('hambre', { impulso: 1 }))).toBe(0);
    expect(contestar('hambre', con('hambre', { impulso: 30 }))).toBe(1);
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
    const sorteo = con('billetes', {}, 8);
    const pasos = con('billetes', { politica: 'pasos' }, 8);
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
