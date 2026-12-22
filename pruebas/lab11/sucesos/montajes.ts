/**
 * El mismo servidor con las mismas llegadas, en el laboratorio y en Linux. De cada uno interesa a quién
 * contesta y en qué orden, cuántas veces llama al sistema y cuántas se despierta un hilo.
 */
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import { ESCENAS } from '#dominio/laboratorios/lab11/sucesos/escenas.ts';
import { iniciar, reducir, siguiente } from '#dominio/laboratorios/lab11/sucesos/reducir.ts';
import type { ConfiguracionDeSucesos, Modo, Peticion } from '#dominio/laboratorios/lab11/sucesos/tipos.ts';

export interface Montaje {
  readonly nombre: string;
  readonly configuracion: ConfiguracionDeSucesos;
}

/** Los servidores que salen en las escenas, con las dos mitades de cada comparación. */
export const MONTAJES_DE_LAS_ESCENAS: readonly Montaje[] = ESCENAS.flatMap(
  ({ id, configuracion, comparar }) => [
    { nombre: id, configuracion },
    ...(comparar === undefined
      ? []
      : [{ nombre: `${id}, ${comparar.rotulos[1]}`, configuracion: comparar.configuracion }]),
  ],
);

export interface Resultado {
  /**
   * Conexiones contestadas, contando desde cero y en orden. Con un hilo por cliente van de menor a mayor:
   * quién acaba antes entre los que hablan a la vez lo decide el planificador, y cambia de una vez a otra.
   */
  readonly contesta: readonly number[];
  readonly llamadas: number;
  readonly despertares: number;
}

const ordenar = (modo: Modo, contesta: readonly number[]): readonly number[] =>
  modo === 'hilo-por-cliente' ? contesta.toSorted((una, otra) => una - otra) : contesta;

const PASOS_COMO_MUCHO = 5000;

export function enElLaboratorio({ configuracion }: Montaje): Resultado {
  let estado = iniciar(configuracion);
  const contesta: number[] = [];
  for (let paso = 0; paso < PASOS_COMO_MUCHO; paso += 1) {
    const accion = siguiente(estado);
    if (accion === null) {
      const { llamadas, despertares } = estado;
      return { contesta: ordenar(configuracion.modo, contesta), llamadas, despertares };
    }
    const transicion = reducir(estado, accion);
    estado = transicion.estado;
    for (const suceso of transicion.sucesos) if (suceso.tipo === 'contesta') contesta.push(suceso.conexion);
  }
  throw new Error('El servidor del laboratorio no termina.');
}

const MODOS: Readonly<Record<Modo, string>> = {
  'hilo-por-cliente': 'hilos',
  reactor: 'epoll',
  proactor: 'anillo',
};

/** Los argumentos y la entrada con que se le pide lo mismo a `programas/servidor.c`. */
export function paraElPrograma(
  { configuracion }: Montaje,
  escala: number,
): {
  readonly argumentos: readonly string[];
  readonly entrada: string;
} {
  const { modo, conexiones, hilos, grupo, aviso, apurar, avisosPorVez, bufer, peticiones } = configuracion;
  const numeros = [apurar ? 1 : 0, avisosPorVez, bufer, escala].map(String);
  const piden = peticiones.map(({ conexion, trozos, disco, calculo }) => {
    const bytes = trozos.reduce((suma, trozo) => suma + trozo.bytes, 0);
    return ['T', conexion, bytes, disco, calculo].join(' ');
  });
  const llegan = peticiones
    .flatMap(({ conexion, trozos }) => trozos.map(({ en, bytes }) => ({ en, conexion, bytes })))
    .toSorted((una, otra) => una.en - otra.en)
    .map(({ en, conexion, bytes }) => ['L', en, conexion, bytes].join(' '));
  return {
    argumentos: [MODOS[modo], String(conexiones), String(hilos), String(grupo), aviso, ...numeros],
    entrada: `${[...piden, ...llegan].join('\n')}\n`,
  };
}

/** Entiende la línea que escribe el programa. */
export function leerResultado(linea: string, modo: Modo): Resultado {
  const partes =
    /^contesta (?<quienes>[\d,]*) llamadas (?<llamadas>\d+) despertares (?<despertares>\d+)/u.exec(
      linea,
    )?.groups;
  if (partes === undefined) throw new Error(`El servidor ha contestado otra cosa: ${linea}`);
  const { quienes = '', llamadas, despertares } = partes;
  return {
    contesta: ordenar(modo, quienes === '' ? [] : quienes.split(',').map(Number)),
    llamadas: Number(llamadas),
    despertares: Number(despertares),
  };
}

const ENTRE_TANDAS = 100;
/** Lo que tarda en el disco una petición: acaba siempre a medio camino entre dos tandas. */
const DISCOS = [250, 450] as const;
const CALCULO = 5000;

/**
 * Un servidor al azar, siempre el mismo para la misma semilla. Los clientes hablan por tandas, y algunos
 * mandan su petición en dos partes. Lo que cae en el mismo instante llega en cualquier orden, también la
 * segunda parte de uno detrás de la primera de otro. Solo se evita lo que ni el propio Linux haría dos veces igual: que dos
 * cosas largas terminen a la vez.
 */
export function inventarMontaje(semilla: number): Montaje {
  let azar = crearAzar(semilla);
  const tirar = (minimo: number, maximo: number): number => {
    const tirada = tirarEntero(azar, minimo, maximo);
    azar = tirada.azar;
    return tirada.valor;
  };
  // Como mucho hablan veinte clientes: cinco tandas de cuatro.
  const conexiones = tirar(20, 40);
  const tandas = tirar(2, 5);
  const largas: number[] = [...DISCOS];
  const callados = Array.from({ length: conexiones }, (_, conexion) => conexion);
  const peticiones: Peticion[] = [];
  const modo = (['hilo-por-cliente', 'reactor', 'proactor'] as const)[semilla % 3] ?? 'reactor';
  let calculos = tirar(0, 3) === 0 ? 1 : 0;
  for (let tanda = 1; tanda <= tandas; tanda += 1) {
    for (let cuantos = tirar(1, 4); cuantos > 0; cuantos -= 1) {
      const conexion = callados.splice(tirar(0, callados.length - 1), 1)[0] ?? 0;
      const en = tanda * ENTRE_TANDAS;
      const bytes = tirar(1, 900);
      const enDos = tirar(1, 4) === 1;
      const disco = tirar(1, 6) === 1 ? (largas.shift() ?? 0) : 0;
      const calculo = disco === 0 && calculos > 0 && tirar(1, 3) === 1 ? CALCULO : 0;
      if (calculo > 0) calculos -= 1;
      peticiones.push({
        conexion,
        trozos: enDos
          ? [
              { en, bytes },
              { en: en + ENTRE_TANDAS * tirar(1, 2), bytes: tirar(1, 900) },
            ]
          : [{ en, bytes }],
        disco,
        calculo,
      });
    }
  }
  for (let i = peticiones.length - 1; i > 0; i -= 1) {
    const [una] = peticiones.splice(tirar(0, i), 1);
    if (una !== undefined) peticiones.push(una);
  }
  return {
    nombre: `al azar, semilla ${String(semilla)}`,
    configuracion: {
      modo,
      conexiones,
      hilos: modo === 'hilo-por-cliente' ? (tirar(0, 1) === 0 ? conexiones : tirar(1, 4)) : 1,
      grupo: modo === 'hilo-por-cliente' ? 0 : tirar(0, 2),
      nucleos: 4,
      aviso: tirar(0, 1) === 0 ? 'nivel' : 'flanco',
      apurar: tirar(0, 1) === 0,
      avisosPorVez: tirar(0, 2) === 0 ? 2 : 64,
      bufer: 512,
      peticiones,
    },
  };
}
