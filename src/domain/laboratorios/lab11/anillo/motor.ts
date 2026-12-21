/**
 * Motor de la mesa `lab11/anillo`: servidores que entran, se retiran o se caen, y las fotos que hay que
 * mover para que cada una acabe donde le toca.
 *
 * Una mudanza se hace por partes. Con el ritmo «punto», cada paso pone un punto del servidor nuevo en el
 * círculo y se lleva las fotos de su tramo. Con el ritmo «servidor», cada paso es de un servidor: cuando
 * entra uno, el que suelta fotos; cuando falta uno, el que se queda con ellas. Con «golpe», un solo paso.
 */
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { buscarServidor, cargaDe, circuloActual, dentro, lesTocaA, trasladosPendientes } from './estado.ts';
import type {
  Cambio,
  ConfiguracionDeAnillo,
  EstadoDeAnillo,
  Huecos,
  Mudanza,
  Servidor,
  Situacion,
  Traslado,
} from './estado.ts';
import { invariantesDeAnillo } from './invariantes.ts';
import { describirAccion, narrarSuceso } from './narracion.ts';
import { examinarPieza, piezasDeAnillo } from './piezas.ts';
import { nombreDePunto, posicionDe, sucesor } from './reparto.ts';
import type { IdServidor } from './reparto.ts';

export type AccionDeAnillo =
  | Cambio
  /** El paso siguiente de la mudanza que está a medias. */
  | { readonly tipo: 'seguir' }
  /** Lo que queda de la mudanza, de una vez. */
  | { readonly tipo: 'terminar' };

/** Las copias que lleva y trae un paso, y cómo queda la cuenta de cada servidor al que le ha cambiado. */
export interface Movimiento {
  /** Si de cada foto hay una sola copia: entonces se habla de fotos y no de copias. */
  readonly unaPorFoto: boolean;
  readonly traslados: readonly Traslado[];
  readonly cargas: readonly { readonly servidor: IdServidor; readonly copias: number }[];
}

export type MotivoDeRechazo =
  | 'ya-esta-dentro'
  | 'no-esta-dentro'
  | 'es-el-ultimo'
  | 'hay-mudanza'
  | 'no-hay-mudanza'
  | 'puntos-imposibles';

export type SucesoDeAnillo =
  | {
      readonly tipo: 'entra';
      readonly servidor: IdServidor;
      readonly puntos: number | null;
      readonly total: number;
    }
  | { readonly tipo: 'se-retira'; readonly servidor: IdServidor; readonly unaPorFoto: boolean; readonly copias: number }
  | {
      readonly tipo: 'se-cae';
      readonly servidor: IdServidor;
      readonly unaPorFoto: boolean;
      readonly copias: number;
      /** Fotos que tenían ahí su última copia, por su índice. */
      readonly perdidas: readonly number[];
      readonly huecos: readonly { readonly foto: number; readonly hueco: number }[];
    }
  | ({
      readonly tipo: 'punto';
      readonly servidor: IdServidor;
      readonly numero: number;
      /** De quién era el tramo en el que ha caído; `null` si el círculo estaba vacío. */
      readonly tramoDe: IdServidor | null;
    } & Movimiento)
  | ({ readonly tipo: 'entrega'; readonly servidor: IdServidor; readonly llega: IdServidor } & Movimiento)
  | ({
      readonly tipo: 'recibe';
      readonly servidor: IdServidor;
      readonly falta: IdServidor;
      readonly caido: boolean;
    } & Movimiento)
  | ({ readonly tipo: 'de-golpe' } & Movimiento)
  | { readonly tipo: 'termina'; readonly causa: Cambio['tipo']; readonly servidor: IdServidor }
  | {
      readonly tipo: 'no-procede';
      readonly motivo: MotivoDeRechazo;
      readonly servidor: IdServidor | null;
      readonly ocupado: IdServidor | null;
    };

interface Transicion {
  readonly estado: EstadoDeAnillo;
  readonly sucesos: readonly SucesoDeAnillo[];
}

/** Más puntos por servidor no enseñan nada nuevo y harían lenta la mesa. */
export const MAXIMO_DE_PUNTOS = 200;

const esNumeroDePuntos = (puntos: number): boolean =>
  Number.isInteger(puntos) && puntos >= 1 && puntos <= MAXIMO_DE_PUNTOS;

const mismoCambio = (uno: Cambio, otro: Cambio): boolean =>
  uno.tipo === otro.tipo && uno.servidor === otro.servidor;

function motivoDeRechazo(estado: EstadoDeAnillo, cambio: Cambio): MotivoDeRechazo | null {
  const { mudanza } = estado;
  // Una máquina puede caerse mientras se reparan los destrozos de otra: así se pierden fotos.
  if (mudanza !== null && !(cambio.tipo === 'caer' && mudanza.causa === 'caer')) return 'hay-mudanza';
  const estaDentro = buscarServidor(estado, cambio.servidor)?.situacion === 'dentro';
  if (cambio.tipo === 'entrar') {
    if (estaDentro) return 'ya-esta-dentro';
    return esNumeroDePuntos(cambio.puntos) ? null : 'puntos-imposibles';
  }
  if (!estaDentro) return 'no-esta-dentro';
  return dentro(estado).length === 1 ? 'es-el-ultimo' : null;
}

/** El guion a partir de lo primero que todavía se puede hacer. Durante una mudanza no se toca. */
function guionPosible(estado: EstadoDeAnillo): readonly Cambio[] {
  if (estado.mudanza !== null) return estado.guion;
  const desde = estado.guion.findIndex((cambio) => motivoDeRechazo(estado, cambio) === null);
  return desde === -1 ? [] : estado.guion.slice(desde);
}

function conServidor(
  servidores: readonly Servidor[],
  id: IdServidor,
  cambiar: (servidor: Servidor) => Servidor,
): readonly Servidor[] {
  return servidores.map((servidor) => (servidor.id === id ? cambiar(servidor) : servidor));
}

const situar =
  (situacion: Situacion) =>
  (servidor: Servidor): Servidor => ({ ...servidor, situacion, colocados: 0 });

/** Vacía los huecos de un servidor que ya no guarda nada. */
const vaciarHuecosDe = (guarda: readonly Huecos[], id: IdServidor): readonly Huecos[] =>
  guarda.map((huecos) =>
    huecos.includes(id) ? huecos.map((quien) => (quien === id ? null : quien)) : huecos,
  );

/** De quién es el turno en el que se hace un traslado. */
function turnoDe(estado: EstadoDeAnillo, causa: Cambio['tipo'], traslado: Traslado): IdServidor {
  if (causa !== 'entrar') return traslado.a;
  if (traslado.de !== null) return traslado.de;
  // Un hueco que estrena copia: la da la primera máquina que ya la tiene.
  return estado.guarda[traslado.foto]?.find((id) => id !== null) ?? traslado.a;
}

function turnosDe(estado: EstadoDeAnillo, causa: Cambio['tipo']): readonly IdServidor[] {
  const conTurno = new Set(trasladosPendientes(estado).map((traslado) => turnoDe(estado, causa, traslado)));
  return estado.servidores.map(({ id }) => id).filter((id) => conTurno.has(id));
}

/** Si hacía falta moverla: va al que llega, la tenía el que falta o su hueco estaba vacío. */
const tieneMotivo = ({ de, a }: Traslado, { causa, servidor }: Mudanza): boolean =>
  causa === 'entrar' ? a === servidor : de === null || de === servidor;

function trasladar(
  estado: EstadoDeAnillo,
  traslados: readonly Traslado[],
  mudanza: Mudanza,
): { readonly estado: EstadoDeAnillo; readonly movimiento: Movimiento } {
  const porFoto = new Map<number, Traslado[]>();
  for (const traslado of traslados) {
    porFoto.set(traslado.foto, [...(porFoto.get(traslado.foto) ?? []), traslado]);
  }
  const guarda = estado.guarda.map((huecos, foto) => {
    const suyos = porFoto.get(foto);
    if (suyos === undefined) return huecos;
    return huecos.map((quien, hueco) => suyos.find((traslado) => traslado.hueco === hueco)?.a ?? quien);
  });
  const siguiente: EstadoDeAnillo = {
    ...estado,
    guarda,
    copiadas: estado.copiadas + traslados.length,
    copiadasSinMotivo:
      estado.copiadasSinMotivo + traslados.filter((traslado) => !tieneMotivo(traslado, mudanza)).length,
  };
  const tocados = new Set(traslados.flatMap(({ de, a }) => (de === null ? [a] : [de, a])));
  const cargas = estado.servidores
    .map(({ id }) => id)
    .filter((id) => tocados.has(id) && cargaDe(estado, id) !== cargaDe(siguiente, id))
    .map((servidor) => ({ servidor, copias: cargaDe(siguiente, servidor) }));
  return { estado: siguiente, movimiento: { unaPorFoto: estado.copias === 1, traslados, cargas } };
}

/** Cierra la mudanza: el que se retiraba sale con el disco vacío y todas las copias están en su sitio. */
function cerrar(estado: EstadoDeAnillo, { causa, servidor }: Mudanza): Transicion {
  const sinMudanza: EstadoDeAnillo = { ...estado, mudanza: null, caidasSinReparar: 0 };
  const cerrado: EstadoDeAnillo =
    causa === 'retirar'
      ? {
          ...sinMudanza,
          servidores: conServidor(estado.servidores, servidor, situar('fuera')),
          guarda: vaciarHuecosDe(estado.guarda, servidor),
        }
      : sinMudanza;
  return {
    estado: { ...cerrado, guion: guionPosible(cerrado) },
    sucesos: [{ tipo: 'termina', causa, servidor }],
  };
}

/** Si ya no queda nada que mover, la mudanza se cierra en el mismo paso. */
function cerrarSiAcaba({ estado, sucesos }: Transicion): Transicion {
  const { mudanza } = estado;
  if (mudanza === null) return { estado, sucesos };
  const servidor = buscarServidor(estado, mudanza.servidor);
  const faltanPuntos =
    mudanza.causa === 'entrar' && servidor !== undefined && servidor.colocados < servidor.puntos;
  if (mudanza.turnos.length > 0 || faltanPuntos) return { estado, sucesos };
  const cierre = cerrar(estado, mudanza);
  return { estado: cierre.estado, sucesos: [...sucesos, ...cierre.sucesos] };
}

function colocarPunto(estado: EstadoDeAnillo, mudanza: Mudanza, servidor: Servidor): Transicion {
  const circulo = circuloActual(estado);
  const posicion = posicionDe(nombreDePunto(servidor.id, servidor.colocados));
  const conPunto: EstadoDeAnillo = {
    ...estado,
    servidores: conServidor(estado.servidores, servidor.id, (uno) => ({
      ...uno,
      colocados: uno.colocados + 1,
    })),
  };
  const { estado: siguiente, movimiento } = trasladar(conPunto, trasladosPendientes(conPunto), mudanza);
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'punto',
        servidor: servidor.id,
        numero: servidor.colocados,
        tramoDe: circulo[sucesor(circulo, posicion)]?.servidor ?? null,
        ...movimiento,
      },
    ],
  };
}

function hacerTurno(estado: EstadoDeAnillo, mudanza: Mudanza, turno: IdServidor): Transicion {
  const suyos = trasladosPendientes(estado).filter(
    (traslado) => turnoDe(estado, mudanza.causa, traslado) === turno,
  );
  const { estado: siguiente, movimiento } = trasladar(estado, suyos, mudanza);
  const suceso: SucesoDeAnillo =
    mudanza.causa === 'entrar'
      ? { tipo: 'entrega', servidor: turno, llega: mudanza.servidor, ...movimiento }
      : {
          tipo: 'recibe',
          servidor: turno,
          falta: mudanza.servidor,
          caido: mudanza.causa === 'caer',
          ...movimiento,
        };
  return {
    estado: { ...siguiente, mudanza: { ...mudanza, turnos: mudanza.turnos.slice(1) } },
    sucesos: [suceso],
  };
}

function seguir(estado: EstadoDeAnillo): Transicion {
  const { mudanza } = estado;
  if (mudanza === null) return rechazar(estado, 'no-hay-mudanza', null);
  const [turno] = mudanza.turnos;
  if (turno !== undefined) return cerrarSiAcaba(hacerTurno(estado, mudanza, turno));
  const servidor = buscarServidor(estado, mudanza.servidor);
  return servidor === undefined
    ? cerrar(estado, mudanza)
    : cerrarSiAcaba(colocarPunto(estado, mudanza, servidor));
}

function terminar(estado: EstadoDeAnillo): Transicion {
  const { mudanza } = estado;
  if (mudanza === null) return rechazar(estado, 'no-hay-mudanza', null);
  const colocado: EstadoDeAnillo =
    mudanza.causa === 'entrar'
      ? {
          ...estado,
          servidores: conServidor(estado.servidores, mudanza.servidor, (uno) => ({
            ...uno,
            colocados: uno.puntos,
          })),
        }
      : estado;
  const { estado: siguiente, movimiento } = trasladar(colocado, trasladosPendientes(colocado), mudanza);
  const cierre = cerrar(siguiente, { ...mudanza, turnos: [] });
  return { estado: cierre.estado, sucesos: [{ tipo: 'de-golpe', ...movimiento }, ...cierre.sucesos] };
}

function rechazar(estado: EstadoDeAnillo, motivo: MotivoDeRechazo, servidor: IdServidor | null): Transicion {
  const ocupado = estado.mudanza?.servidor ?? null;
  return { estado, sucesos: [{ tipo: 'no-procede', motivo, servidor, ocupado }] };
}

function entrar(estado: EstadoDeAnillo, id: IdServidor, puntos: number): Transicion {
  const puntoAPunto = estado.reparto === 'circulo' && estado.ritmo === 'punto';
  const nuevo: Servidor = { id, puntos, colocados: puntoAPunto ? 0 : puntos, situacion: 'dentro' };
  const conNuevo: EstadoDeAnillo = {
    ...estado,
    servidores:
      buscarServidor(estado, id) === undefined
        ? [...estado.servidores, nuevo]
        : conServidor(estado.servidores, id, () => nuevo),
  };
  const turnos = puntoAPunto ? [] : turnosDe(conNuevo, 'entrar');
  return {
    estado: { ...conNuevo, mudanza: { causa: 'entrar', servidor: id, turnos } },
    sucesos: [
      {
        tipo: 'entra',
        servidor: id,
        puntos: estado.reparto === 'circulo' ? puntos : null,
        total: dentro(conNuevo).length,
      },
    ],
  };
}

function retirar(estado: EstadoDeAnillo, id: IdServidor): Transicion {
  const sinEl: EstadoDeAnillo = {
    ...estado,
    servidores: conServidor(estado.servidores, id, situar('retirandose')),
  };
  return {
    estado: { ...sinEl, mudanza: { causa: 'retirar', servidor: id, turnos: turnosDe(sinEl, 'retirar') } },
    sucesos: [{ tipo: 'se-retira', servidor: id, unaPorFoto: estado.copias === 1, copias: cargaDe(estado, id) }],
  };
}

function caer(estado: EstadoDeAnillo, id: IdServidor): Transicion {
  const caidasSinReparar = estado.caidasSinReparar + 1;
  const sinEl: EstadoDeAnillo = {
    ...estado,
    servidores: conServidor(estado.servidores, id, situar('caido')),
    guarda: vaciarHuecosDe(estado.guarda, id),
    caidasSinReparar,
    caidasALaVez: Math.max(estado.caidasALaVez, caidasSinReparar),
  };
  const recienPerdidas = sinEl.guarda.flatMap((huecos, foto) =>
    huecos.every((quien) => quien === null) && estado.guarda[foto]?.includes(id) === true ? [foto] : [],
  );
  const huecosVacios = estado.guarda.flatMap((huecos, foto) =>
    huecos.flatMap((quien, hueco) => (quien === id ? [{ foto, hueco }] : [])),
  );
  return {
    estado: { ...sinEl, mudanza: { causa: 'caer', servidor: id, turnos: turnosDe(sinEl, 'caer') } },
    sucesos: [
      {
        tipo: 'se-cae',
        servidor: id,
        unaPorFoto: estado.copias === 1,
        copias: huecosVacios.length,
        perdidas: recienPerdidas,
        huecos: huecosVacios,
      },
    ],
  };
}

function aplicarCambio(estado: EstadoDeAnillo, cambio: Cambio): Transicion {
  const motivo = motivoDeRechazo(estado, cambio);
  if (motivo !== null) return rechazar(estado, motivo, cambio.servidor);
  const [primero, ...resto] = estado.guion;
  const guion = primero !== undefined && mismoCambio(primero, cambio) ? resto : estado.guion;
  const partida: EstadoDeAnillo = { ...estado, guion };
  const empezado = (() => {
    switch (cambio.tipo) {
      case 'entrar':
        return entrar(partida, cambio.servidor, cambio.puntos);
      case 'retirar':
        return retirar(partida, cambio.servidor);
      case 'caer':
        return caer(partida, cambio.servidor);
    }
  })();
  if (estado.ritmo !== 'golpe') return cerrarSiAcaba(empezado);
  const acabado = terminar(empezado.estado);
  return { estado: acabado.estado, sucesos: [...empezado.sucesos, ...acabado.sucesos] };
}

function iniciar(configuracion: ConfiguracionDeAnillo): EstadoDeAnillo {
  const { reparto, copias, saltarRepetidos, ritmo, guion } = configuracion;
  const vacio: EstadoDeAnillo = {
    reparto,
    copias,
    saltarRepetidos,
    ritmo,
    servidores: configuracion.servidores.map(({ id, puntos }) => ({
      id,
      puntos,
      colocados: puntos,
      situacion: 'dentro',
    })),
    guarda: [],
    mudanza: null,
    guion,
    copiadas: 0,
    copiadasSinMotivo: 0,
    caidasSinReparar: 0,
    caidasALaVez: 0,
  };
  const guarda = Array.from({ length: configuracion.fotos }, (_, foto): Huecos => {
    const quienes = lesTocaA(vacio, foto);
    return Array.from({ length: copias }, (_hueco, orden) => quienes[orden] ?? null);
  });
  const estado: EstadoDeAnillo = { ...vacio, guarda };
  return { ...estado, guion: guionPosible(estado) };
}

function reducir(estado: EstadoDeAnillo, accion: AccionDeAnillo): Transicion {
  switch (accion.tipo) {
    case 'seguir':
      return seguir(estado);
    case 'terminar':
      return terminar(estado);
    case 'entrar':
    case 'retirar':
    case 'caer':
      return aplicarCambio(estado, accion);
  }
}

export const motorDeAnillo: Motor<ConfiguracionDeAnillo, EstadoDeAnillo, AccionDeAnillo, SucesoDeAnillo> = {
  id: 'lab11/anillo',
  iniciar,
  reducir,
  siguiente: (estado) => (estado.mudanza === null ? (estado.guion[0] ?? null) : { tipo: 'seguir' }),
  describir: describirAccion,
  narrar: narrarSuceso,
  piezas: piezasDeAnillo,
  examinar: examinarPieza,
  invariantes: invariantesDeAnillo,
};
