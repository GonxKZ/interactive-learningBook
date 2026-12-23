/** Se usa un objeto como si fuera del tipo de arriba, y después de cada operación se mira si sigue cumpliendo lo suyo. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { PROMESAS, TOPE, hacer, nombreDe, procede, sin } from './bolsas.ts';
import type { Candidato, IdPromesa, Objeto, Operacion, Tipo } from './bolsas.ts';

export interface Configuracion {
  /** Lo que espera quien lo usa. */
  readonly tipo: Tipo;
  /** Lo que se le da. */
  readonly candidato: Candidato;
  readonly guion: readonly Operacion[];
}

export interface Estado extends Configuracion {
  readonly objeto: Objeto;
  readonly metidos: readonly number[];
  readonly hechas: readonly { readonly operacion: Operacion; readonly da: number | null }[];
  readonly rota: IdPromesa | null;
}

export type Accion =
  | { readonly tipo: 'sigue' }
  | { readonly tipo: 'pide'; readonly operacion: Operacion }
  | { readonly tipo: 'cambia-el-tipo'; readonly esperado: Tipo }
  | { readonly tipo: 'cambia-el-candidato'; readonly candidato: Candidato };

interface ConPiezas {
  readonly piezas: readonly IdPieza[];
}

export type Suceso =
  | ({
      readonly tipo: 'hace';
      readonly operacion: Operacion;
      readonly da: number | null;
      readonly rota: string | null;
    } & ConPiezas)
  | ({ readonly tipo: 'no-procede'; readonly operacion: Operacion } & ConPiezas)
  | ({ readonly tipo: 'vuelve-a-empezar' } & ConPiezas)
  | { readonly tipo: 'ya-esta'; readonly rota: boolean };

const empezar = ({ tipo, candidato, guion }: Configuracion): Estado => ({
  tipo,
  candidato,
  guion,
  objeto: { dentro: [], tope: TOPE },
  metidos: [],
  hechas: [],
  rota: null,
});

const comoTexto = (operacion: Operacion): string =>
  operacion.tipo === 'mete' ? `\`mete(${operacion.numero})\`` : '`saca()`';

const SUELTA = { padre: null, partes: [], relaciones: [] };

const DEL_TIPO: Readonly<Record<Tipo, string>> = { bolsa: 'una bolsa', pila: 'una pila' };

function examinar(estado: Estado, id: string): PiezaViva | null {
  const { tipo, candidato, objeto, hechas, rota, guion } = estado;
  const promesas = PROMESAS[tipo];
  const promesa = promesas.find((una) => id === `promesas/${una.id}`);
  if (promesa !== undefined) {
    return {
      ...SUELTA,
      id: `promesas/${promesa.id}`,
      padre: 'promesas',
      nombre: promesa.texto,
      valor: rota === promesa.id ? 'ha dejado de cumplirse' : 'se cumple hasta ahora',
      explicacion:
        promesa.id === 'mismo-tope'
          ? 'Habla de dos momentos y no de uno. Quien compartió la bolsa contaba con que no cambiase.'
          : 'Se comprueba después de cada operación.',
    };
  }
  switch (id) {
    case 'objeto':
      return {
        ...SUELTA,
        id,
        nombre: 'Lo que se le ha dado',
        valor: `${nombreDe(candidato)}. Tiene ${objeto.dentro.length === 0 ? 'nada' : objeto.dentro.join(', ')} y caben ${objeto.tope}`,
        explicacion: `Tiene \`mete\` y \`saca\`, con los tipos que pide ${DEL_TIPO[tipo]}. Al compilador le basta con eso.`,
        relaciones: [
          {
            tipo: 'acuerda',
            hacia: 'promesas',
            explicacion: 'Es lo que tendría que cumplir para valer de verdad.',
          },
        ],
      };
    case 'promesas':
      return {
        ...SUELTA,
        id,
        nombre: `Lo que promete ${DEL_TIPO[tipo]}`,
        valor:
          rota === null ? `${promesas.length} promesas, y se cumplen todas hasta ahora` : 'una se ha roto',
        explicacion:
          'Quien escribió el programa se apoya en ellas. Que en esta historia se cumplan no demuestra que se cumplan en todas.',
        partes: promesas.map((una): IdPieza => `promesas/${una.id}`),
      };
    case 'usos':
      return {
        ...SUELTA,
        id,
        nombre: 'Lo que se le ha pedido',
        valor:
          hechas.length === 0
            ? 'nada todavía'
            : hechas
                .map(({ operacion, da }) => `${comoTexto(operacion)}${da === null ? '' : ` da ${da}`}`)
                .join(', '),
        explicacion: `Lo escribió alguien que pensaba en ${DEL_TIPO[tipo]}. ${guion.length === 0 ? 'No queda nada más que pedir.' : `Le quedan ${guion.length}.`}`,
        relaciones: [
          { tipo: 'controla', hacia: 'objeto', explicacion: 'Solo a través de sus dos operaciones.' },
        ],
      };
    default:
      return null;
  }
}

const RAICES = ['usos', 'objeto', 'promesas'] as const;

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  RAICES.flatMap((id): readonly IdPieza[] => [id, ...(examinar(ahora, id)?.partes ?? [])]).filter((id) =>
    haCambiado(examinar(antes, id), examinar(ahora, id)),
  );

function pedir(
  estado: Estado,
  operacion: Operacion,
  guion: readonly Operacion[],
): Transicion<Estado, Suceso> {
  if (estado.rota !== null) return { estado, sucesos: [{ tipo: 'ya-esta', rota: true }] };
  if (!procede(estado.objeto, operacion)) {
    const siguiente = { ...estado, guion };
    return {
      estado: siguiente,
      sucesos: [{ tipo: 'no-procede', operacion, piezas: cambiadas(estado, siguiente) }],
    };
  }
  const { objeto, da } = hacer(estado.candidato, estado.objeto, operacion);
  const momento = { operacion, antes: estado.objeto, ahora: objeto, da, metidos: estado.metidos };
  const rota = PROMESAS[estado.tipo].find((promesa) => !promesa.seCumple(momento)) ?? null;
  const siguiente: Estado = {
    ...estado,
    guion,
    objeto,
    metidos: operacion.tipo === 'mete' ? [...estado.metidos, operacion.numero] : sin(estado.metidos, da),
    hechas: [...estado.hechas, { operacion, da }],
    rota: rota?.id ?? null,
  };
  return {
    estado: siguiente,
    sucesos: [
      { tipo: 'hace', operacion, da, rota: rota?.texto ?? null, piezas: cambiadas(estado, siguiente) },
    ],
  };
}

function volverAEmpezar(estado: Estado, nueva: Partial<Configuracion>): Transicion<Estado, Suceso> {
  // El guion se repite entero: lo ya pedido y lo que faltaba.
  const guion = [...estado.hechas.map(({ operacion }) => operacion), ...estado.guion];
  const siguiente = empezar({ ...estado, guion, ...nueva });
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'vuelve-a-empezar', piezas: cambiadas(estado, siguiente) }],
  };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-sustitucion-de-liskov',
  iniciar: empezar,
  reducir: (estado, accion) => {
    switch (accion.tipo) {
      case 'sigue': {
        const [operacion, ...resto] = estado.guion;
        return operacion === undefined
          ? { estado, sucesos: [{ tipo: 'ya-esta', rota: estado.rota !== null }] }
          : pedir(estado, operacion, resto);
      }
      case 'pide':
        return pedir(estado, accion.operacion, estado.guion);
      case 'cambia-el-tipo':
        return volverAEmpezar(estado, { tipo: accion.esperado });
      case 'cambia-el-candidato':
        return volverAEmpezar(estado, { candidato: accion.candidato });
    }
  },
  siguiente: ({ rota, guion }) => (rota !== null || guion.length === 0 ? null : { tipo: 'sigue' }),
  describir: (accion, { rota, guion }) => {
    switch (accion.tipo) {
      case 'sigue': {
        const [operacion] = guion;
        if (rota !== null) return 'Ya hay una promesa rota';
        return operacion === undefined ? 'No queda nada que pedir' : `Le pide ${comoTexto(operacion)}`;
      }
      case 'pide':
        return `Le pide ${comoTexto(accion.operacion)}`;
      case 'cambia-el-tipo':
        return `Lo usa quien esperaba ${DEL_TIPO[accion.esperado]}`;
      case 'cambia-el-candidato':
        return `Se le da ${nombreDe(accion.candidato)}`;
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'hace': {
        const { operacion, da, rota, piezas } = suceso;
        const hecho = da === null ? `Se pide ${comoTexto(operacion)}.` : `${comoTexto(operacion)} da ${da}.`;
        return {
          texto: rota === null ? hecho : `${hecho} Ya no es verdad esto: «${rota}».`,
          piezas,
        };
      }
      case 'no-procede':
        return {
          texto: `Quien la usa mira antes si puede, y ahora ${suceso.operacion.tipo === 'mete' ? 'está llena' : 'está vacía'}. No pide nada.`,
          piezas: suceso.piezas,
        };
      case 'vuelve-a-empezar':
        return { texto: 'Se empieza otra vez, vacía.', piezas: suceso.piezas };
      case 'ya-esta':
        return {
          texto: suceso.rota
            ? 'Una de las promesas ya se ha roto, y no se sigue.'
            : 'No queda nada que pedir, y no se ha roto ninguna promesa.',
        };
    }
  },
  piezas: () => RAICES,
  examinar,
  invariantes: [
    {
      nombre:
        'mientras no se rompa ninguna promesa, lo que hay dentro es lo que se ha metido y no se ha sacado',
      seCumple: ({ rota, objeto, metidos }) =>
        rota !== null ||
        [...objeto.dentro].sort((a, b) => a - b).join() === [...metidos].sort((a, b) => a - b).join(),
    },
    {
      nombre: 'la promesa rota es una de las del tipo',
      seCumple: ({ rota, tipo }) => rota === null || PROMESAS[tipo].some(({ id }) => id === rota),
    },
  ],
};
