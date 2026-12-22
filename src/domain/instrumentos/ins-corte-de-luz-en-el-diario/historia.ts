/** La historia de un corte: van llegando escrituras, se va la luz y vuelve. */
import { dictaminar, encender, escriturasDe, pendientesQuePuedenLlegar, SITIOS } from './disco.ts';
import type { Configuracion, Dictamen, Disco, IdEscritura, Llegadas, Repaso, Sitio } from './disco.ts';

export type Fase =
  | { readonly tipo: 'escribiendo' }
  | { readonly tipo: 'a-oscuras' }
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
  | { readonly tipo: 'empezar'; readonly configuracion: Configuracion };

export type Suceso =
  | { readonly tipo: 'llega'; readonly escritura: IdEscritura; readonly faltan: number }
  | { readonly tipo: 'corte'; readonly llegadas: number; readonly perdidas: number }
  | {
      readonly tipo: 'repaso';
      readonly repaso: Repaso;
      /** Los bloques que tienen una copia confirmada en el diario, y se vuelven a escribir. */
      readonly copiados: readonly Sitio[];
    }
  | { readonly tipo: 'dictamen'; readonly dictamen: Dictamen }
  | { readonly tipo: 'empieza'; readonly configuracion: Configuracion }
  | { readonly tipo: 'tiene-que-esperar'; readonly escritura: IdEscritura }
  | {
      readonly tipo: 'no-procede';
      readonly motivo: 'ya-esta' | 'no-la-hay' | 'sin-luz' | 'con-luz' | 'acabado';
    };

interface Paso {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

export function iniciar(configuracion: Configuracion): Estado {
  return { configuracion, llegadas: [], fase: { tipo: 'escribiendo' } };
}

const sinCambios = (estado: Estado, suceso: Suceso): Paso => ({ estado, sucesos: [suceso] });

function recibir(estado: Estado, escritura: IdEscritura): Paso {
  if (estado.fase.tipo !== 'escribiendo') {
    const motivo = estado.fase.tipo === 'a-oscuras' ? 'sin-luz' : 'acabado';
    return sinCambios(estado, { tipo: 'no-procede', motivo });
  }
  const escrituras = escriturasDe(estado.configuracion);
  if (!escrituras.some(({ id }) => id === escritura)) {
    return sinCambios(estado, { tipo: 'no-procede', motivo: 'no-la-hay' });
  }
  if (estado.llegadas.includes(escritura)) {
    return sinCambios(estado, { tipo: 'no-procede', motivo: 'ya-esta' });
  }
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
  if (estado.fase.tipo !== 'escribiendo') {
    const motivo = estado.fase.tipo === 'a-oscuras' ? 'sin-luz' : 'acabado';
    return sinCambios(estado, { tipo: 'no-procede', motivo });
  }
  const llegadas = estado.llegadas.length;
  const perdidas = escriturasDe(estado.configuracion).length - llegadas;
  return {
    estado: { ...estado, fase: { tipo: 'a-oscuras' } },
    sucesos: [{ tipo: 'corte', llegadas, perdidas }],
  };
}

function volver(estado: Estado): Paso {
  if (estado.fase.tipo !== 'a-oscuras') {
    const motivo = estado.fase.tipo === 'escribiendo' ? 'con-luz' : 'acabado';
    return sinCambios(estado, { tipo: 'no-procede', motivo });
  }
  const { repaso, disco } = encender(estado.configuracion, estado.llegadas);
  const dictamen = dictaminar(disco);
  const conCopia = SITIOS.filter((sitio) =>
    escriturasDe(estado.configuracion).some(({ id }) => id === `copia-${sitio}`),
  );
  return {
    estado: { ...estado, fase: { tipo: 'encendido', repaso, disco, dictamen } },
    sucesos: [
      { tipo: 'repaso', repaso, copiados: repaso === 'repetido' ? conCopia : [] },
      { tipo: 'dictamen', dictamen },
    ],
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
    case 'empezar':
      return {
        estado: iniciar(accion.configuracion),
        sucesos: [{ tipo: 'empieza', configuracion: accion.configuracion }],
      };
  }
}

export function alternativas({ configuracion, llegadas, fase }: Estado): readonly Accion[] {
  if (fase.tipo === 'a-oscuras') return [{ tipo: 'encender' }];
  if (fase.tipo === 'encendido') return [];
  const posibles = pendientesQuePuedenLlegar(escriturasDe(configuracion), llegadas);
  if (posibles.length === 0) return [];
  return [...posibles.map((escritura): Accion => ({ tipo: 'llega', escritura })), { tipo: 'cortar' }];
}

export const siguiente = (estado: Estado): Accion | null => alternativas(estado)[0] ?? null;
