/** La historia de un corte: van llegando escrituras, se va la luz, vuelve y se repasa el diario bloque a bloque. */
import {
  dictaminar,
  encender,
  escriturasDe,
  loQueHay,
  pendientesQuePuedenLlegar,
  porCopiar,
} from './disco.ts';
import type {
  Configuracion,
  Contenido,
  Dictamen,
  Disco,
  IdEscritura,
  Llegadas,
  Repaso,
  Sitio,
} from './disco.ts';

export type Fase =
  | { readonly tipo: 'escribiendo' }
  /** `disco` es lo que hay en su sitio. Si el corte pilla a medias un repaso, algún bloque viene ya del diario. */
  | { readonly tipo: 'a-oscuras'; readonly disco: Disco }
  | {
      readonly tipo: 'repasando';
      readonly repaso: Repaso;
      readonly disco: Disco;
      /** Los bloques que quedan por copiar del diario, en el orden en que se copian. */
      readonly faltan: readonly Sitio[];
    }
  | {
      readonly tipo: 'encendido';
      readonly repaso: Repaso;
      readonly disco: Disco;
      readonly dictamen: Dictamen;
    };

export interface Estado {
  readonly configuracion: Configuracion;
  /** Las que ya están en el disco, en el orden en que el sistema las mandó. */
  readonly llegadas: Llegadas;
  readonly fase: Fase;
}

export type Accion =
  | { readonly tipo: 'llega'; readonly escritura: IdEscritura }
  | { readonly tipo: 'cortar' }
  | { readonly tipo: 'encender' }
  /** Copia a su sitio el siguiente bloque del diario. */
  | { readonly tipo: 'copiar' }
  | { readonly tipo: 'mirar' }
  | { readonly tipo: 'empezar'; readonly configuracion: Configuracion };

export type Suceso =
  | { readonly tipo: 'llega'; readonly escritura: IdEscritura; readonly faltan: number }
  | { readonly tipo: 'corte'; readonly llegadas: number; readonly perdidas: number }
  /** La luz se va otra vez, con el repaso a medias. */
  | { readonly tipo: 'corte-en-el-repaso'; readonly copiados: number; readonly faltan: number }
  | { readonly tipo: 'repaso'; readonly repaso: Repaso; readonly porCopiar: number }
  | {
      readonly tipo: 'copia';
      readonly sitio: Sitio;
      readonly antes: Contenido;
      readonly despues: Contenido;
    }
  | { readonly tipo: 'dictamen'; readonly dictamen: Dictamen }
  | { readonly tipo: 'empieza'; readonly configuracion: Configuracion }
  | { readonly tipo: 'tiene-que-esperar'; readonly escritura: IdEscritura }
  | {
      readonly tipo: 'no-procede';
      readonly motivo:
        | 'ya-esta'
        | 'no-la-hay'
        | 'sin-luz'
        | 'con-luz'
        | 'repasando'
        | 'nada-que-copiar'
        | 'queda-por-copiar'
        | 'acabado';
    };

type Motivo = Extract<Suceso, { readonly tipo: 'no-procede' }>['motivo'];

interface Paso {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

export function iniciar(configuracion: Configuracion): Estado {
  return { configuracion, llegadas: [], fase: { tipo: 'escribiendo' } };
}

/** Lo que hay en su sitio ahora mismo. */
export const discoDe = ({ llegadas, fase }: Estado): Disco =>
  fase.tipo === 'escribiendo' ? loQueHay(llegadas) : fase.disco;

const sinCambios = (estado: Estado, suceso: Suceso): Paso => ({ estado, sucesos: [suceso] });
const noProcede = (estado: Estado, motivo: Motivo): Paso =>
  sinCambios(estado, { tipo: 'no-procede', motivo });

function recibir(estado: Estado, escritura: IdEscritura): Paso {
  switch (estado.fase.tipo) {
    case 'a-oscuras':
      return noProcede(estado, 'sin-luz');
    case 'repasando':
      return noProcede(estado, 'repasando');
    case 'encendido':
      return noProcede(estado, 'acabado');
    case 'escribiendo':
      break;
  }
  const escrituras = escriturasDe(estado.configuracion);
  if (!escrituras.some(({ id }) => id === escritura)) return noProcede(estado, 'no-la-hay');
  if (estado.llegadas.includes(escritura)) return noProcede(estado, 'ya-esta');
  if (!pendientesQuePuedenLlegar(escrituras, estado.llegadas).includes(escritura)) {
    return sinCambios(estado, { tipo: 'tiene-que-esperar', escritura });
  }
  const llegadas = escrituras
    .map(({ id }) => id)
    .filter((id) => id === escritura || estado.llegadas.includes(id));
  return {
    estado: { ...estado, llegadas },
    sucesos: [{ tipo: 'llega', escritura, faltan: escrituras.length - llegadas.length }],
  };
}

function cortar(estado: Estado): Paso {
  const { configuracion, llegadas, fase } = estado;
  const apagado: Estado = { ...estado, fase: { tipo: 'a-oscuras', disco: discoDe(estado) } };
  switch (fase.tipo) {
    case 'a-oscuras':
      return noProcede(estado, 'sin-luz');
    case 'encendido':
      return noProcede(estado, 'acabado');
    case 'repasando': {
      const faltan = fase.faltan.length;
      const copiados = porCopiar(configuracion, fase.repaso).length - faltan;
      return { estado: apagado, sucesos: [{ tipo: 'corte-en-el-repaso', copiados, faltan }] };
    }
    case 'escribiendo': {
      const perdidas = escriturasDe(configuracion).length - llegadas.length;
      return { estado: apagado, sucesos: [{ tipo: 'corte', llegadas: llegadas.length, perdidas }] };
    }
  }
}

/** Por qué no vale una acción del repaso cuando no se está repasando nada. */
const fueraDelRepaso = ({ fase }: Estado): Motivo =>
  fase.tipo === 'a-oscuras' ? 'sin-luz' : fase.tipo === 'escribiendo' ? 'con-luz' : 'acabado';

function volver(estado: Estado): Paso {
  const { configuracion, llegadas, fase } = estado;
  if (fase.tipo === 'repasando') return noProcede(estado, 'repasando');
  if (fase.tipo !== 'a-oscuras') return noProcede(estado, fueraDelRepaso(estado));
  const { repaso } = encender(configuracion, llegadas);
  const faltan = porCopiar(configuracion, repaso);
  return {
    estado: { ...estado, fase: { tipo: 'repasando', repaso, disco: fase.disco, faltan } },
    sucesos: [{ tipo: 'repaso', repaso, porCopiar: faltan.length }],
  };
}

function copiar(estado: Estado): Paso {
  const { llegadas, fase } = estado;
  if (fase.tipo !== 'repasando') return noProcede(estado, fueraDelRepaso(estado));
  const [sitio, ...faltan] = fase.faltan;
  if (sitio === undefined) return noProcede(estado, 'nada-que-copiar');
  const despues: Contenido = llegadas.includes(`copia-${sitio}`) ? 'nuevo' : 'ceros';
  return {
    estado: { ...estado, fase: { ...fase, disco: { ...fase.disco, [sitio]: despues }, faltan } },
    sucesos: [{ tipo: 'copia', sitio, antes: fase.disco[sitio], despues }],
  };
}

function mirar(estado: Estado): Paso {
  const { fase } = estado;
  if (fase.tipo !== 'repasando') return noProcede(estado, fueraDelRepaso(estado));
  if (fase.faltan.length > 0) return noProcede(estado, 'queda-por-copiar');
  const { repaso, disco } = fase;
  const dictamen = dictaminar(disco);
  return {
    estado: { ...estado, fase: { tipo: 'encendido', repaso, disco, dictamen } },
    sucesos: [{ tipo: 'dictamen', dictamen }],
  };
}

export function reducir(estado: Estado, accion: Accion): Paso {
  switch (accion.tipo) {
    case 'llega':
      return recibir(estado, accion.escritura);
    case 'cortar':
      return cortar(estado);
    case 'encender':
      return volver(estado);
    case 'copiar':
      return copiar(estado);
    case 'mirar':
      return mirar(estado);
    case 'empezar':
      return {
        estado: iniciar(accion.configuracion),
        sucesos: [{ tipo: 'empieza', configuracion: accion.configuracion }],
      };
  }
}

/**
 * Lo que puede ocurrir ahora. Otro corte a mitad del repaso también se puede hacer, y no está aquí: se podría
 * repetir sin fin, y acabe cuando acabe deja lo mismo.
 */
export function alternativas({ configuracion, llegadas, fase }: Estado): readonly Accion[] {
  switch (fase.tipo) {
    case 'a-oscuras':
      return [{ tipo: 'encender' }];
    case 'repasando':
      return [{ tipo: fase.faltan.length > 0 ? 'copiar' : 'mirar' }];
    case 'encendido':
      return [];
    case 'escribiendo': {
      const posibles = pendientesQuePuedenLlegar(escriturasDe(configuracion), llegadas);
      if (posibles.length === 0) return [];
      return [...posibles.map((escritura): Accion => ({ tipo: 'llega', escritura })), { tipo: 'cortar' }];
    }
  }
}

export const siguiente = (estado: Estado): Accion | null => alternativas(estado)[0] ?? null;
