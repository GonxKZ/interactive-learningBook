/** Un servidor que atiende de una en una, y un cliente que le pide y apunta lo que tarda. Todo en milisegundos. */

/**
 * `espera`: no pide hasta que le contestan, y cuenta desde que pide.
 * `a-su-hora`: pide cuando toca, le hayan contestado o no.
 * `corrige`: no pide hasta que le contestan, pero cuenta desde la hora que tocaba.
 */
export type Cliente = 'espera' | 'a-su-hora' | 'corrige';

export interface Configuracion {
  readonly cliente: Cliente;
  /** Cada cuánto toca pedir. */
  readonly cada: number;
  /** Lo que tarda el servidor en atender una petición. */
  readonly servicio: number;
  /** Lo que se queda parado al llegar a `PARA_EN`; con 0 no se para. */
  readonly parada: number;
  /** Lo que dura la prueba. A partir de aquí ya no toca pedir. */
  readonly dura: number;
}

export const PARA_EN = 100;
/** Lo que se para cada vez que lo manda el lector. */
export const PARADA_DEL_LECTOR = 50;

export interface Parada {
  readonly desde: number;
  readonly hasta: number;
}

export interface Peticion {
  /** Desde cuándo cuenta el cliente. */
  readonly desde: number;
  readonly sale: number;
  readonly empieza: number;
  readonly vuelve: number;
}

export interface Estado {
  readonly configuracion: Configuracion;
  /** Por orden, aunque se solapen. */
  readonly paradas: readonly Parada[];
  readonly peticiones: readonly Peticion[];
}

export type Accion = { readonly tipo: 'seguir' } | { readonly tipo: 'parar' };

export const partida = (configuracion: Configuracion): Estado => ({
  configuracion,
  paradas: configuracion.parada > 0 ? [{ desde: PARA_EN, hasta: PARA_EN + configuracion.parada }] : [],
  peticiones: [],
});

export const tarda = ({ desde, vuelve }: Peticion): number => vuelve - desde;

/** Cuándo sale la siguiente y desde cuándo se cuenta; `null` si ya no toca ninguna. */
export function siguienteSalida({
  configuracion: { cliente, cada, dura },
  peticiones,
}: Estado): Pick<Peticion, 'desde' | 'sale'> | null {
  const ultima = peticiones.at(-1);
  const toca = peticiones.length * cada;
  if (cliente === 'espera') {
    const sale = ultima === undefined ? 0 : Math.max(ultima.sale + cada, ultima.vuelve);
    return sale < dura ? { desde: sale, sale } : null;
  }
  if (toca >= dura) return null;
  const sale = cliente === 'a-su-hora' ? toca : Math.max(toca, ultima?.vuelve ?? 0);
  return { desde: toca, sale };
}

/** Cuándo puede ponerse el servidor con algo que llega en ese momento. */
export function empiezaA({ paradas, peticiones }: Estado, llega: number): number {
  const libre = Math.max(llega, peticiones.at(-1)?.vuelve ?? 0);
  return paradas.reduce(
    (cuando, { desde, hasta }) => (cuando >= desde && cuando < hasta ? hasta : cuando),
    libre,
  );
}

/** Las peticiones que tocan en toda la prueba. Cada una tiene su hueco. */
export const huecosDe = ({ dura, cada }: Configuracion): number => Math.ceil(dura / cada);

export const momento = ({ peticiones }: Estado): number => peticiones.at(-1)?.sale ?? 0;

/** Cuántas han tocado ya. Al acabar son todas, también las que el que espera ya no va a hacer. */
export function hanTocado(estado: Estado): number {
  const { configuracion, peticiones } = estado;
  const todas = huecosDe(configuracion);
  if (peticiones.length === 0) return 0;
  if (siguienteSalida(estado) === null) return todas;
  return Math.min(todas, Math.floor(momento(estado) / configuracion.cada) + 1);
}

/** Las que tocaban hasta ahora y no han salido. */
export const sinSalir = (estado: Estado): number => hanTocado(estado) - estado.peticiones.length;

/** La menor de las medidas que tiene, contándose a ella, al menos ese tanto por ciento por debajo. */
export function percentil(medidas: readonly number[], p: number): number | null {
  const ordenadas = medidas.toSorted((una, otra) => una - otra);
  return ordenadas[Math.ceil((ordenadas.length * p) / 100) - 1] ?? null;
}
