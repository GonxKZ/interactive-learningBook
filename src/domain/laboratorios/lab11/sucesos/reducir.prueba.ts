/** El servidor caso a caso: quién se despierta, a quién espera y cuándo sale cada respuesta. */
import { describe, expect, it } from 'vitest';
import { narrar } from './narrar.ts';
import { buzonDe } from './nucleo.ts';
import { buferes, olvidadas, sinRespuesta } from './piezas.ts';
import { COSTES, PETICION_DEL_LECTOR, conexionDe, iniciar, reducir, siguiente } from './reducir.ts';
import type {
  AccionDeSucesos,
  ConfiguracionDeSucesos,
  EstadoDeSucesos,
  Peticion,
  SucesoDeSucesos,
} from './tipos.ts';

const { llamada, mover, despertar } = COSTES;

/** Una petición corta que llega entera, con lo que se quiera cambiar. */
const pide = (conexion: number, en: number, mas: Partial<Peticion> = {}): Peticion => ({
  conexion,
  trozos: [{ en, bytes: 300 }],
  disco: 0,
  calculo: 0,
  ...mas,
});

const servidor = (cambios: Partial<ConfiguracionDeSucesos>): ConfiguracionDeSucesos => ({
  modo: 'reactor',
  conexiones: 6,
  hilos: 1,
  grupo: 0,
  nucleos: 4,
  aviso: 'nivel',
  apurar: false,
  avisosPorVez: 64,
  bufer: 512,
  peticiones: [],
  ...cambios,
});

interface Historia {
  readonly estado: EstadoDeSucesos;
  readonly sucesos: readonly SucesoDeSucesos[];
}

/** Hace unas acciones y después deja que el servidor siga solo hasta que no quede nada por ocurrir. */
function seguir(desde: EstadoDeSucesos, ...antes: readonly AccionDeSucesos[]): Historia {
  let estado = desde;
  const sucesos: SucesoDeSucesos[] = [];
  const hacer = (accion: AccionDeSucesos): void => {
    const transicion = reducir(estado, accion);
    ({ estado } = transicion);
    sucesos.push(...transicion.sucesos);
  };
  antes.forEach(hacer);
  for (let accion = siguiente(estado); accion !== null; accion = siguiente(estado)) hacer(accion);
  return { estado, sucesos };
}

const hastaElFinal = (cambios: Partial<ConfiguracionDeSucesos>): Historia =>
  seguir(iniciar(servidor(cambios)));

/** Cuándo se contestó a cada conexión de las que se piden; `null` si no se le ha contestado. */
const cuando = ({ estado }: Historia, ...cuales: readonly number[]): readonly (number | null)[] =>
  cuales.map((cual) => conexionDe(estado, cual).contestada);

const deTipo = <Tipo extends SucesoDeSucesos['tipo']>(
  { sucesos }: Historia,
  tipo: Tipo,
): readonly Extract<SucesoDeSucesos, { tipo: Tipo }>[] =>
  sucesos.filter((suceso): suceso is Extract<SucesoDeSucesos, { tipo: Tipo }> => suceso.tipo === tipo);

const LEER = llamada + mover;
const ESCRIBIR = llamada + mover;

describe('un hilo por cliente', () => {
  const cada = { modo: 'hilo-por-cliente', hilos: 6 } as const;

  it('la respuesta tarda lo que cuesta despertar, leer y escribir', () => {
    expect(cuando(hastaElFinal({ ...cada, peticiones: [pide(2, 10)] }), 2)).toEqual([
      10 + despertar + LEER + ESCRIBIR,
    ]);
  });

  it('dos que hablan a la vez no se esperan', () => {
    const [una, otra] = cuando(hastaElFinal({ ...cada, peticiones: [pide(2, 10), pide(4, 10)] }), 2, 4);
    expect(una).toBe(otra);
  });

  it('si no hay núcleos para todos, el que llega después espera turno', () => {
    const historia = hastaElFinal({
      ...cada,
      nucleos: 1,
      peticiones: [pide(2, 10), pide(4, 10), pide(5, 10)],
    });
    const uno = despertar + LEER + ESCRIBIR;
    expect(cuando(historia, 2, 4, 5)).toEqual([10 + uno, 10 + 2 * uno, 10 + 3 * uno]);
    expect(deTipo(historia, 'sin-nucleo').map(({ hilo, delante }) => [hilo, delante])).toEqual([
      [4, 0],
      [5, 1],
    ]);
  });

  it('no se queja de falta de núcleo quien lo consigue en el mismo paso', () => {
    const historia = hastaElFinal({
      nucleos: 1,
      grupo: 1,
      peticiones: [pide(2, 10, { calculo: 1000 })],
    });
    expect(deTipo(historia, 'sin-nucleo')).toEqual([]);
    expect(deTipo(historia, 'calculado')).toHaveLength(1);
  });

  it('mientras espera al disco, su núcleo lo usa otro', () => {
    const historia = hastaElFinal({
      ...cada,
      nucleos: 1,
      peticiones: [pide(2, 10, { disco: 1000 }), pide(4, 10)],
    });
    const [lenta, corta] = cuando(historia, 2, 4);
    expect(corta).toBe(10 + 2 * despertar + 2 * LEER + ESCRIBIR);
    expect(lenta).toBe(10 + despertar + LEER + 1000 + despertar + ESCRIBIR);
  });

  it('un cálculo, en cambio, no lo suelta', () => {
    const historia = hastaElFinal({
      ...cada,
      nucleos: 1,
      peticiones: [pide(2, 10, { calculo: 1000 }), pide(4, 10)],
    });
    const [, corta] = cuando(historia, 2, 4);
    expect(corta).toBeGreaterThan(1000);
  });

  it('un hilo que acaba con su cliente coge la primera conexión de la puerta, aunque esté callada', () => {
    const historia = hastaElFinal({ ...cada, hilos: 2, peticiones: [pide(0, 10), pide(3, 20)] });
    expect(historia.estado.hilos.map(({ conexion }) => conexion)).toEqual([2, 1]);
    expect(historia.estado.puerta).toEqual([3, 4, 5]);
    expect(cuando(historia, 0, 3)).toEqual([10 + despertar + LEER + ESCRIBIR, null]);
  });

  it('si la conexión de la puerta ya tiene algo, lo lee sin dormirse', () => {
    const historia = hastaElFinal({ ...cada, hilos: 1, peticiones: [pide(0, 10), pide(1, 10)] });
    expect(historia.estado.despertares).toBe(1);
    expect(cuando(historia, 1)).toEqual([10 + despertar + 2 * (LEER + ESCRIBIR)]);
  });

  it('no hay más hilos que conexiones, y el que se queda sin ninguna termina', () => {
    const historia = hastaElFinal({ ...cada, hilos: 50, peticiones: [pide(0, 10)] });
    expect(historia.estado.hilos).toHaveLength(6);
    expect(historia.estado.hilos[0]?.fase.tipo).toBe('acabado');
  });
});

describe('el reactor', () => {
  it('recoge de una vez los avisos que haya y atiende uno detrás de otro', () => {
    const historia = hastaElFinal({ peticiones: [pide(3, 10), pide(1, 10)] });
    const listo = 10 + despertar + llamada;
    expect(cuando(historia, 3, 1)).toEqual([listo + LEER + ESCRIBIR, listo + 2 * (LEER + ESCRIBIR)]);
    // La pregunta en la que dormía, dos lecturas y dos respuestas. La siguiente todavía no ha vuelto.
    expect(historia.estado).toMatchObject({ llamadas: 5, despertares: 1, despiertosALaVez: 1 });
  });

  it('si recoge pocos cada vez, pregunta más', () => {
    const peticiones = [pide(3, 10), pide(1, 10), pide(5, 10)];
    const todos = hastaElFinal({ peticiones });
    const deUnoEnUno = hastaElFinal({ peticiones, avisosPorVez: 1 });
    expect(deUnoEnUno.estado.llamadas).toBe(todos.estado.llamadas + 2);
    expect(deTipo(deUnoEnUno, 'recoge-avisos').map(({ avisos, quedan }) => [avisos, quedan])).toEqual([
      [[3], 2],
      [[1], 1],
      [[5], 0],
    ]);
  });

  it('una petición a medias sale de la lista cuando el hilo se duerme, y vuelve a entrar por el final', () => {
    // Las dos llegan en el mismo instante, y la otra mitad de la 3, detrás de la 4.
    const historia = hastaElFinal({
      peticiones: [
        pide(4, 50),
        pide(3, 10, {
          trozos: [
            { en: 10, bytes: 100 },
            { en: 50, bytes: 100 },
          ],
        }),
      ],
    });
    expect(deTipo(historia, 'recoge-avisos').map(({ avisos }) => avisos)).toEqual([[3], [4, 3]]);
    expect(deTipo(historia, 'contesta').map(({ conexion }) => conexion)).toEqual([4, 3]);
    expect(deTipo(historia, 'llega').map(({ encuentra }) => encuentra)).toEqual(['aviso', 'aviso', 'aviso']);
    expect(historia.estado.nucleo.lista).toEqual([]);
  });

  it('por nivel, lo que no cupo se lee al siguiente aviso', () => {
    const historia = hastaElFinal({ peticiones: [pide(3, 10, { trozos: [{ en: 10, bytes: 900 }] })] });
    expect(deTipo(historia, 'lee').map(({ bytes, faltan, quedan }) => [bytes, faltan, quedan])).toEqual([
      [512, 388, 388],
      [388, 0, 0],
    ]);
    expect(sinRespuesta(historia.estado)).toBe(0);
  });

  it('por flanco, lo que no cupo se queda olvidado hasta que llegue algo más', () => {
    const { estado } = hastaElFinal({
      aviso: 'flanco',
      peticiones: [pide(3, 10, { trozos: [{ en: 10, bytes: 900 }] })],
    });
    expect(olvidadas(estado)).toEqual([3]);
    expect(buzonDe(estado.nucleo, 3).bytes).toBe(388);
  });

  it('por flanco y leyendo hasta que no quede nada, contesta igual', () => {
    const historia = hastaElFinal({
      aviso: 'flanco',
      apurar: true,
      peticiones: [
        pide(3, 10, { trozos: [{ en: 10, bytes: 900 }] }),
        pide(4, 10, {
          trozos: [
            { en: 10, bytes: 100 },
            { en: 50, bytes: 100 },
          ],
        }),
      ],
    });
    expect(sinRespuesta(historia.estado)).toBe(0);
    expect(deTipo(historia, 'nada-que-leer').map(({ conexion }) => conexion)).toEqual([4]);
  });

  it('el disco lo para, y con un grupo de trabajo, no', () => {
    const peticiones = [pide(3, 10, { disco: 1000 }), pide(1, 10)];
    const [solo] = cuando(hastaElFinal({ peticiones }), 1);
    const conGrupo = hastaElFinal({ peticiones, grupo: 1 });
    const [acompanado, lenta] = cuando(conGrupo, 1, 3);
    expect(solo).toBeGreaterThan(1000);
    expect(acompanado).toBe(10 + despertar + llamada + LEER + llamada + LEER + ESCRIBIR);
    expect(lenta).toBe(10 + despertar + llamada + LEER + llamada + despertar + 1000 + despertar + ESCRIBIR);
  });

  it('con un trabajador, dos encargos van uno detrás de otro', () => {
    const historia = hastaElFinal({
      grupo: 1,
      peticiones: [pide(3, 10, { calculo: 1000 }), pide(1, 10, { calculo: 1000 })],
    });
    const [una, otra] = cuando(historia, 3, 1);
    expect((otra ?? 0) - (una ?? 0)).toBe(1000 + ESCRIBIR);
    // Cuando llega el segundo encargo, el trabajador todavía se está despertando para el primero.
    expect(deTipo(historia, 'encarga').map(({ delante }) => delante)).toEqual([0, 1]);
    expect(historia.estado.hilos[1]).toMatchObject({
      papel: 'grupo',
      fase: { tipo: 'dormido', espera: 'encargos' },
    });
  });
});

describe('el proactor', () => {
  const pro = { modo: 'proactor' } as const;

  it('entrega juntas las respuestas en la siguiente llamada', () => {
    const historia = hastaElFinal({ ...pro, peticiones: [pide(3, 10), pide(1, 10)] });
    const sale = 10 + despertar + (llamada + 2 * mover) + (llamada + 2 * mover);
    expect(cuando(historia, 3, 1)).toEqual([sale, sale]);
    // La que lo despierta y la que entrega las respuestas.
    expect(historia.estado.llamadas).toBe(2);
  });

  it('tiene un búfer por conexión abierta, y el reactor solo por la que ha hablado', () => {
    const aMedias = [
      pide(3, 10, {
        trozos: [
          { en: 10, bytes: 100 },
          { en: 5000, bytes: 100 },
        ],
      }),
    ];
    const alPrincipio = (cambios: Partial<ConfiguracionDeSucesos>): number =>
      buferes(iniciar(servidor(cambios)));
    expect([alPrincipio(pro), alPrincipio({})]).toEqual([6, 0]);
    let estado = iniciar(servidor({ peticiones: aMedias }));
    for (let paso = 0; paso < 4; paso += 1) ({ estado } = reducir(estado, { tipo: 'sigue' }));
    expect(buferes(estado)).toBe(1);
  });

  it('vuelve a pedir la lectura mientras falte algo', () => {
    const historia = hastaElFinal({
      ...pro,
      peticiones: [pide(3, 10, { trozos: [{ en: 10, bytes: 900 }] })],
    });
    expect(deTipo(historia, 'ya-estaba').map(({ bytes, faltan }) => [bytes, faltan])).toEqual([
      [512, 388],
      [388, 0],
    ]);
  });

  describe('si al pedir otra lectura ya había llegado algo, el sistema la hace en el acto', () => {
    /** El cliente ha mandado la mitad, el hilo se ha puesto en marcha y, antes de que recoja, pasa algo más. */
    const recogiendo = (antes: AccionDeSucesos, cambios: Partial<ConfiguracionDeSucesos> = {}): Historia => {
      const partida = iniciar(servidor({ ...pro, ...cambios }));
      let { estado } = reducir(partida, { tipo: 'habla', conexion: 1, clase: 'a-medias' });
      for (const accion of [antes, { tipo: 'sigue' }] as const) ({ estado } = reducir(estado, accion));
      return reducir(estado, { tipo: 'sigue' });
    };
    const citadas = ({ sucesos }: Historia): readonly (readonly string[] | undefined)[] =>
      sucesos.map((suceso) => narrar(suceso).piezas);

    it('la cola se vacía y se llena de lo mismo, y no se cita', () => {
      const historia = recogiendo({ tipo: 'habla', conexion: 1, clase: 'a-medias' });
      expect(deTipo(historia, 'lee-en-el-acto')).toEqual([
        { tipo: 'lee-en-el-acto', conexion: 1, bytes: 300, quedan: 0, colaIgual: true },
      ]);
      expect(citadas(historia)).toEqual([['conexion-2'], ['conexion-2'], ['sistema-2', 'bufer-2']]);
    });

    it('con un búfer pequeño, lo que no cabe espera a la siguiente', () => {
      const historia = recogiendo({ tipo: 'habla', conexion: 1, clase: 'a-medias' }, { bufer: 200 });
      // De los 300 primeros quedaban 100, y han llegado otros 300.
      expect(deTipo(historia, 'lee-en-el-acto')).toMatchObject([{ bytes: 200, quedan: 200 }]);
    });

    it('si ha colgado, la lectura vuelve sin nada', () => {
      const historia = recogiendo({ tipo: 'cuelga', conexion: 1 });
      expect(deTipo(historia, 'lee-en-el-acto')).toMatchObject([{ bytes: 0, quedan: 0, colaIgual: true }]);
      expect(citadas(historia).at(-1)).toEqual([]);
    });

    it('si la cola cambia, se cita', () => {
      const historia = recogiendo({ tipo: 'habla', conexion: 3, clase: 'corta' });
      expect(deTipo(historia, 'lee-en-el-acto')).toEqual([]);
      expect(deTipo(historia, 'recoge-hechas')).toMatchObject([{ colaIgual: false }]);
      expect(citadas(historia)[0]).toEqual(['hechas', 'conexion-2', 'conexion-4']);
    });
  });

  it('el disco se pide como lo demás, y nadie lo espera', () => {
    const historia = hastaElFinal({ ...pro, peticiones: [pide(3, 10, { disco: 1000 }), pide(1, 10)] });
    const [lenta, corta] = cuando(historia, 3, 1);
    expect(corta).toBeLessThan(50);
    expect(lenta).toBeGreaterThan(1000);
    expect(deTipo(historia, 'pide-al-disco')).toHaveLength(1);
    expect(deTipo(historia, 'trae-el-disco')).toEqual([{ tipo: 'trae-el-disco', conexion: 3, hilo: null }]);
  });

  it('lo que se termina mientras calcula lo encuentra sin llamar otra vez', () => {
    const historia = hastaElFinal({ ...pro, peticiones: [pide(3, 10, { calculo: 1000 }), pide(1, 500)] });
    expect(deTipo(historia, 'recoge-hechas').map(({ sinLlamar }) => sinLlamar)).toEqual([false, true, false]);
    expect(historia.estado.llamadas).toBe(2);
  });

  it('un cálculo que además necesita el disco hace las dos cosas, y en el grupo solo se calcula', () => {
    const peticiones = [pide(3, 10, { disco: 1000, calculo: 2000 })];
    const solo = hastaElFinal({ ...pro, peticiones });
    const conGrupo = hastaElFinal({ ...pro, grupo: 1, peticiones });
    expect(deTipo(solo, 'calculado').map(({ papel }) => papel)).toEqual(['avisos']);
    expect(deTipo(conGrupo, 'calculado').map(({ papel }) => papel)).toEqual(['grupo']);
    expect(deTipo(conGrupo, 'va-al-disco')).toEqual([]);
    expect(cuando(solo, 3)[0]).toBeGreaterThan(3000);
    expect(cuando(conGrupo, 3)[0]).toBeGreaterThan(3000);
  });
});

describe.each(['hilo-por-cliente', 'reactor', 'proactor'] as const)('lo que hace el lector (%s)', (modo) => {
  const vacio = (): EstadoDeSucesos => iniciar(servidor({ modo, hilos: 6 }));

  it.each([
    ['corta', 0],
    ['con-disco', PETICION_DEL_LECTOR.micros],
    ['con-calculo', PETICION_DEL_LECTOR.micros],
  ] as const)('una petición %s tiene respuesta', (clase, alMenos) => {
    const historia = seguir(vacio(), { tipo: 'habla', conexion: 4, clase });
    const [respondida] = cuando(historia, 4);
    expect(respondida).toBeGreaterThan(alMenos);
    expect(respondida).toBeLessThan(alMenos + 50);
  });

  it('media petición espera a la otra media, y con ella se contesta', () => {
    const accion = { tipo: 'habla', conexion: 4, clase: 'a-medias' } as const;
    const aMedias = seguir(vacio(), accion);
    expect(conexionDe(aMedias.estado, 4)).toMatchObject({ pide: 600, enviados: 300, completa: null });
    expect(cuando(seguir(aMedias.estado, accion), 4)[0]).not.toBeNull();
  });

  it('si el cliente cuelga, el servidor se entera y cierra', () => {
    const accion = { tipo: 'habla', conexion: 4, clase: 'a-medias' } as const;
    const historia = seguir(seguir(vacio(), accion).estado, { tipo: 'cuelga', conexion: 4 });
    expect(conexionDe(historia.estado, 4)).toMatchObject({ cerrada: true, contestada: null });
    expect(deTipo(historia, 'se-despide')).toHaveLength(1);
  });

  it('dice por qué no puede hacer algo, y no cambia nada', () => {
    const estado = iniciar(servidor({ modo, hilos: 6, peticiones: [pide(1, 100)] }));
    const corta = (conexion: number): AccionDeSucesos => ({ tipo: 'habla', conexion, clase: 'corta' });
    const probar = (desde: EstadoDeSucesos, accion: AccionDeSucesos): string => {
      const { estado: despues, sucesos } = reducir(desde, accion);
      expect(despues).toBe(desde);
      const [suceso] = sucesos;
      return suceso?.tipo === 'no-procede' ? suceso.porque : 'ha hecho algo';
    };
    expect(probar(estado, corta(99))).toBe('Esa conexión no existe.');
    expect(probar(estado, corta(1))).toBe('Ese cliente ya está hablando.');
    expect(probar(estado, { tipo: 'cuelga', conexion: -1 })).toBe('Esa conexión no existe.');

    const { estado: pedido } = reducir(estado, corta(4));
    expect(probar(pedido, corta(4))).toBe('Ese cliente ya lo ha pedido todo y espera la respuesta.');
    expect(probar(pedido, { tipo: 'cuelga', conexion: 4 })).toBe(
      'Ese cliente ya lo ha pedido todo, y no cuelga hasta tener la respuesta.',
    );

    const { estado: colgado } = reducir(estado, { tipo: 'cuelga', conexion: 4 });
    expect(probar(colgado, corta(4))).toBe('Ese cliente ya ha colgado.');
    expect(probar(colgado, { tipo: 'cuelga', conexion: 4 })).toBe('Ese cliente ya ha colgado.');

    const { estado: final } = seguir(estado);
    expect(probar(final, corta(1))).toBe('Esa conexión ya está cerrada.');
    expect(probar(final, { tipo: 'cuelga', conexion: 1 })).toBe('Esa conexión ya está cerrada.');
    expect(probar(final, { tipo: 'sigue' })).toBe(
      'No queda nada en marcha: todos los hilos duermen y ningún cliente va a hablar.',
    );
  });

  it('al colgar se olvida lo que ese cliente iba a mandar', () => {
    const estado = iniciar(servidor({ modo, hilos: 6, peticiones: [pide(1, 100), pide(2, 100)] }));
    const { estado: final } = seguir(estado, { tipo: 'cuelga', conexion: 1 });
    expect(conexionDe(final, 1)).toMatchObject({ cerrada: true, enviados: 0 });
    expect(conexionDe(final, 2).contestada).not.toBeNull();
  });
});
