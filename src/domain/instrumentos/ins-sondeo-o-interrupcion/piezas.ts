/** Lo que se puede señalar en el dibujo y cómo está cada cosa en un instante. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { CAPACIDAD, avisa, haTerminado } from './maquina.ts';
import type { Estado, Tarea } from './maquina.ts';
import { NOMBRES, contarPaquetes, describirPaso, enMicrosegundos, enPorcentaje } from './textos.ts';

export const PRIMER_NIVEL = ['aparato', 'procesador', 'nucleo', 'programas'] as const;
const EN_EL_APARATO = ['aparato/cola', 'aparato/avisos'] as const;
const EN_EL_NUCLEO = ['nucleo/cola', 'nucleo/estrategia'] as const;

const rato = (nombre: string, cuartos: number): Cifra => ({
  nombre,
  valor: enMicrosegundos(cuartos),
  categoria: 'ilustracion',
});
const paquetes = (nombre: string, cuantos: number): Cifra => ({
  nombre,
  valor: String(cuantos),
  categoria: 'ilustracion',
});

const QUE_CUESTA: Readonly<Record<Exclude<Tarea, 'calcular'>, string>> = {
  entrar: 'en entrar y salir',
  preguntar: 'en preguntar',
  tratar: 'en tratar paquetes',
};

function decirAvisos(estado: Estado): string {
  if (estado.configuracion.estrategia === 'sondeo') return 'apagados siempre';
  if (estado.preguntando) return 'apagados mientras el núcleo pregunte';
  return avisa(estado) ? 'está avisando' : 'encendidos';
}

function examinarAparato(estado: Estado, id: string): PiezaViva | null {
  const { enElAparato, llegados, perdidos, ahora, configuracion } = estado;
  const comun = { id, partes: [], relaciones: [] };
  switch (id) {
    case 'aparato':
      return {
        ...comun,
        padre: null,
        nombre: 'Tarjeta de red',
        valor: `llega un paquete cada ${enMicrosegundos(configuracion.cada)}`,
        explicacion: 'Recibe paquetes por su cuenta, sin mirar si el procesador está libre.',
        cifras: [paquetes('paquetes que han llegado', llegados), paquetes('perdidos', perdidos)],
        partes: [...EN_EL_APARATO],
      };
    case 'aparato/cola': {
      const [primero] = enElAparato;
      return {
        ...comun,
        padre: 'aparato',
        nombre: 'Memoria de la tarjeta',
        valor: `${enElAparato.length} de ${CAPACIDAD}`,
        explicacion:
          'Los paquetes esperan aquí a que el núcleo los recoja. Los que llegan con ella llena se pierden.',
        ...(primero === undefined ? {} : { cifras: [rato('lleva esperando el primero', ahora - primero)] }),
        relaciones: [
          { tipo: 'espera', hacia: 'nucleo', explicacion: 'Solo la vacía el núcleo, cuando se entera.' },
        ],
      };
    }
    case 'aparato/avisos':
      return {
        ...comun,
        padre: 'aparato',
        nombre: 'Avisos',
        valor: decirAvisos(estado),
        explicacion: 'La señal con la que la tarjeta interrumpe al procesador.',
        relaciones: avisa(estado)
          ? [
              {
                tipo: 'controla',
                hacia: 'procesador',
                explicacion: 'En cuanto acabe lo que tiene entre manos, el procesador entrará en el núcleo.',
              },
            ]
          : [],
      };
    default:
      return null;
  }
}

function examinarNucleo(estado: Estado, id: string): PiezaViva | null {
  const { enElNucleo, tratados, mayorEspera, tiempo, configuracion } = estado;
  const comun = { id, partes: [], relaciones: [] };
  switch (id) {
    case 'nucleo':
      return {
        ...comun,
        padre: null,
        nombre: 'Núcleo',
        valor: `ha tratado ${contarPaquetes(tratados)}`,
        explicacion: 'Recoge los paquetes y los trata. Mientras lo hace no corre ningún programa.',
        cifras: [
          rato(QUE_CUESTA.entrar, tiempo.entrar),
          rato(QUE_CUESTA.preguntar, tiempo.preguntar),
          rato(QUE_CUESTA.tratar, tiempo.tratar),
          rato('lo que más ha esperado un paquete', mayorEspera),
        ],
        partes: [...EN_EL_NUCLEO],
      };
    case 'nucleo/cola':
      return {
        ...comun,
        padre: 'nucleo',
        nombre: 'Paquetes recogidos',
        valor: `${enElNucleo.length} de ${CAPACIDAD}`,
        explicacion: 'Ya no están en la tarjeta y todavía no los ha mirado nadie.',
      };
    case 'nucleo/estrategia':
      return {
        ...comun,
        padre: 'nucleo',
        nombre: 'Estrategia',
        valor: NOMBRES[configuracion.estrategia],
        explicacion: 'Cómo se entera el núcleo de que han llegado paquetes.',
        relaciones: [
          { tipo: 'controla', hacia: 'aparato/avisos', explicacion: 'Decide cuándo puede interrumpir.' },
        ],
      };
    default:
      return null;
  }
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const { ahora, ayuno, configuracion, tiempo } = estado;
  if (id === 'procesador') {
    return {
      id,
      padre: null,
      nombre: 'Procesador',
      valor: haTerminado(estado) ? 'fin de la partida' : describirPaso(estado).toLowerCase(),
      explicacion:
        'Solo hay uno, y hace una cosa detrás de otra. Un aviso no corta lo que está haciendo, pero pasa por delante de todo lo que queda.',
      cifras: [rato('tiempo que ha pasado', ahora)],
      partes: [],
      relaciones: [],
    };
  }
  if (id === 'programas') {
    return {
      id,
      padre: null,
      nombre: 'Programas',
      valor: `han corrido el ${enPorcentaje(tiempo.calcular, ahora)} del tiempo`,
      explicacion: 'El trabajo por el que se compró la máquina. Le toca lo que sobra.',
      cifras: [rato('han corrido', tiempo.calcular), rato('llevan sin correr', ayuno)],
      partes: [],
      relaciones: [
        {
          tipo: 'espera',
          hacia: 'nucleo',
          explicacion:
            configuracion.estrategia === 'mezcla'
              ? 'Corren cuando no queda nada pendiente y también cuando el núcleo gasta su cupo.'
              : 'No corren hasta que el núcleo no tiene nada pendiente.',
        },
      ],
    };
  }
  return examinarAparato(estado, id) ?? examinarNucleo(estado, id);
}

/** Todas las piezas que puede haber. */
export const TODAS: readonly string[] = [...PRIMER_NIVEL, ...EN_EL_APARATO, ...EN_EL_NUCLEO];
