/**
 * El motor de la mesa `teselas`. Las matrices están en el estante y se trabaja en una mesa donde caben unos cuantos
 * números. Se cuentan los viajes entre los dos sitios. Después se cambia algo del programa y se empieza otra vez.
 */
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { examinar, raices } from './piezas.ts';
import { claveDe, conElCambio, vale } from './montaje.ts';
import type { AccionDeTeselas, Acabado, Cambio, Montaje, Tarjeta } from './montaje.ts';
import { buclesDe, vueltasDe, vueltasPorUna } from './programa.ts';
import { anunciar, narrar } from './textos.ts';
import type { SucesoDeTeselas } from './textos.ts';
import { minimoDeDevueltos, minimoDeTraidos } from './cota.ts';
import { cuantos, empezar, seguir } from './viajes.ts';
import type { Trabajo } from './viajes.ts';

export interface ConfiguracionDeTeselas extends Montaje {
  /** Lo que se hará solo, por orden, si el lector no toca nada. */
  readonly guion: readonly AccionDeTeselas[];
}

export interface EstadoDeTeselas extends ConfiguracionDeTeselas {
  readonly trabajo: Trabajo;
  /** Los programas que ya se han acabado, cada uno una vez y el último al final. */
  readonly rastro: readonly Acabado[];
}

export type MotorDeTeselas = Motor<ConfiguracionDeTeselas, EstadoDeTeselas, AccionDeTeselas, SucesoDeTeselas>;

const AVANZAR_DEL_TODO: AccionDeTeselas = { tipo: 'avanzar', bucle: -1 };

export const estaAcabado = ({ programa, trabajo }: Pick<EstadoDeTeselas, 'programa' | 'trabajo'>): boolean =>
  trabajo.hechas === vueltasDe(programa);

function cambiar(estado: EstadoDeTeselas, cambio: Cambio): Transicion<EstadoDeTeselas, SucesoDeTeselas> {
  const no = (porque: 'no-lo-usa' | 'no-vale' | 'no-hay-ese' | 'ya-esta') => ({
    estado,
    sucesos: [{ tipo: 'no-procede' as const, porque, cambio }],
  });
  const nuevo = conElCambio(estado, cambio);
  if (nuevo === null) return no('no-lo-usa');
  if (!vale(nuevo)) {
    return no(['sitio', 'sitio-grande', 'posiciones'].includes(cambio.mando) ? 'no-hay-ese' : 'no-vale');
  }
  if (claveDe(nuevo) === claveDe(estado)) return no('ya-esta');
  // Si es lo que venía en el guion, se tacha con todo lo que hubiera delante.
  const previsto = estado.guion.findIndex(
    (accion) => accion.tipo === 'cambiar' && JSON.stringify(accion.cambio) === JSON.stringify(cambio),
  );
  return {
    estado: {
      ...estado,
      ...nuevo,
      trabajo: empezar(nuevo.sitios),
      guion: estado.guion.slice(previsto + 1),
    },
    sucesos: [{ tipo: 'cambia', cambio, antes: estado, despues: nuevo }],
  };
}

const sinAvances = (guion: EstadoDeTeselas['guion']): EstadoDeTeselas['guion'] => {
  const primero = guion.findIndex(({ tipo }) => tipo === 'cambiar');
  return primero < 0 ? [] : guion.slice(primero);
};

function avanzar(estado: EstadoDeTeselas, bucle: number): Transicion<EstadoDeTeselas, SucesoDeTeselas> {
  const { programa, sitios, trabajo, rastro } = estado;
  if (estaAcabado(estado))
    return { estado, sucesos: [{ tipo: 'no-procede', porque: 'acabado', cambio: null }] };
  const bucles = buclesDe(programa);
  const total = vueltasDe(programa);
  const cada = bucle < 0 || bucle >= bucles.length ? total : vueltasPorUna(bucles, bucle);
  const hasta = Math.min(total, (Math.floor(trabajo.hechas / cada) + 1) * cada);
  const despues = seguir(programa, sitios, trabajo, hasta);
  const acabado: Acabado = {
    programa,
    sitios,
    traidos: despues.mesas.map(({ viajes }) => cuantos(viajes.traidos)),
    devueltos: despues.mesas.map(({ viajes }) => cuantos(viajes.devueltos)),
  };
  const [siguiente, ...resto] = estado.guion;
  const guion = siguiente?.tipo === 'avanzar' && siguiente.bucle === bucle ? resto : estado.guion;
  const suceso = { tipo: 'avanza' as const, programa, sitios, antes: trabajo, despues };
  if (hasta < total) return { estado: { ...estado, trabajo: despues, guion }, sucesos: [suceso] };
  const losDemas = rastro.filter((uno) => claveDe(uno) !== claveDe(estado));
  return {
    estado: { ...estado, trabajo: despues, guion: sinAvances(guion), rastro: [...losDemas, acabado] },
    sucesos: [
      suceso,
      {
        tipo: 'acaba',
        acabado,
        anterior: rastro.at(-1) ?? null,
        nuevo: losDemas.length === rastro.length,
      },
    ],
  };
}

/** El primer cambio del guion que todavía cambia algo. */
const pendiente = (estado: EstadoDeTeselas): AccionDeTeselas | null =>
  estado.guion.find((accion) => {
    if (accion.tipo === 'avanzar') return false;
    const nuevo = conElCambio(estado, accion.cambio);
    return nuevo !== null && vale(nuevo) && claveDe(nuevo) !== claveDe(estado);
  }) ?? null;

export function motorDeTeselas(tarjeta: Tarjeta): MotorDeTeselas {
  return {
    id: 'lab12/teselas',
    iniciar: ({ programa, sitios, guion }) => ({
      programa,
      sitios,
      guion,
      trabajo: empezar(sitios),
      rastro: [],
    }),
    reducir: (estado, accion) =>
      accion.tipo === 'avanzar' ? avanzar(estado, accion.bucle) : cambiar(estado, accion.cambio),
    siguiente: (estado) => {
      if (estaAcabado(estado)) return pendiente(estado);
      const [primera] = estado.guion;
      return primera?.tipo === 'avanzar' ? primera : AVANZAR_DEL_TODO;
    },
    describir: anunciar,
    narrar,
    piezas: raices,
    examinar: (estado, id) => examinar(estado, id, tarjeta),
    invariantes: [
      {
        nombre: 'en una mesa nunca hay más números de los que caben',
        seCumple: ({ trabajo, sitios }) =>
          trabajo.mesas.every(({ dentro }, n) => dentro.length <= (sitios[n] ?? 0)),
      },
      {
        nombre: 'ningún producto baja del mínimo de viajes',
        seCumple: ({ rastro }) =>
          rastro.every(({ programa, sitios, traidos, devueltos }) => {
            if (programa.que === 'atencion') return true;
            let caben = 0;
            return sitios.every((sitio, n) => {
              caben += sitio;
              return (
                (traidos[n] ?? 0) >= minimoDeTraidos(programa.lado, caben) &&
                (devueltos[n] ?? 0) >= minimoDeDevueltos(programa.lado)
              );
            });
          }),
      },
      {
        nombre: 'lo que falta en la mesa pequeña se trae de la grande o de fuera, y nunca al revés',
        seCumple: ({ trabajo: { mesas } }) =>
          mesas.every(({ viajes }, n) => {
            const debajo = mesas[n + 1];
            return debajo === undefined || cuantos(debajo.viajes.traidos) <= cuantos(viajes.traidos);
          }),
      },
    ],
  };
}
