/** Programas pequeños al azar, siempre los mismos para la misma semilla. */
import { crearAzar, elegir, tirarEntero, type Azar } from '#dominio/azar/azar.ts';
import {
  ordenesAdmitidas,
  registrosDe,
  type Instruccion,
  type Orden,
  type Programa,
} from '#dominio/laboratorios/lab09/intercalar/programa.ts';

type Tirar = (minimo: number, maximo: number) => number;

export interface Formato {
  /** Accesos y vallas de todo el programa, como mucho. */
  readonly lineas: number;
  readonly hilos: number;
  /** Con una variable normal, para que haya carreras. */
  readonly conDatos: boolean;
}

/** Formas muy distintas: pocos hilos largos, muchos cortos, con datos normales y sin ellos. */
export const FORMATOS: readonly Formato[] = [
  { hilos: 2, lineas: 6, conDatos: false },
  { hilos: 2, lineas: 6, conDatos: true },
  { hilos: 3, lineas: 6, conDatos: false },
  { hilos: 3, lineas: 6, conDatos: true },
  { hilos: 4, lineas: 6, conDatos: false },
];

function inventar(tirar: Tirar, { lineas, hilos, conDatos }: Formato): Programa {
  const variables = [
    { nombre: 'x', atomica: true },
    conDatos ? { nombre: 'd', atomica: false } : { nombre: 'y', atomica: true },
  ];
  let registro = 0;
  const orden = (base: Programa, instruccion: Instruccion): Instruccion => {
    const admitidas = ordenesAdmitidas(base, instruccion);
    const elegida: Orden | undefined = admitidas[tirar(0, Math.max(0, admitidas.length - 1))];
    return elegida === undefined || !('variable' in instruccion || instruccion.tipo === 'valla')
      ? instruccion
      : { ...instruccion, orden: elegida };
  };
  const base: Programa = { variables, hilos: [] };
  const linea = (suyos: readonly string[]): Instruccion => {
    const variable = variables[tirar(0, 1)] ?? { nombre: 'x', atomica: true };
    const clase = tirar(0, 9);
    const previo = suyos.at(-1);
    const si =
      previo !== undefined && tirar(0, 3) === 0 ? { si: { registro: previo, igual: tirar(0, 1) } } : {};
    const nuevo = (): string => {
      registro += 1;
      return `r${registro}`;
    };
    if (clase <= 3) {
      const valor = previo !== undefined && tirar(0, 2) === 0 ? { registro: previo, mas: 1 } : tirar(1, 2);
      return orden(base, { tipo: 'guardar', variable: variable.nombre, valor, ...si });
    }
    if (clase <= 7)
      return orden(base, { tipo: 'cargar', variable: variable.nombre, registro: nuevo(), ...si });
    if (clase === 8) {
      const comun = { variable: 'x', registro: nuevo(), orden: 'relaxed', ...si } as const;
      return tirar(0, 1) === 0
        ? orden(base, { tipo: 'sumar', operando: 1, ...comun })
        : orden(base, { tipo: 'intercambiar', valor: 3, ...comun });
    }
    return orden(base, { tipo: 'valla', orden: 'seq_cst', ...si });
  };
  const cuerpos = Array.from({ length: hilos }, (): Instruccion[] => []);
  for (let i = 0; i < lineas; i += 1) {
    const cuerpo = cuerpos[i < hilos ? i : tirar(0, hilos - 1)] ?? [];
    cuerpo.push(linea(registrosDe(cuerpo)));
  }
  return { variables, hilos: cuerpos, observar: [...registrosDe(cuerpos.flat()), 'x'] };
}

/** `cuantos` programas con esa semilla, repartidos entre los formatos. */
export function* programasAlAzar(semilla: number, cuantos: number): Generator<Programa> {
  let azar: Azar = crearAzar(semilla);
  const tirar: Tirar = (minimo, maximo) => {
    const tirada = tirarEntero(azar, minimo, maximo);
    azar = tirada.azar;
    return tirada.valor;
  };
  for (let i = 0; i < cuantos; i += 1) {
    const [primero, ...resto] = FORMATOS;
    if (primero === undefined) return;
    const formato = elegir(azar, [primero, ...resto]);
    azar = formato.azar;
    yield inventar(tirar, formato.valor);
  }
}
