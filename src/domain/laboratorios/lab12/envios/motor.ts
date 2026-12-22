/** El motor de la mesa `envios`: la simulación de `simulacion.ts` con el contrato de los laboratorios. */
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { tiempo } from '../comun/cifras.ts';
import { carrilMasOcupado, trabajoDe } from './cuentas.ts';
import type { MedidasDeEnvios } from './maquina.ts';
import { examinar, raices } from './piezas.ts';
import { FASES, MAXIMO, ajustar } from './programa.ts';
import type { Plan } from './programa.ts';
import { acabo, anteriorDe, avanzar, empezar, empezo, proximo } from './simulacion.ts';
import type { EstadoDeEnvios, SucesoDeEnvios } from './simulacion.ts';
import { loProximo, narrar } from './textos.ts';
import type { SucesoDelLector } from './textos.ts';

export type AccionDeEnvios =
  /** Deja pasar el tiempo hasta lo próximo que ocurra. */
  | { readonly tipo: 'avanzar' }
  /** Deja pasar todo el tiempo que falta. */
  | { readonly tipo: 'terminar' }
  /** Manda a otro stream un trozo que el programa no ha encolado todavía. */
  | { readonly tipo: 'mover'; readonly trozo: number; readonly stream: number }
  /** Mete en el programa una espera a toda la GPU, justo detrás de la orden que está ejecutando. */
  | { readonly tipo: 'esperar' };

export type SucesoDeLaMesa = SucesoDeEnvios | SucesoDelLector;
export type MotorDeEnvios = Motor<Plan, EstadoDeEnvios, AccionDeEnvios, SucesoDeLaMesa>;

type Cambio = Transicion<EstadoDeEnvios, SucesoDeLaMesa>;

const igual = (
  estado: EstadoDeEnvios,
  porque: Extract<SucesoDelLector, { tipo: 'no-procede' }>['porque'],
  trozo = 0,
  stream = 0,
): Cambio => ({ estado, sucesos: [{ tipo: 'no-procede', porque, trozo, stream }] });

function mover(estado: EstadoDeEnvios, trozo: number, stream: number): Cambio {
  const suyas = estado.operaciones.filter((una) => una.trozo === trozo);
  const [primera] = suyas;
  if (primera === undefined) return igual(estado, 'no-hay-trozo', trozo, stream);
  if (!Number.isInteger(stream) || stream < 1 || stream > MAXIMO.streams) {
    return igual(estado, 'no-hay-stream', trozo, stream);
  }
  const instruccion = estado.programa[estado.turno];
  const encolando = instruccion?.tipo === 'encolar' && instruccion.trozo === trozo;
  if (encolando || primera.encolada !== null) return igual(estado, 'ya-encolado', trozo, stream);
  if (primera.stream === stream) return igual(estado, 'mismo-stream', trozo, stream);
  return {
    estado: {
      ...estado,
      plan: {
        ...estado.plan,
        streams: estado.plan.streams.map((uno, i) => (i === trozo - 1 ? stream : uno)),
      },
      programa: estado.programa.map((una) =>
        una.tipo === 'esperar-stream' && una.trozo === trozo ? { ...una, stream } : una,
      ),
      operaciones: estado.operaciones.map((una) => (una.trozo === trozo ? { ...una, stream } : una)),
    },
    sucesos: [{ tipo: 'mueve', trozo, desde: primera.stream, stream }],
  };
}

function mandarEsperar(estado: EstadoDeEnvios): Cambio {
  if (estado.procesador.tipo === 'termina') return igual(estado, 'ha-terminado');
  const numeros = estado.programa.map((una) => (una.tipo === 'esperar-todo' ? una.numero : 0));
  const espera = { tipo: 'esperar-todo', numero: Math.max(...numeros) + 1 } as const;
  return {
    estado: { ...estado, programa: estado.programa.toSpliced(estado.turno + 1, 0, espera) },
    sucesos: [{ tipo: 'manda-esperar', orden: espera }],
  };
}

/** Los ratos de un motor no se pisan: cada uno empieza cuando el anterior ya ha acabado. */
const deUnaEnUna = (estado: EstadoDeEnvios): boolean =>
  FASES.every((fase) =>
    trabajoDe(estado, fase).every(({ desde }, i, todos) => {
      const anterior = todos[i - 1];
      return anterior === undefined || (anterior.hasta !== null && anterior.hasta <= desde);
    }),
  );

const enOrden = (estado: EstadoDeEnvios): boolean =>
  estado.operaciones.every((una, i) => {
    const desde = empezo(una);
    const previa = anteriorDe(estado, i);
    if (desde === null || previa === null) return true;
    const fin = acabo(previa);
    return fin !== null && fin <= desde;
  });

export function motorDeEnvios(medidas: MedidasDeEnvios): MotorDeEnvios {
  return {
    id: 'lab12/envios',
    iniciar: (plan) => empezar(ajustar(plan), medidas),
    reducir: (estado, accion) => {
      switch (accion.tipo) {
        case 'avanzar': {
          const cual = proximo(estado, medidas);
          return cual === null ? igual(estado, 'ha-terminado') : avanzar(estado, cual, medidas);
        }
        case 'terminar': {
          let actual = estado;
          let pasos = 0;
          for (let cual = proximo(actual, medidas); cual !== null; cual = proximo(actual, medidas)) {
            actual = avanzar(actual, cual, medidas).estado;
            pasos += 1;
          }
          return pasos === 0
            ? igual(estado, 'ha-terminado')
            : { estado: actual, sucesos: [{ tipo: 'de-golpe', pasos, ns: actual.ahora }] };
        }
        case 'mover':
          return mover(estado, accion.trozo, accion.stream);
        case 'esperar':
          return mandarEsperar(estado);
      }
    },
    siguiente: (estado) => (proximo(estado, medidas) === null ? null : { tipo: 'avanzar' }),
    describir: (accion, estado) => {
      switch (accion.tipo) {
        case 'avanzar':
          return loProximo(estado, medidas);
        case 'terminar':
          return 'Deja correr el programa hasta el final';
        case 'mover':
          return `Manda el trozo ${String(accion.trozo)} al stream ${String(accion.stream)}`;
        case 'esperar':
          return 'Mete una espera a toda la GPU en el programa';
      }
    },
    reloj: { momento: ({ ahora }) => ahora, describir: tiempo },
    narrar,
    piezas: raices,
    examinar: (estado, id) => examinar(estado, id, medidas),
    invariantes: [
      { nombre: 'cada motor hace una sola cosa a la vez', seCumple: deUnaEnUna },
      {
        nombre: 'dentro de un stream, cada orden empieza cuando ha acabado la anterior',
        seCumple: enOrden,
      },
      {
        nombre: 'ningún resultado se usa antes de llegar',
        seCumple: ({ usos }) => usos.every(({ aTiempo }) => aTiempo),
        exigible: ({ plan }) => plan.espera !== 'ninguna',
      },
      {
        nombre: 'el tiempo total nunca baja de lo que ha trabajado el motor más ocupado',
        // El margen es el del redondeo al sumar nanosegundos con decimales.
        seCumple: (estado) => carrilMasOcupado(estado) <= estado.ahora + 1e-3,
      },
    ],
  };
}
