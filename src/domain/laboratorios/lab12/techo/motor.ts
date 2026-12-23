/**
 * El motor de la mesa `techo`. Un programa se pone a correr y se ve hasta dónde llega: es un punto medido, y
 * encima tiene un techo por cada parte de la GPU que usa. Después se cambia algo del programa y se repite.
 */
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { examinar, raices } from './piezas.ts';
import { CUENTAS, NOMBRES, TESELAS, claveDe, gastoDe } from './programa.ts';
import type { Programa } from './programa.ts';
import { hastaDonde, usoDe } from './punto.ts';
import type { Maquina, Punto } from './punto.ts';
import { RECURSOS, techoDe } from './tejados.ts';
import { anunciar, contado, narrar } from './textos.ts';
import type { SucesoDeTecho, TechoContado } from './textos.ts';

/** Un mando del programa y el valor al que se mueve. */
export type Cambio = {
  [Mando in keyof Programa]: { readonly mando: Mando; readonly a: Programa[Mando] };
}[keyof Programa];

export type AccionDeTecho =
  /** Ejecuta el programa y pone su punto. */
  { readonly tipo: 'correr' } | { readonly tipo: 'cambiar'; readonly cambio: Cambio };

export interface ConfiguracionDeTecho {
  readonly programa: Programa;
  /** Los cambios que se harán solos, por orden, si el lector no toca nada. */
  readonly guion: readonly Cambio[];
}

export interface EstadoDeTecho {
  readonly programa: Programa;
  readonly guion: readonly Cambio[];
  /** Los programas que ya han corrido, cada uno una vez y el último al final. */
  readonly rastro: readonly Punto[];
  /** Si el último punto es el del programa que hay puesto. */
  readonly corrido: boolean;
}

export type MotorDeTecho = Motor<ConfiguracionDeTecho, EstadoDeTecho, AccionDeTecho, SucesoDeTecho>;

/** ¿Existe un programa así? Las cuentas y las teselas solo tienen los valores que se han medido. */
export const existe = ({ nombre, cuentas, tesela }: Programa): boolean =>
  NOMBRES.includes(nombre) && CUENTAS.some((una) => una === cuentas) && TESELAS.some((una) => una === tesela);

const techoContado = (programa: Programa, { tejados, momento }: Maquina): TechoContado =>
  contado(techoDe(programa, tejados, momento), gastoDe(programa).flop);

const conElCambio = (programa: Programa, { mando, a }: Cambio): Programa => ({ ...programa, [mando]: a });

function cambiar(
  estado: EstadoDeTecho,
  cambio: Cambio,
  maquina: Maquina,
): Transicion<EstadoDeTecho, SucesoDeTecho> {
  const antes = estado.programa;
  const programa = conElCambio(antes, cambio);
  const no = (porque: 'no-existe' | 'ya-esta' | 'no-lo-usa') => ({
    estado,
    sucesos: [{ tipo: 'no-procede' as const, porque, programa: antes }],
  });
  if (!existe(programa)) return no('no-existe');
  if (antes[cambio.mando] === programa[cambio.mando]) return no('ya-esta');
  if (claveDe(antes) === claveDe(programa)) return no('no-lo-usa');
  const [previsto, ...resto] = estado.guion;
  const esElPrevisto = previsto?.mando === cambio.mando && previsto.a === cambio.a;
  return {
    estado: { ...estado, programa, corrido: false, guion: esElPrevisto ? resto : estado.guion },
    sucesos: [
      {
        tipo: 'cambia',
        mando: cambio.mando,
        antes,
        despues: programa,
        techoDeAntes: techoContado(antes, maquina),
        techoDeDespues: techoContado(programa, maquina),
      },
    ],
  };
}

export function motorDeTecho(maquina: Maquina): MotorDeTecho {
  /** El primer cambio del guion que todavía cambia algo. */
  const pendiente = ({ programa, guion }: EstadoDeTecho): Cambio | undefined =>
    guion.find((cambio) => claveDe(conElCambio(programa, cambio)) !== claveDe(programa));
  return {
    id: 'lab12/techo',
    iniciar: ({ programa, guion }) => ({ programa, guion, rastro: [], corrido: false }),
    reducir: (estado, accion) => {
      if (accion.tipo === 'cambiar') return cambiar(estado, accion.cambio, maquina);
      if (estado.corrido) {
        return {
          estado,
          sucesos: [{ tipo: 'no-procede', porque: 'ya-ha-corrido', programa: estado.programa }],
        };
      }
      const punto = hastaDonde(estado.programa, maquina);
      const losDemas = estado.rastro.filter((uno) => claveDe(uno.programa) !== claveDe(punto.programa));
      return {
        estado: {
          ...estado,
          corrido: true,
          rastro: [...losDemas, punto],
        },
        sucesos: [
          {
            tipo: 'corre',
            punto,
            antes: estado.rastro.at(-1) ?? null,
            nuevo: losDemas.length === estado.rastro.length,
          },
        ],
      };
    },
    siguiente: (estado) => {
      if (!estado.corrido) return { tipo: 'correr' };
      const cambio = pendiente(estado);
      return cambio === undefined ? null : { tipo: 'cambiar', cambio };
    },
    describir: anunciar,
    narrar,
    piezas: raices,
    examinar: (estado, id) => examinar(estado, id, maquina),
    invariantes: [
      {
        nombre: 'ningún programa pasa de su techo más bajo',
        // El techo es lo más que se ha visto dar a cada parte. Se deja una milésima, que es lo que se redondea.
        seCumple: ({ rastro }) =>
          rastro.every(({ ritmo, techos }) => techos.every((uno) => ritmo <= uno.ritmo * 1.001)),
      },
      {
        nombre: 'ninguna parte de la GPU trabaja más del tiempo que hay',
        seCumple: ({ rastro }) =>
          rastro.every((punto) => RECURSOS.every((recurso) => usoDe(punto, recurso) <= 1.001)),
      },
      {
        nombre: 'el último punto es el del programa que está puesto',
        seCumple: ({ corrido, rastro, programa }) => {
          const ultimo = rastro.at(-1);
          return !corrido || (ultimo !== undefined && claveDe(ultimo.programa) === claveDe(programa));
        },
      },
    ],
  };
}
