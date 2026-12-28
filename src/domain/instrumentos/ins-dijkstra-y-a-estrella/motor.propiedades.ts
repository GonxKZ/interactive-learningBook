import { fc, test as propiedad } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { caminoHasta, cerrar, empezar, tarda, tiemposDeVerdad } from './busqueda.ts';
import type { Busqueda } from './busqueda.ts';
import {
  callesDe,
  CIUDAD,
  COLUMNAS,
  ESQUINAS,
  filaDe,
  FILAS,
  LLEGADA,
  manzanas,
  MUROS,
  SALIDA,
} from './ciudad.ts';
import { mesaDeLaCiudad } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const { motor, escenarios } = mesaDeLaCiudad;
const CERRAR: Accion = { tipo: 'cerrar' };

function historia(configuracion: Configuracion) {
  const dichos: string[] = [];
  let estado: Estado = motor.iniciar(configuracion);
  while (motor.siguiente(estado) !== null) {
    const paso = motor.reducir(estado, CERRAR);
    estado = paso.estado;
    dichos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, dichos };
}
const con = (porCalle: number, cortadas: readonly number[] = []): ReturnType<typeof historia> =>
  historia({ porCalle, cortadas });

/** La búsqueda entera, sin contar nada de lo que pasa. */
function buscar(porCalle: number, cortadas: readonly number[]): Busqueda {
  let busqueda = empezar(porCalle, cortadas);
  for (let cierre = cerrar(busqueda); cierre !== null; cierre = cerrar(busqueda)) ({ busqueda } = cierre);
  return busqueda;
}

const CORTADAS = fc
  .uniqueArray(fc.nat(ESQUINAS - 1), { maxLength: 24 })
  .map((todas) => todas.filter((una) => una !== SALIDA && una !== LLEGADA));

/** Las cuatro vecinas de la salida. */
const ENCERRADA = callesDe(SALIDA, CIUDAD).map(({ hacia }) => hacia);

describe('la ciudad', () => {
  it('cada calle tarda lo mismo a la ida que a la vuelta', () => {
    for (let esquina = 0; esquina < ESQUINAS; esquina++) {
      for (const { hacia, segundos } of callesDe(esquina, CIUDAD)) {
        expect(callesDe(hacia, CIUDAD)).toContainEqual({ hacia: esquina, segundos });
        expect(segundos).toBeGreaterThanOrEqual(10);
        expect(segundos).toBeLessThanOrEqual(20);
        expect(manzanas(esquina, hacia)).toBe(1);
      }
    }
    const cuantas = Array.from({ length: ESQUINAS }, (_, esquina) => callesDe(esquina, CIUDAD).length);
    expect(cuantas.reduce((suma, una) => suma + una, 0)).toBe(
      2 * (FILAS * (COLUMNAS - 1) + COLUMNAS * (FILAS - 1)),
    );
  });
});

describe('la búsqueda', () => {
  it('con pista llega en el mismo tiempo y cierra muchas menos', () => {
    const [dijkstra, estrella] = [con(0).estado, con(10).estado];
    expect([tarda(dijkstra), tarda(estrella)]).toEqual([94, 94]);
    expect([dijkstra.cerradas.length, estrella.cerradas.length]).toEqual([51, 14]);
  });

  it('con una pista que se pasa, cierra menos todavía y el camino es peor', () => {
    const { estado } = con(20);
    expect([tarda(estado), estado.cerradas.length]).toEqual([123, 8]);
  });

  it.each([
    ['recto', 171, 63, 49],
    ['enU', 178, 59, 51],
  ] as const)('con el muro %s hay que rodearlo, y la pista ayuda menos', (cual, segundos, sin, conElla) => {
    const [dijkstra, estrella] = [con(0, MUROS[cual]).estado, con(10, MUROS[cual]).estado];
    expect([tarda(dijkstra), tarda(estrella)]).toEqual([segundos, segundos]);
    expect([dijkstra.cerradas.length, estrella.cerradas.length]).toEqual([sin, conElla]);
  });

  it('el camino va de esquina en esquina y suma lo que se dice', () => {
    const { estado } = con(10);
    const camino = caminoHasta(LLEGADA, estado);
    expect(camino[0]).toBe(SALIDA);
    const tiempos = camino.slice(1).map((esquina, lugar) => {
      const previa = camino[lugar] ?? SALIDA;
      return callesDe(previa, CIUDAD).find(({ hacia }) => hacia === esquina)?.segundos ?? NaN;
    });
    expect(tiempos.reduce((suma, uno) => suma + uno, 0)).toBe(94);
  });

  propiedad.prop([CORTADAS, fc.constantFrom(0, 5, 10)])(
    'con cualquier muro, si la pista no se pasa el tiempo es el mejor',
    (cortadas, porCalle) => {
      expect(tarda(buscar(porCalle, cortadas))).toBe(tiemposDeVerdad(cortadas)[LLEGADA]);
    },
  );

  propiedad.prop([CORTADAS])('con pista no cierra nunca más que sin ella, salvo empates', (cortadas) => {
    const [dijkstra, estrella] = [buscar(0, cortadas), buscar(10, cortadas)];
    const tiempo = tarda(estrella);
    if (tiempo === null) return;
    // Las que Dijkstra no cierra están tan lejos como la llegada: empatan con ella.
    const deMas = estrella.cerradas.filter((una) => !dijkstra.cerradas.includes(una));
    for (const una of deMas) expect(estrella.lleva[una]).toBe(tiempo);
  });

  propiedad.prop([CORTADAS, fc.constantFrom(0, 10)])(
    'la cola sale de menor a mayor',
    (cortadas, porCalle) => {
      let busqueda: Busqueda = empezar(porCalle, cortadas);
      let antes = 0;
      for (let cierre = cerrar(busqueda); cierre !== null; cierre = cerrar(busqueda)) {
        const { sale } = cierre;
        expect(sale.lleva + sale.falta).toBeGreaterThanOrEqual(antes);
        antes = sale.lleva + sale.falta;
        ({ busqueda } = cierre);
      }
    },
  );
});

describe('lo que se dice en las respuestas', () => {
  it('con pista, casi todas las que quedan detrás de la salida se quedan en la cola', () => {
    const detras = (porCalle: number): number =>
      con(porCalle).estado.cerradas.filter((una) => filaDe(una) > filaDe(SALIDA)).length;
    expect([detras(0), detras(10)]).toEqual([COLUMNAS, 1]);
  });

  it('con 20 por calle, acercarse a la llegada nunca sube la suma', () => {
    const { cerradas, lleva } = con(20).estado;
    const sumas = cerradas.map((una) => (lleva[una] ?? NaN) + 20 * manzanas(una, LLEGADA));
    expect(sumas).toEqual(sumas.toSorted((una, otra) => otra - una));
    // Va derecho: cada esquina que cierra está una calle más cerca que la anterior.
    expect(cerradas.map((una) => manzanas(una, LLEGADA))).toEqual([7, 6, 5, 4, 3, 2, 1, 0]);
    // La primera del camino bueno se ha visto, y no se ha cerrado.
    const buena = caminoHasta(LLEGADA, con(10).estado)[1] ?? NaN;
    expect([cerradas.includes(buena), typeof lleva[buena]]).toEqual([false, 'number']);
  });
});

describe('cómo se cuenta', () => {
  it('la salida, una cualquiera y la llegada', () => {
    const { dichos } = con(10);
    expect(dichos[0]).toBe('Se cierra la salida. Da un camino mejor a 4 vecinas.');
    expect(dichos[1]).toMatch(
      /^Sale la que menos suma, \d+ que se llevan y \d+ que faltan según la pista\./u,
    );
    expect(dichos.at(-1)).toBe('Sale la llegada. Se tardan 94 segundos, y ha habido que cerrar 14 esquinas.');
    expect(con(0).dichos[1]).toMatch(/^Sale la que está más cerca, a \d+ segundos\./u);
  });

  it('si no hay manera de llegar, lo dice', () => {
    const { dichos, estado } = con(10, ENCERRADA);
    expect(dichos).toEqual([
      'Se cierra la salida. No mejora a ninguna vecina. Ya no espera ninguna, así que no hay manera de llegar.',
    ]);
    expect(tarda(estado)).toBeNull();
  });

  it('al cortar una esquina se empieza otra vez, y al volver a tocarla se abre', () => {
    const { estado } = con(10);
    const cortar: Accion = { tipo: 'cortar', esquina: 30 };
    expect(motor.describir(cortar, estado)).toBe('Cortar esa esquina');
    const cortada = motor.reducir(estado, cortar);
    expect(cortada.estado).toMatchObject({ cerradas: [], cortadas: [30], porCalle: 10 });
    expect(cortada.sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      'Por esa esquina ya no se pasa. Se empieza otra vez.',
    ]);
    expect(motor.describir(cortar, cortada.estado)).toBe('Abrir esa esquina');
    const abierta = motor.reducir(cortada.estado, cortar);
    expect(abierta.estado.cortadas).toEqual([]);
    expect(abierta.sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      'Por esa esquina se vuelve a pasar. Se empieza otra vez.',
    ]);
  });

  it('ni la salida ni la llegada se cortan, ni lo que no existe', () => {
    const inicio = motor.iniciar({ porCalle: 0, cortadas: [] });
    for (const esquina of [SALIDA, LLEGADA, -1, ESQUINAS, 1.5]) {
      const { estado, sucesos } = motor.reducir(inicio, { tipo: 'cortar', esquina });
      expect(estado).toBe(inicio);
      expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
        'Esa no se puede cortar. La salida y la llegada tienen que estar abiertas.',
      ]);
    }
  });

  it('antes de cada paso, qué esquina toca', () => {
    const inicio = motor.iniciar({ porCalle: 0, cortadas: [] });
    expect(motor.describir(CERRAR, inicio)).toBe('Cerrar la salida');
    expect(motor.describir(CERRAR, motor.reducir(inicio, CERRAR).estado)).toBe(
      'Cerrar la que está más cerca de la salida',
    );
    const conPista = motor.reducir(motor.iniciar({ porCalle: 10, cortadas: [] }), CERRAR).estado;
    expect(motor.describir(CERRAR, conPista)).toBe('Cerrar la que menos suma');
    const { estado } = con(0);
    const { sucesos } = motor.reducir(estado, CERRAR);
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual(['La búsqueda ya ha acabado.']);
  });
});

describe('las piezas', () => {
  const inicio = motor.iniciar({ porCalle: 10, cortadas: [0] });
  const tras1 = motor.reducir(inicio, CERRAR).estado;
  const valor = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;

  it('cada esquina dice cómo está', () => {
    expect(valor(inicio, 'esquina-0')).toBe('cortada');
    expect(valor(inicio, `esquina-${SALIDA}`)).toBe('en la cola, con 70');
    expect(valor(tras1, `esquina-${SALIDA}`)).toBe('cerrada, a 0 segundos de la salida');
    expect(valor(tras1, `esquina-${LLEGADA}`)).toBe('sin ver');
    expect(motor.examinar(tras1, `esquina-${SALIDA + 1}`)).toMatchObject({
      nombre: 'La esquina de la fila 8, columna 5',
    });
    const dijkstra = motor.reducir(motor.iniciar({ porCalle: 0, cortadas: [] }), CERRAR).estado;
    expect(valor(dijkstra, `esquina-${SALIDA + 1}`)).toMatch(/^en la cola, con \d+$/u);
    expect(motor.examinar(tras1, `esquina-${SALIDA}`)?.nombre).toBe('La salida');
    expect(motor.examinar(tras1, `esquina-${LLEGADA}`)?.nombre).toBe('La llegada');
  });

  it('la cola, las cerradas y el camino', () => {
    const { estado } = con(10);
    const lasTres = (cual: Estado) => ['cola', 'cerradas', 'camino'].map((id) => valor(cual, id));
    expect(lasTres(inicio)).toEqual(['sale la de 0 + 70 = 70', '0 cerradas', 'sin encontrar']);
    expect(lasTres(tras1)).toEqual([
      expect.stringMatching(/^sale la de \d+ \+ \d+ = \d+$/u),
      ...['1 cerrada', 'sin encontrar'],
    ]);
    expect(lasTres(estado)).toEqual(['ya no hace falta', '14 cerradas', '94 segundos']);
    expect(lasTres(con(0, ENCERRADA).estado)).toEqual(['vacía', '1 cerrada', 'no lo hay']);
    // Si no hay pista, o si ya no falta nada, solo se escribe lo que se lleva.
    expect(valor(motor.iniciar({ porCalle: 0, cortadas: [] }), 'cola')).toBe('sale la de 0');
    expect(motor.examinar(inicio, 'cerradas')?.explicacion).toMatch(/^De 71 por las que se puede pasar\./u);
  });

  it('de lo que no está en el plano no dice nada', () => {
    expect(['esquina-72', 'esquina-07', 'esquina-', 'nada'].map((id) => motor.examinar(inicio, id))).toEqual([
      ...[null, null, null, null],
    ]);
  });
});

it('las escenas son tres', () => {
  expect(escenarios.map(({ id }) => id)).toEqual(['con-y-sin-pista', 'una-pista-que-se-pasa', 'libre']);
});
