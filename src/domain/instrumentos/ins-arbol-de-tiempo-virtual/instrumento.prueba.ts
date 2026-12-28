import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDelTiempoVirtual } from './instrumento.ts';
import { porQueFue } from './textos.ts';
import type { Accion, Configuracion, Encargo, Estado } from './maquina.ts';

const { motor, escenarios } = mesaDelTiempoVirtual;
const SIGUE = { tipo: 'sigue' } as const;

const escena = (id: string) => {
  const encontrada = escenarios.find((candidata) => candidata.id === id);
  if (encontrada === undefined) throw new Error(`No hay ninguna escena ${id}`);
  return encontrada;
};

const contar = (estado: Estado, accion: Accion): string =>
  `${motor.describir(accion, estado)} → ${motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ')}`;

function seguir(configuracion: Configuracion, pasos: number): { estado: Estado; lineas: readonly string[] } {
  let estado = motor.iniciar(configuracion);
  const lineas: string[] = [];
  for (let paso = 0; paso < pasos; paso += 1) {
    lineas.push(contar(estado, SIGUE));
    ({ estado } = motor.reducir(estado, SIGUE));
  }
  return { estado, lineas };
}
const enEscena = (id: string, pasos: number, cambio: Partial<Configuracion> = {}) =>
  seguir({ ...escena(id).configuracion, ...cambio }, pasos);

describe('lo que se lee en cada paso', () => {
  it('con CFS', () => {
    expect(enEscena('amable', 2).lineas).toEqual([
      'Corre A, la de más a la izquierda de las que empatan → A corre 18,08 ms. Su reloj avanza lo mismo.',
      'Corre B, que es la que lleva menos tiempo virtual → B corre 5,92 ms. Su reloj avanza 18,08 ms, porque su peso es 335.',
    ]);
  });

  it('con EEVDF, y cuando alguien despierta', () => {
    const { lineas } = enEscena('musica', 5);
    expect(lineas[0]).toBe(
      'Corre A, la de más a la izquierda de las que empatan → A corre 2,8 ms. Su reloj avanza lo mismo.',
    );
    expect(lineas[2]).toMatch(
      /^Corre C, que tiene el plazo más próximo entre las que pueden elegirse → C corre /u,
    );
    expect(lineas[3]).toBe(
      'Corre A, la de más a la izquierda de las que empatan → A corre 1,6 ms. Su reloj avanza lo mismo. Se para ahí porque alguien despierta. M despierta y entra en el árbol con 3,33 ms de tiempo virtual.',
    );
  });

  it('con una sola tarea, y cuando duermen todas', () => {
    const sola: Encargo = { nombre: 'A', nice: -20, porcion: 3, ritmo: { corre: 1, duerme: 2 } };
    const { lineas } = enEscena('amable', 2, { tareas: [sola] });
    expect(lineas).toEqual([
      'Corre A, que es la única despierta → A corre 1 ms. Su reloj avanza 0,01 ms, porque su peso es 88\u202F761. Después se duerme.',
      'El procesador se queda parado hasta que despierte alguna → El procesador está parado 2 ms, porque duermen todas. A despierta y entra en el árbol con 0,01 ms de tiempo virtual.',
    ]);
  });

  it('al cambiar el nice', () => {
    const estado = motor.iniciar(escena('amable').configuracion);
    expect(contar(estado, { tipo: 'nice', quien: 'A', valor: -5 })).toBe(
      'A pasa a nice −5 → A tiene ahora nice −5 y peso 3121. Si quieren correr todas, le toca el 90,3 %.',
    );
    expect(contar(estado, { tipo: 'nice', quien: 'B', valor: 99 })).toContain('B pasa a nice 19 → ');
    expect(contar(estado, { tipo: 'nice', quien: 'B', valor: -99 })).toContain('B pasa a nice −20 → ');
    expect(contar(estado, { tipo: 'nice', quien: 'B', valor: Number.NaN })).toContain('B pasa a nice 0 → ');
    expect(contar(estado, { tipo: 'nice', quien: 'Z', valor: 1 })).toContain('No hay ninguna tarea Z.');
    expect(contar(motor.iniciar({ ...escena('amable').configuracion, tareas: [] }), SIGUE)).toContain(
      'No queda ninguna tarea que quiera correr.',
    );
  });

  it('señala las piezas que cambian', () => {
    const afectadas = (suceso: Parameters<typeof motor.narrar>[0]) => motor.narrar(suceso).piezas;
    const corre = { tipo: 'corre', peso: 1024, desde: 0, hasta: 1, avanza: 1, motivo: 'porcion' } as const;
    expect(afectadas({ ...corre, quien: 'A' })).toEqual(['procesador', 'tarea-a']);
    expect(afectadas({ tipo: 'despierta', quien: 'B', cuando: 0, virtual: 0 })).toEqual(['tarea-b', 'arbol']);
    expect(afectadas({ tipo: 'nice', quien: 'B', valor: 0, peso: 1, parte: 1 })).toEqual(['tarea-b']);
    expect(afectadas({ tipo: 'parado', desde: 0, hasta: 1 })).toEqual(['procesador']);
    expect(afectadas({ tipo: 'no-existe', quien: 'Z' })).toBeUndefined();
    expect(motor.narrar({ tipo: 'nadie' })).not.toHaveProperty('piezas');
  });

  it('el reloj es el tiempo que ha pasado', () => {
    const { estado } = enEscena('seis-iguales', 1);
    expect(motor.reloj?.momento(estado)).toBe(4000);
    expect(motor.reloj?.describir(12_345)).toBe('12,35 ms');
  });
});

describe('las piezas', () => {
  const ver = (estado: Estado, id: string): string => {
    const pieza = motor.examinar(estado, id);
    if (pieza === null) return 'no existe';
    const { nombre, padre, valor, explicacion, partes, relaciones } = pieza;
    const vinculos = relaciones.map(({ tipo, hacia, explicacion: porque }) => `${tipo} ${hacia}: ${porque}`);
    return [nombre, padre ?? '-', valor, explicacion, [...partes].join(' '), vinculos.join(' ')].join(' | ');
  };

  it('solo hay sitio para dormir si alguien duerme', () => {
    const de = (id: string) => motor.piezas(motor.iniciar(escena(id).configuracion));
    expect(de('amable')).toEqual(['procesador', 'arbol', 'relojes', 'media']);
    expect(de('dormilona')).toEqual(['procesador', 'arbol', 'durmiendo', 'relojes', 'media']);
    expect(motor.piezas(enEscena('dormilona', 12).estado)).toEqual([
      'procesador',
      'arbol',
      'relojes',
      'media',
    ]);
    expect(motor.piezas(enEscena('musica', 6).estado)).toContain('durmiendo');
  });

  it('el árbol y sus nodos, con CFS', () => {
    const estado = motor.iniciar(escena('seis-iguales').configuracion);
    expect(ver(estado, 'arbol')).toBe(
      'El árbol | - | 6 tareas | Ordenado por tiempo virtual, de izquierda a derecha. Para llegar a cualquiera hay que mirar 4 como mucho. | tarea-a tarea-b tarea-c tarea-d tarea-e tarea-f | ',
    );
    expect(ver(estado, 'tarea-b')).toBe(
      'Tarea B | arbol | 0 ms | Tiene nice 0, que son 1024 de peso. Le toca el 16,7 % y ha corrido 0 ms. En el árbol es un nodo negro. |  | apunta tarea-a: Su hijo izquierdo, con un número más bajo o igual. apunta tarea-d: Su hijo derecho, con un número más alto o igual.',
    );
    expect(ver(estado, 'tarea-f')).toContain('En el árbol es un nodo rojo. |  | ');
    expect(ver(estado, 'procesador')).toBe(
      'El procesador | - | Libre | La siguiente es A, durante 4 ms como mucho. |  | necesita tarea-a: Es la que toca según la regla.',
    );
    expect(ver(estado, 'media')).toContain('La media del tiempo virtual | - | 0 ms | Por donde irían todas');
    expect(ver(estado, 'durmiendo')).toBe('no existe');
    expect(ver(estado, 'tarea-z')).toBe('no existe');
  });

  it('las deudas, con EEVDF', () => {
    const inicial = motor.iniciar(escena('porcion-corta').configuracion);
    expect(ver(inicial, 'tarea-a')).toContain('Va por la media, así que puede elegirse. Su plazo es 3 ms.');
    const { estado } = enEscena('porcion-corta', 1);
    expect(ver(estado, 'arbol')).toContain('Ordenado por plazo, de izquierda a derecha.');
    expect(ver(estado, 'tarea-a')).toContain('Va 0,33 ms por detrás de la media, así que puede elegirse.');
    expect(ver(estado, 'tarea-c')).toContain(
      'Le toca el 33,3 % y ha corrido 1 ms. Va 0,67 ms por delante de la media, y tiene que esperar a que la alcancen. Su plazo es 2 ms.',
    );
    expect(ver(estado, 'procesador')).toContain('| Hasta los 1 ms ha sido de C |');
    expect(ver(estado, 'media')).toContain('| 0,33 ms |');
  });

  it('las que se llevan menos de una milésima no dicen lo contrario de lo que son', () => {
    const inicial = motor.iniciar(escena('porcion-corta').configuracion);
    const con = (...virtuales: readonly number[]): Estado => ({
      ...inicial,
      tareas: inicial.tareas.map((tarea, lugar) => ({ ...tarea, virtual: virtuales[lugar] ?? 0 })),
    });
    // La media va por 0,33 µs.
    expect(ver(con(0, 0, 1), 'tarea-c')).toContain(
      'Va 0,001 ms por delante de la media, y tiene que esperar',
    );
    expect(ver(con(0, 0, 1), 'tarea-a')).toContain('Va por la media, así que puede elegirse.');
    // Y por 0,67: C la pasa por menos de medio microsegundo.
    expect(ver(con(0, 1, 1), 'tarea-c')).toContain(
      'Va una pizca por delante de la media, y tiene que esperar',
    );
    expect(ver(con(0, 1, 1), 'tarea-a')).toContain(
      'Va 0,001 ms por detrás de la media, así que puede elegirse.',
    );
  });

  it('cada rato dice por qué fue de esa, con CFS', () => {
    expect(ver(enEscena('seis-iguales', 1).estado, 'procesador')).toContain('| procesador/desde-0 |');
    expect(ver(enEscena('seis-iguales', 1).estado, 'procesador/desde-0')).toBe(
      'Corre A | procesador | de 0 ms a 4 ms | A los 0 ms, A, B, C, D, E y F empataban a 0 ms de tiempo virtual. Entró A, la de más a la izquierda. |  | posee tarea-a: Era quien tenía el procesador. compite tarea-b: También quería correr, y se quedó esperando. compite tarea-c: También quería correr, y se quedó esperando. compite tarea-d: También quería correr, y se quedó esperando. compite tarea-e: También quería correr, y se quedó esperando. compite tarea-f: También quería correr, y se quedó esperando.',
    );
    const { estado } = enEscena('amable', 3);
    expect(
      estado.ratos.map((rato) => motor.examinar(estado, `procesador/desde-${rato.desde}`)?.explicacion),
    ).toEqual([
      'A los 0 ms, A y B empataban a 0 ms de tiempo virtual. Entró A, la de más a la izquierda.',
      'A los 18,084 ms, B era la que menos tiempo virtual llevaba, 0 ms. La siguiente era A, con 18,08 ms.',
      'A los 24 ms, A y B empataban a 18,08 ms de tiempo virtual. Entró A, la de más a la izquierda.',
    ]);
    expect(ver(estado, 'procesador/desde-1')).toBe('no existe');
  });

  it('si redondeados parecen iguales, los escribe enteros', () => {
    const eleccion = {
      cuando: 9000,
      media: 0,
      candidatas: [
        { nombre: 'A', virtual: 5001, plazo: 0, puede: true },
        { nombre: 'B', virtual: 5002, plazo: 0, puede: true },
      ],
    };
    const rato = { quien: 'A', desde: 9000, hasta: 9500, avanza: 500, elecciones: [eleccion] };
    expect(porQueFue('cfs', rato)).toBe(
      'A los 9 ms, A era la que menos tiempo virtual llevaba, 5,001 ms. La siguiente era B, con 5,002 ms.',
    );
  });

  it('y con EEVDF, quién tenía que esperar y qué plazos había', () => {
    const { estado } = enEscena('porcion-corta', 4);
    expect(
      estado.ratos.map((rato) => motor.examinar(estado, `procesador/desde-${rato.desde}`)?.explicacion),
    ).toEqual([
      'A los 0 ms, la media iba por 0 ms, y no la pasaba ninguna. El plazo más próximo era el de C, 1 ms. El de A era 3 ms.',
      'A los 1 ms, la media iba por 0,33 ms, y C tenía que esperar, porque la pasaba. A y B tenían el mismo plazo, 3 ms. Entró A, la de más a la izquierda.',
      'A los 4 ms, la media iba por 1,33 ms, y A tenía que esperar, porque la pasaba. El plazo más próximo era el de C, 2 ms. El de B era 3 ms.',
      'A los 5 ms, la media iba por 1,67 ms, y C y A tenían que esperar, porque la pasaban. Solo quedaba B.',
    ]);
  });

  it('si empatan más de dos plazos, los nombra a todos', () => {
    const { estado } = enEscena('musica', 1);
    expect(motor.examinar(estado, 'procesador/desde-0')?.explicacion).toBe(
      'A los 0 ms, la media iba por 0 ms, y no la pasaba ninguna. A, B y C tenían el mismo plazo, 2,8 ms. Entró A, la de más a la izquierda.',
    );
  });

  it('un rato sin nadie, o con una sola', () => {
    const configuracion = {
      ...escena('amable').configuracion,
      tareas: [{ nombre: 'A', nice: 0, porcion: 1, despierta: 5 }],
    };
    const parado = motor.reducir(motor.iniciar(configuracion), SIGUE).estado;
    expect(ver(parado, 'procesador/desde-0')).toBe(
      'Parado | procesador | de 0 ms a 5 ms | Dormían todas, y no había a quién poner. |  | ',
    );
    const corre = motor.reducir(parado, SIGUE).estado;
    expect(ver(corre, 'procesador/desde-5000')).toContain('| A los 5 ms era la única despierta. |');
  });

  it('si sigue la misma, cuenta la última vez que se miró', () => {
    const { estado } = enEscena('dormilona', 24);
    const deB = estado.ratos.find(({ quien }) => quien === 'B');
    expect(motor.examinar(estado, `procesador/desde-${String(deB?.desde)}`)?.explicacion).toMatch(
      /^A los 200 ms, B era la que menos tiempo virtual llevaba, 0 ms\. La siguiente era A, con 200 ms\. Se miró \d+ veces más, y siguió ella\. A los /u,
    );
  });

  it('los relojes dicen a qué velocidad van y qué no han corrido', () => {
    const { estado } = enEscena('amable', 2);
    expect(ver(estado, 'relojes')).toBe(
      'Los relojes | - | Van 24 ms de verdad | Cada uno mide el tiempo virtual de una tarea. Solo avanza mientras corre, y con 1024 de peso va a la hora. | relojes/de-a relojes/de-b | ',
    );
    expect(ver(estado, 'relojes/de-a')).toContain(
      '| Con nice 0, va a la hora. Ha corrido 18,08 ms de verdad. |',
    );
    expect(ver(estado, 'relojes/de-b')).toBe(
      'El reloj de B | relojes | 18,08 ms | Con nice 5, va 3,1 veces más deprisa. Ha corrido 5,92 ms de verdad. |  | describe tarea-b: Es lo que se mira para ordenarla en el árbol.',
    );
    expect(ver(enEscena('misma-distancia', 1).estado, 'relojes/de-a')).toContain(
      'Con nice −10, va 9,3 veces más despacio.',
    );
    const margen = enEscena('dormilona', 12, { alDespertar: 'con-margen' }).estado;
    expect(ver(margen, 'relojes/de-b')).toContain(
      'Al despertar se lo adelantaron 188 ms, que no ha corrido.',
    );
  });

  it('cada tarea enseña su nice y lo que ha corrido, sin redondear', () => {
    const cifras = motor.examinar(enEscena('misma-distancia', 1).estado, 'tarea-a')?.cifras;
    expect(cifras?.map(({ nombre, valor }) => `${nombre}: ${valor}`)).toEqual([
      'Nice: −10',
      'Ha corrido: 15,856 ms',
    ]);
  });

  it('las que duermen no están en el árbol', () => {
    const estado = motor.iniciar(escena('dormilona').configuracion);
    expect(ver(estado, 'arbol')).toContain('| 1 tarea |');
    expect(ver(estado, 'tarea-b')).toBe(
      'Tarea B | durmiendo | 0 ms | Duerme hasta los 200 ms. Mientras tanto no está en el árbol y su reloj no avanza. |  | ',
    );
    expect(ver(estado, 'durmiendo')).toBe(
      'Durmiendo | - | 1 | Las que esperan algo. No compiten por el procesador y no están en el árbol. | tarea-b | ',
    );
  });

  it('si duermen todas, no hay nadie a quien elegir', () => {
    const estado = motor.iniciar({
      ...escena('amable').configuracion,
      tareas: [{ nombre: 'A', nice: 0, porcion: 1, despierta: 5 }],
    });
    expect(ver(estado, 'procesador')).toBe(
      'El procesador | - | Libre | No hay nadie que quiera correr. |  | ',
    );
    expect(ver(estado, 'arbol')).toBe('El árbol | - | 0 tareas | Está vacío, porque duermen todas. |  | ');
    expect(ver(motor.reducir(estado, SIGUE).estado, 'procesador')).toContain('| Hasta los 5 ms parado |');
  });
});

describe('lo que descubre cada escena', () => {
  it.each([
    ['amable', 1, 'A tiene que llevarse el 75,3 % del procesador.'],
    ['misma-distancia', 1, 'El 66,1 % y el 66,3 %.'],
    ['dormilona', 2, 'Corre 204 ms y A no ve el procesador hasta que B la alcanza. Con el margen son 12 ms.'],
    ['porcion-corta', 1, 'C ha corrido 9 veces y A, 4. De procesador lleva el 33,3 %.'],
    ['musica', 1, 'Con la porción normal ha llegado a esperar 6,8 ms. Con la corta, 0,4 ms.'],
  ])('«%s» se contesta con la opción %i', (id, opcion, trozo) => {
    const respuesta = responderEscena(motor, escena(id));
    expect(respuesta).toMatchObject({ clase: 'respondida', opcion });
    if (respuesta?.clase === 'respondida') expect(respuesta.explicacion).toContain(trozo);
  });

  const contestar = (id: string, primero: Estado, segundo: Estado = primero): number => {
    const { prediccion } = escena(id);
    const [uno, otro] = [primero, segundo].map((estado) => ({ estado, terminada: false }));
    if (prediccion === undefined || uno === undefined || otro === undefined)
      throw new Error(`«${id}» no pregunta nada`);
    if (prediccion.segun === 'esta-historia') return prediccion.correcta([uno]);
    return prediccion.correcta([uno, otro]);
  };
  const conNice = (...nices: readonly number[]): Estado =>
    enEscena('amable', 12, {
      tareas: nices.map((nice, lugar) => ({ nombre: 'ABC'[lugar] ?? '', nice, porcion: 3 })),
    }).estado;

  it('señalaría otra opción si saliera otra cosa', () => {
    const { estado } = enEscena('amable', 12);
    const adelantar = (quien: string, cuanto: number): Estado => ({
      ...estado,
      tareas: estado.tareas.map((una) => ({ ...una, virtual: una.nombre === quien ? cuanto : 0 })),
    });
    expect(contestar('amable', adelantar('A', 24_001))).toBe(0);
    expect(contestar('amable', adelantar('A', 24_000))).toBe(1);
    expect(contestar('amable', adelantar('B', 24_000))).toBe(1);
    expect(contestar('amable', adelantar('B', 24_001))).toBe(2);
    expect(contestar('misma-distancia', conNice(0, 5), conNice(0, 0))).toBe(0);
    expect(contestar('misma-distancia', conNice(0, 0), conNice(0, 5))).toBe(2);
    expect(contestar('dormilona', enEscena('dormilona', 20, { alDespertar: 'con-margen' }).estado)).toBe(0);
    const medio = enEscena('dormilona', 20, {
      tareas: [
        { nombre: 'A', nice: 0, porcion: 3 },
        { nombre: 'B', nice: 0, porcion: 3, despierta: 40 },
      ],
    }).estado;
    expect(contestar('dormilona', medio)).toBe(1);
    expect(contestar('porcion-corta', conNice(0, 0, -10))).toBe(0);
    expect(contestar('porcion-corta', conNice(0, 0, 10))).toBe(2);
    const { comparar, configuracion } = escena('musica');
    if (comparar === undefined) throw new Error('No compara');
    const [normal, corta] = [configuracion, comparar.configuracion].map((una) => seguir(una, 60).estado);
    if (normal === undefined || corta === undefined) throw new Error('Faltan historias');
    expect(contestar('musica', normal, normal)).toBe(0);
    expect(contestar('musica', corta, normal)).toBe(2);
  });
});

describe('lo que se cumple siempre', () => {
  const [equilibrado, losJustos, susNumeros, hayAQuien, suma] = motor.invariantes;
  const { estado } = enEscena('libre', 30);

  it('en un estado cualquiera se cumplen todas', () => {
    for (const invariante of motor.invariantes) expect(invariante.seCumple(estado)).toBe(true);
    expect(equilibrado?.seCumple({ ...estado, arbol: null })).toBe(true);
    expect(hayAQuien?.seCumple({ ...estado, tareas: [] })).toBe(true);
  });

  it('en el árbol no sobra ni falta nadie', () => {
    expect(losJustos?.seCumple({ ...estado, arbol: null })).toBe(false);
    expect(losJustos?.seCumple({ ...estado, tareas: estado.tareas.slice(1) })).toBe(false);
    const cambiadas = estado.tareas.map((una, lugar) => (lugar === 0 ? { ...una, nombre: 'Z' } : una));
    expect(losJustos?.seCumple({ ...estado, tareas: cambiadas })).toBe(false);
  });

  it('un nodo no puede llevar un número que no es el de su tarea', () => {
    const [una, ...otras] = estado.tareas;
    if (una === undefined) throw new Error('La escena no tiene tareas');
    const movida = { ...una, virtual: una.virtual + 1, plazo: una.plazo + 1 };
    expect(susNumeros?.seCumple({ ...estado, tareas: [movida, ...otras] })).toBe(una.despierta !== null);
  });

  it('la suma se rompe si a una le falta tiempo', () => {
    const mal = { ...estado, tareas: estado.tareas.map((una) => ({ ...una, corrido: una.corrido + 1 })) };
    expect(suma?.seCumple(mal)).toBe(false);
    const parado = enEscena('dormilona', 1).estado;
    expect(
      suma?.seCumple({
        ...parado,
        ratos: [{ quien: null, desde: 0, hasta: 9, avanza: 0, elecciones: [] }, ...parado.ratos],
      }),
    ).toBe(true);
  });
});
