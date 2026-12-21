import { describe, expect, it } from 'vitest';
import {
  configurar,
  motorDeReemplazo,
  type AccionDeReemplazo,
  type ConfiguracionDeReemplazo,
  type EstadoDeReemplazo,
  type SucesoDeReemplazo,
} from './motor.ts';

const { iniciar, reducir, siguiente, narrar, describir } = motorDeReemplazo;

/** Sigue al piloto hasta el final y devuelve el último estado y todos los sucesos. */
function hastaElFinal(configuracion: ConfiguracionDeReemplazo): {
  readonly estado: EstadoDeReemplazo;
  readonly sucesos: readonly SucesoDeReemplazo[];
  readonly pasos: number;
} {
  let estado = iniciar(configuracion);
  const sucesos: SucesoDeReemplazo[] = [];
  let pasos = 0;
  for (let accion = siguiente(estado); accion !== null; accion = siguiente(estado)) {
    const transicion = reducir(estado, accion);
    estado = transicion.estado;
    sucesos.push(...transicion.sucesos);
    pasos += 1;
  }
  return { estado, sucesos, pasos };
}

const cadena = (texto: string) => texto.split(',').map((pagina) => ({ pagina: Number(pagina) }));

/** Aciertos y fallos en orden, como en las tablas de OSTEP: «F» es un fallo y «A» un acierto. */
const resultados = (estado: EstadoDeReemplazo): string =>
  estado.atendidas.map(({ resultado }) => (resultado === 'fallo' ? 'F' : 'A')).join('');

/** Páginas en memoria en el orden de los marcos, sin los huecos. */
const enMemoria = (estado: EstadoDeReemplazo): readonly number[] =>
  estado.marcos.flatMap((marco) => (marco === null ? [] : [marco.pagina]));

const OSTEP = '0,1,2,0,1,3,0,3,1,2,1';
const BELADY = '1,2,3,4,1,2,5,1,2,3,4,5';

describe('las trazas publicadas en OSTEP, capítulo 22', () => {
  it('la óptima: figura 22.1, cinco fallos y seis aciertos', () => {
    const { estado } = hastaElFinal(configurar({ politica: 'optima', marcos: 3, peticiones: cadena(OSTEP) }));
    expect(resultados(estado)).toBe('FFFAAFAAAFA');
    expect(estado.cuentas).toMatchObject({ fallos: 5, aciertos: 6 });
  });

  it('FIFO: figura 22.2, siete fallos y la memoria acaba con 0, 1 y 2', () => {
    const { estado } = hastaElFinal(configurar({ politica: 'fifo', marcos: 3, peticiones: cadena(OSTEP) }));
    expect(resultados(estado)).toBe('FFFAAFFAFFA');
    expect([...enMemoria(estado)].sort()).toEqual([0, 1, 2]);
  });

  it('LRU: figura 22.5, iguala a la óptima en esta cadena', () => {
    const { estado } = hastaElFinal(configurar({ politica: 'lru', marcos: 3, peticiones: cadena(OSTEP) }));
    expect(resultados(estado)).toBe('FFFAAFAAAFA');
    expect(estado.atendidas.map(({ expulsada }) => expulsada?.pagina ?? null)).toEqual([
      null,
      null,
      null,
      null,
      null,
      2,
      null,
      null,
      null,
      0,
      null,
    ]);
  });

  it('la anomalía de Belady: FIFO falla 9 veces con tres marcos y 10 con cuatro', () => {
    const tres = hastaElFinal(configurar({ politica: 'fifo', marcos: 3, peticiones: cadena(BELADY) }));
    const cuatro = hastaElFinal(configurar({ politica: 'fifo', marcos: 4, peticiones: cadena(BELADY) }));
    expect(tres.estado.cuentas.fallos).toBe(9);
    expect(cuatro.estado.cuentas.fallos).toBe(10);
  });

  it('LRU no tiene anomalía en la misma cadena: 10 fallos con tres marcos y 8 con cuatro', () => {
    const tres = hastaElFinal(configurar({ politica: 'lru', marcos: 3, peticiones: cadena(BELADY) }));
    const cuatro = hastaElFinal(configurar({ politica: 'lru', marcos: 4, peticiones: cadena(BELADY) }));
    expect(tres.estado.cuentas.fallos).toBe(10);
    expect(cuatro.estado.cuentas.fallos).toBe(8);
  });
});

describe('el reloj', () => {
  it('da una segunda oportunidad a la página con el bit de uso encendido y lo apaga', () => {
    // Tres marcos llenos con 1, 2 y 3, los tres con el bit de uso a 1. La 4 obliga a dar la vuelta
    // entera: apaga los tres bits y echa a la 1, que es la primera que vuelve a mirar.
    const configuracion = configurar({ politica: 'reloj', marcos: 3, peticiones: cadena('1,2,3,4') });
    const { estado, sucesos } = hastaElFinal(configuracion);
    const vistos = sucesos
      .filter((suceso) => suceso.tipo === 'segunda-oportunidad')
      .map(({ marco }) => marco);
    expect(vistos).toEqual([0, 1, 2]);
    expect(estado.atendidas.at(-1)?.expulsada?.pagina).toBe(1);
    expect(estado.marcos.map((marco) => marco?.uso)).toEqual([true, false, false]);
    expect(estado.manecilla).toBe(1);
  });

  it('echa sin dar la vuelta a la primera página que encuentra con el bit apagado', () => {
    const configuracion = configurar({ politica: 'reloj', marcos: 3, peticiones: cadena('1,2,3,4,2,5') });
    const { estado } = hastaElFinal(configuracion);
    // Tras echar a la 1, la manecilla queda en el marco 1 (página 2, bit apagado). Pedir la 2 lo
    // enciende, y la 5 salta la 2 y echa a la 3.
    expect(estado.atendidas.at(-1)?.expulsada?.pagina).toBe(3);
  });

  it('con el bit de escritura prefiere una página limpia aunque haya una sucia antes', () => {
    const peticiones = [{ pagina: 1, escritura: true }, { pagina: 2 }, { pagina: 3 }, { pagina: 4 }];
    const conBit = hastaElFinal(configurar({ politica: 'reloj-y-escritura', marcos: 3, peticiones }));
    const sinBit = hastaElFinal(configurar({ politica: 'reloj', marcos: 3, peticiones }));
    expect(sinBit.estado.atendidas.at(-1)?.expulsada?.pagina).toBe(1);
    expect(conBit.estado.atendidas.at(-1)?.expulsada?.pagina).toBe(2);
    expect(sinBit.estado.cuentas.escriturasEnDisco).toBe(1);
    expect(conBit.estado.cuentas.escriturasEnDisco).toBe(0);
  });
});

describe('las páginas sucias', () => {
  const peticiones = [{ pagina: 1, escritura: true }, { pagina: 2 }, { pagina: 3 }, { pagina: 1 }];

  it('se escriben en el disco antes de dejar el marco, y al volver traen lo escrito', () => {
    const { estado } = hastaElFinal(configurar({ politica: 'fifo', marcos: 2, peticiones }));
    expect(estado.cuentas.escriturasEnDisco).toBe(1);
    expect(estado.marcos.find((marco) => marco?.pagina === 1)?.version).toBe(1);
  });

  it('sin escribirlas, la página vuelve del disco sin lo que se escribió en ella', () => {
    const { estado } = hastaElFinal(
      configurar({ politica: 'fifo', marcos: 2, peticiones, escribirSucias: false }),
    );
    expect(estado.cuentas.escriturasEnDisco).toBe(0);
    expect(estado.marcos.find((marco) => marco?.pagina === 1)?.version).toBe(0);
    expect(
      motorDeReemplazo.invariantes
        .find(({ nombre }) => nombre === 'ninguna escritura se pierde')
        ?.seCumple(estado),
    ).toBe(false);
  });
});

describe('el tiempo', () => {
  it('un acierto cuesta una lectura de memoria y un fallo, además, una del disco', () => {
    const { estado } = hastaElFinal(
      configurar({ politica: 'lru', marcos: 2, peticiones: cadena('1,1,2'), nsMemoria: 100, nsDisco: 1000 }),
    );
    expect(estado.cuentas.ns).toBe(3 * 100 + 2 * 1000);
    expect(estado.cuentas.nsUtiles).toBe(300);
  });
});

describe('paso a paso', () => {
  it('un fallo con la memoria llena son tres pasos: pedir, elegir y cargar', () => {
    const configuracion = configurar({ politica: 'fifo', marcos: 1, peticiones: cadena('1,2') });
    const { pasos } = hastaElFinal(configuracion);
    expect(pasos).toBe(2 + 3);
  });

  it('de petición en petición, cada acción atiende una petición entera', () => {
    const configuracion = configurar({
      politica: 'fifo',
      marcos: 1,
      peticiones: cadena('1,2,1'),
      detalle: 'peticiones',
    });
    const { pasos, estado } = hastaElFinal(configuracion);
    expect(pasos).toBe(3);
    expect(estado.cuentas.fallos).toBe(3);
  });

  it('describe la acción antes de hacerla', () => {
    const estado = iniciar(configurar({ politica: 'fifo', marcos: 1, peticiones: cadena('7') }));
    const accion = siguiente(estado);
    expect(accion).not.toBeNull();
    if (accion !== null) expect(describir(accion, estado)).toBe('Pide la página 7');
  });

  it('narra cada suceso en una frase completa', () => {
    const { sucesos } = hastaElFinal(configurar({ politica: 'fifo', marcos: 1, peticiones: cadena('1,2') }));
    for (const suceso of sucesos) expect(narrar(suceso).texto).toMatch(/^[A-ZÁÉÍÓÚ¿].*[.]$/u);
  });
});

describe('las acciones del lector', () => {
  const base = configurar({ politica: 'lru', marcos: 2, peticiones: cadena('1,2,3') });

  it('pedir una página la atiende antes que el resto del programa', () => {
    const accion: AccionDeReemplazo = { tipo: 'pedir', proceso: 'A', pagina: 9, escritura: false };
    const { estado } = reducir(iniciar(base), accion);
    expect(estado.enCurso).toMatchObject({ fase: 'cargar', peticion: { pagina: 9 } });
  });

  it('una acción que no procede deja el estado igual y explica por qué', () => {
    const inicial = iniciar(base);
    const { estado, sucesos } = reducir(inicial, { tipo: 'suspender', proceso: 'Z' });
    expect(estado).toBe(inicial);
    expect(sucesos).toEqual([{ tipo: 'no-procede', motivo: 'no-existe-el-proceso', proceso: 'Z' }]);
  });

  it('no se puede pedir otra página mientras se atiende un fallo', () => {
    let estado = iniciar(configurar({ politica: 'fifo', marcos: 1, peticiones: cadena('1,2') }));
    // Pedir la 1, traerla y pedir la 2, que falla y espera a que se elija qué página sale.
    for (let paso = 0; paso < 3; paso += 1) {
      const accion = siguiente(estado);
      if (accion !== null) estado = reducir(estado, accion).estado;
    }
    expect(estado.enCurso).not.toBeNull();
    const { sucesos } = reducir(estado, { tipo: 'pedir', proceso: 'A', pagina: 5, escritura: true });
    expect(sucesos[0]).toMatchObject({ tipo: 'no-procede', motivo: 'hay-un-fallo-en-curso' });
  });

  it('suspender un proceso le quita el turno hasta que se reanuda', () => {
    const dos = configurar({
      politica: 'lru',
      marcos: 4,
      programas: [
        { proceso: 'A', peticiones: cadena('1,2,3') },
        { proceso: 'B', peticiones: cadena('1,2,3') },
      ],
      turno: 1,
      detalle: 'peticiones',
    });
    let { estado } = reducir(iniciar(dos), { tipo: 'suspender', proceso: 'B' });
    for (let accion = siguiente(estado); accion !== null; accion = siguiente(estado))
      estado = reducir(estado, accion).estado;
    expect(estado.atendidas.map(({ proceso }) => proceso)).toEqual(['A', 'A', 'A']);
    ({ estado } = reducir(estado, { tipo: 'reanudar', proceso: 'B' }));
    expect(siguiente(estado)).toEqual({ tipo: 'peticion-entera' });
  });
});

describe('varios procesos', () => {
  it('se turnan según el turno y comparten los marcos', () => {
    const configuracion = configurar({
      politica: 'lru',
      marcos: 4,
      programas: [
        { proceso: 'A', peticiones: cadena('1,2,1,2') },
        { proceso: 'B', peticiones: cadena('1,2,1,2') },
      ],
      turno: 2,
    });
    const { estado } = hastaElFinal(configuracion);
    expect(estado.atendidas.map(({ proceso }) => proceso).join('')).toBe('AABBAABB');
    expect(estado.cuentas.fallos).toBe(4);
  });

  it('cuando la suma de los conjuntos de trabajo no cabe, casi todo son fallos', () => {
    const bucle = cadena('1,2,3,4,1,2,3,4,1,2,3,4');
    const programas = ['A', 'B', 'C', 'D'].map((proceso) => ({ proceso, peticiones: bucle }));
    const tres = hastaElFinal(
      configurar({ politica: 'lru', marcos: 12, programas: programas.slice(0, 3), turno: 4 }),
    );
    const cuatro = hastaElFinal(configurar({ politica: 'lru', marcos: 12, programas, turno: 4 }));
    expect(tres.estado.cuentas.fallos).toBe(12);
    expect(cuatro.estado.cuentas.fallos).toBe(48);
  });
});

describe('conjunto de trabajo, demanda de ceros, azar y bordes de acciones', () => {
  it('suelta las páginas que salen de la ventana del proceso y respeta cambiar-ventana', () => {
    const conf = configurar({
      politica: 'conjunto-de-trabajo',
      marcos: 4,
      peticiones: cadena('1,2,1,2,3,4,3,4'),
      ventana: 3,
      primeraVez: 'ceros',
      detalle: 'peticiones',
    });
    const { estado, sucesos } = hastaElFinal(conf);
    expect(estado.cuentas.paginasACero).toBe(4);
    expect(estado.cuentas.lecturasDeDisco).toBe(0);
    expect(sucesos.some((s) => s.tipo === 'liberada')).toBe(true);
    expect([...enMemoria(estado)].sort((a, b) => a - b)).toEqual([3, 4]);

    const reducida = reducir(estado, { tipo: 'cambiar-ventana', ventana: 1 });
    expect(reducida.sucesos[0]).toEqual({ tipo: 'ventana', ventana: 1 });
    expect(enMemoria(reducida.estado)).toEqual([4]);
  });

  it('cubre todos los motivos de acciones que no proceden y sus narraciones', () => {
    const inicial = iniciar(
      configurar({
        politica: 'reloj-y-escritura',
        marcos: 1,
        peticiones: [{ pagina: 1, escritura: true }, { pagina: 2 }],
        ventana: 4,
      }),
    );
    const esperarNoProcede = (estado: EstadoDeReemplazo, accion: AccionDeReemplazo, motivo: string): void => {
      const res = reducir(estado, accion);
      expect(res.estado).toBe(estado);
      expect(res.sucesos[0]).toMatchObject({ tipo: 'no-procede', motivo });
      expect(narrar(res.sucesos[0] ?? { tipo: 'no-procede', motivo: 'ya-es-esa-ventana' }).texto).toMatch(
        /^[A-ZÁÉÍÓÚ].*[.]$/u,
      );
    };

    esperarNoProcede(inicial, { tipo: 'elegir' }, 'no-hay-ningun-fallo-en-curso');
    esperarNoProcede(inicial, { tipo: 'cargar' }, 'no-hay-ningun-fallo-en-curso');
    esperarNoProcede(inicial, { tipo: 'reanudar', proceso: 'A' }, 'el-proceso-no-esta-suspendido');
    esperarNoProcede(
      inicial,
      { tipo: 'pedir', proceso: 'A', pagina: -1, escritura: false },
      'pagina-fuera-de-rango',
    );
    esperarNoProcede(
      inicial,
      { tipo: 'pedir', proceso: 'A', pagina: 100, escritura: false },
      'pagina-fuera-de-rango',
    );
    esperarNoProcede(inicial, { tipo: 'cambiar-ventana', ventana: 0 }, 'ventana-fuera-de-rango');
    esperarNoProcede(inicial, { tipo: 'cambiar-ventana', ventana: 21 }, 'ventana-fuera-de-rango');
    esperarNoProcede(inicial, { tipo: 'cambiar-ventana', ventana: 4 }, 'ya-es-esa-ventana');

    const susp = reducir(inicial, { tipo: 'suspender', proceso: 'A' }).estado;
    esperarNoProcede(susp, { tipo: 'suspender', proceso: 'A' }, 'el-proceso-ya-esta-suspendido');
    esperarNoProcede(
      susp,
      { tipo: 'pedir', proceso: 'A', pagina: 1, escritura: false },
      'el-proceso-esta-suspendido',
    );
    esperarNoProcede(susp, { tipo: 'siguiente-peticion' }, 'nadie-tiene-nada-que-pedir');

    // En fase cargar: elegir no procede; cambiar-ventana y siguiente-peticion tampoco.
    const enCargar = reducir(inicial, { tipo: 'siguiente-peticion' }).estado;
    esperarNoProcede(enCargar, { tipo: 'elegir' }, 'ya-hay-marco-para-la-pagina');
    esperarNoProcede(enCargar, { tipo: 'siguiente-peticion' }, 'hay-un-fallo-en-curso');
    esperarNoProcede(enCargar, { tipo: 'cambiar-ventana', ventana: 2 }, 'hay-un-fallo-en-curso');

    // Cargar página 1 (sucia), luego pedir página 2 -> fase elegir.
    const cargada1 = reducir(enCargar, { tipo: 'cargar' }).estado;
    const enElegir = reducir(cargada1, { tipo: 'siguiente-peticion' }).estado;
    esperarNoProcede(enElegir, { tipo: 'cargar' }, 'falta-elegir-que-pagina-sale');
    // Reloj con escritura y un único marco sucio y usado: pasa de largo, apaga bit, pasa de largo, elige sucia.
    const terminado = reducir(enElegir, { tipo: 'peticion-entera' });
    expect(terminado.sucesos.some((s) => s.tipo === 'pasa-de-largo')).toBe(true);
    expect(terminado.sucesos.some((s) => s.tipo === 'segunda-oportunidad')).toBe(true);
    expect(terminado.sucesos.some((s) => s.tipo === 'victima' && s.motivo === 'sin-uso-y-sucia')).toBe(true);
    expect(terminado.estado.cuentas.escriturasEnDisco).toBe(1);
  });

  it('examinar devuelve null para piezas ausentes y datos completos para las presentes', () => {
    const estado = iniciar(configurar({ politica: 'fifo', marcos: 2, peticiones: cadena('1') }));
    expect(motorDeReemplazo.examinar(estado, 'manecilla')).toBeNull();
    expect(motorDeReemplazo.examinar(estado, 'peticion')).toBeNull();
    expect(motorDeReemplazo.examinar(estado, 'memoria/marco-5')).toBeNull();
    expect(motorDeReemplazo.examinar(estado, 'proceso-z')).toBeNull();
    expect(motorDeReemplazo.examinar(estado, 'proceso-z/conjunto-de-trabajo')).toBeNull();
    expect(motorDeReemplazo.examinar(estado, 'desconocida')).toBeNull();
    expect(motorDeReemplazo.examinar(estado, 'politica')?.valor).toBe('FIFO');
    expect(motorDeReemplazo.examinar(estado, 'memoria/marco-0')?.valor).toBe('Libre');
  });

  it('elige un marco libre si la fase elegir recibe un hueco disponible', () => {
    const base = iniciar(configurar({ politica: 'reloj', marcos: 2, peticiones: cadena('1') }));
    const conFallo: EstadoDeReemplazo = {
      ...base,
      enCurso: {
        fase: 'elegir',
        marco: null,
        peticion: { proceso: 'A', pagina: 1, escritura: false, delLector: false },
        instante: 1,
        vuelta: 1,
        examinados: 0,
        expulsada: null,
      },
    };
    const paso = reducir(conFallo, { tipo: 'elegir' });
    expect(paso.estado.enCurso).toMatchObject({ fase: 'cargar', marco: 0 });
  });

  it('cubre la política al azar con determinismo por semilla', () => {
    const conf = configurar({
      politica: 'azar',
      marcos: 2,
      peticiones: cadena('1,2,3,4,1,2,3'),
      semilla: 42,
    });
    const a = hastaElFinal(conf);
    const b = hastaElFinal(conf);
    expect(a.estado).toEqual(b.estado);
    expect(a.sucesos.some((s) => s.tipo === 'victima' && s.motivo === 'al-azar')).toBe(true);
  });

  it('las predicciones de las escenas calculan la opción correcta para cada rama', async () => {
    const { escenariosDeReemplazo } = await import('./escenarios.ts');
    const porId = (id: string) => {
      const encontrada = escenariosDeReemplazo.find((e) => e.id === id);
      const pred = encontrada?.prediccion;
      if (pred?.segun !== 'las-dos-historias') {
        throw new Error(`Falta predicción de dos historias en ${id}`);
      }
      return pred;
    };
    const base = iniciar(configurar({ politica: 'fifo', marcos: 2, peticiones: cadena('1') }));
    const conCuentas = (parcial: Partial<EstadoDeReemplazo['cuentas']>) => ({
      estado: { ...base, cuentas: { ...base.cuentas, ...parcial } },
      terminada: true,
    });

    const belady = porId('mas-sitio-y-peor');
    expect(belady.correcta([conCuentas({ fallos: 8 }), conCuentas({ fallos: 10 })])).toBe(0);
    expect(belady.correcta([conCuentas({ fallos: 10 }), conCuentas({ fallos: 9 })])).toBe(1);
    expect(belady.correcta([conCuentas({ fallos: 9 }), conCuentas({ fallos: 9 })])).toBe(2);

    const reloj = porId('el-reloj');
    expect(reloj.correcta([conCuentas({ escriturasEnDisco: 1 }), conCuentas({ escriturasEnDisco: 2 })])).toBe(
      0,
    );
    expect(reloj.correcta([conCuentas({ escriturasEnDisco: 3 }), conCuentas({ escriturasEnDisco: 1 })])).toBe(
      1,
    );
    expect(reloj.correcta([conCuentas({ escriturasEnDisco: 2 }), conCuentas({ escriturasEnDisco: 2 })])).toBe(
      2,
    );

    const optima = porId('contra-el-que-sabe-el-futuro');
    expect(optima.correcta([conCuentas({ fallos: 5 }), conCuentas({ fallos: 5 })])).toBe(0);
    expect(optima.correcta([conCuentas({ fallos: 5 }), conCuentas({ fallos: 7 })])).toBe(1);
    expect(optima.correcta([conCuentas({ fallos: 5 }), conCuentas({ fallos: 9 })])).toBe(2);

    const sucias = porId('olvidar-las-sucias');
    expect(
      sucias.correcta([conCuentas({ escriturasPerdidas: 0 }), conCuentas({ escriturasPerdidas: 0 })]),
    ).toBe(0);
    expect(
      sucias.correcta([conCuentas({ escriturasPerdidas: 1 }), conCuentas({ escriturasPerdidas: 0 })]),
    ).toBe(1);

    const ws = porId('conjunto-de-trabajo');
    expect(ws.correcta([conCuentas({ ocupacion: 20 }), conCuentas({ ocupacion: 30 })])).toBe(0);
    expect(ws.correcta([conCuentas({ ocupacion: 30 }), conCuentas({ ocupacion: 20 })])).toBe(1);
    expect(ws.correcta([conCuentas({ ocupacion: 20 }), conCuentas({ ocupacion: 20 })])).toBe(2);

    const hiper = porId('todo-el-dia-moviendo-paginas');
    expect(hiper.correcta([conCuentas({ fallos: 10 }), conCuentas({ fallos: 20 })])).toBe(0);
    expect(hiper.correcta([conCuentas({ fallos: 48 }), conCuentas({ fallos: 12 })])).toBe(1);
    expect(hiper.correcta([conCuentas({ fallos: 12 }), conCuentas({ fallos: 12 })])).toBe(2);
  });
});
