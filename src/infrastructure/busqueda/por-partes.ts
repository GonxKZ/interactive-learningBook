/**
 * El buscador de nombres con las partes del índice que hayan llegado.
 *
 * Al acercarse el lector se piden las dos primeras: se busca en cuanto está una, y la otra se suma detrás.
 * La tercera, que son las obras de la biblioteca, solo se pide cuando alguien busca en ella.
 *
 * Sumar una parte ocupa al que busca unas décimas de segundo, así que la segunda espera a que el lector deje
 * de teclear.
 */
import type { Avance, Consulta, Hallazgo } from '#aplicacion/busqueda/buscador.ts';
import { leerIndice, parteDe } from '#aplicacion/busqueda/formato.ts';
import { crearMotor } from '#aplicacion/busqueda/motor.ts';
import type { Motor } from '#aplicacion/busqueda/motor.ts';
import { abrirArchivo } from './archivo.ts';
import type { ArchivoAbierto } from './archivo.ts';

/** Trae una parte, ya sin comprimir. `deNuevo` no se fía de la copia que guarda el navegador. */
export type PedirParte = (parte: number, deNuevo: boolean) => Promise<Uint8Array>;

export interface OpcionesPorPartes {
  readonly pedir: PedirParte;
  /** Se llama cada vez que cambia con qué se busca. */
  readonly avisar: (avance: Avance) => void;
  readonly ahora: () => number;
  readonly esperar: (milisegundos: number) => Promise<void>;
}

export interface BuscadorPorPartes {
  /** Se cumple cuando se puede buscar. Si faltan partes por un fallo, vuelve a pedirlas. */
  readonly preparar: () => Promise<void>;
  /** Si la consulta nombra una clase que no se ha pedido, la pide y la espera. */
  readonly buscar: (consulta: Consulta) => Promise<readonly Hallazgo[]>;
}

/** Las partes que se piden sin que nadie busque nada. */
const DE_ENTRADA = 2;
/** Milisegundos sin teclear a partir de los que se supone que el lector ha parado. */
const PAUSA = 150;

export const motivoDe = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** Cuántas partes hacen falta para buscar en estas clases. Sin clases, las de entrada. */
const partesPara = ({ clases }: Consulta): number =>
  Math.max(DE_ENTRADA, ...clases.map((clase) => parteDe(clase) + 1));

export function crearBuscadorPorPartes(opciones: OpcionesPorPartes): BuscadorPorPartes {
  const { pedir, avisar, ahora, esperar } = opciones;
  const pedidas = new Map<number, Promise<ArchivoAbierto>>();
  let motor: Motor | null = null;
  let cuantas = 0;
  let ultimaConsulta = -Infinity;
  let enMarcha: Promise<void> | null = null;

  function traer(parte: number, deNuevo: boolean): Promise<ArchivoAbierto> {
    const conocida = deNuevo ? undefined : pedidas.get(parte);
    if (conocida !== undefined) return conocida;
    const pedida = pedir(parte, deNuevo).then(abrirArchivo);
    pedidas.set(parte, pedida);
    // Lo que falla se olvida, para poder pedirlo otra vez. Quien lo espera se entera por su cuenta.
    pedida.catch(() => {
      if (pedidas.get(parte) === pedida) pedidas.delete(parte);
    });
    return pedida;
  }

  function usar(abiertas: readonly ArchivoAbierto[]): void {
    motor = crearMotor(leerIndice(abiertas.map(({ parte }) => parte)));
    cuantas = abiertas.length;
    avisar({ partes: cuantas, falta: null });
  }

  /** Trae las primeras partes. Todas tienen que ser del mismo índice. */
  async function reunir(hasta: number): Promise<readonly ArchivoAbierto[]> {
    const lasPrimeras = (deNuevo: boolean) =>
      Promise.all(Array.from({ length: hasta }, (_, parte) => traer(parte, deNuevo)));
    const casan = (abiertas: readonly ArchivoAbierto[]): boolean =>
      new Set(abiertas.map(({ huella }) => huella)).size === 1;
    const abiertas = await lasPrimeras(false);
    if (casan(abiertas)) return abiertas;
    const otraVez = await lasPrimeras(true);
    if (casan(otraVez)) return otraVez;
    pedidas.clear();
    throw new Error('Las partes del índice son de publicaciones distintas del sitio');
  }

  const noSeHaPodido = (error: unknown): void => {
    enMarcha = null;
    avisar({ partes: cuantas, falta: motivoDe(error) });
  };

  async function sumarLaSegunda(): Promise<void> {
    const abiertas = await reunir(DE_ENTRADA);
    while (ahora() - ultimaConsulta < PAUSA) await esperar(PAUSA);
    if (cuantas < DE_ENTRADA) usar(abiertas);
  }

  async function empezar(): Promise<void> {
    const primera = traer(0, false);
    traer(1, false).catch(() => undefined);
    if (motor === null) usar([await primera]);
    if (cuantas < DE_ENTRADA) void sumarLaSegunda().catch(noSeHaPodido);
  }

  return {
    preparar: () => {
      enMarcha ??= empezar().catch((error: unknown) => {
        enMarcha = null;
        throw error;
      });
      return enMarcha;
    },
    buscar: async (consulta) => {
      const hacenFalta = partesPara(consulta);
      if (hacenFalta > DE_ENTRADA && cuantas < hacenFalta) {
        await reunir(hacenFalta).then(usar).catch(noSeHaPodido);
      }
      if (motor === null) throw new Error('Todavía no hay índice: antes de buscar hay que preparar');
      ultimaConsulta = ahora();
      return motor.buscar(consulta);
    },
  };
}
