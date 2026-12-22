/**
 * Motor de la mesa `lab11/anillo`: servidores que entran, se retiran o se caen, y las fotos que hay que
 * mover para que cada una acabe donde le toca.
 *
 * Una mudanza se hace por partes. Con el ritmo «punto», cada paso pone un punto del servidor nuevo en el
 * círculo y se lleva las fotos de su tramo. Con el ritmo «servidor», cada paso es de un servidor: cuando
 * entra uno, el que suelta fotos; cuando falta uno, el que se queda con ellas. Con «golpe», un solo paso.
 */
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  buscarServidor,
  cargaDe,
  circuloActual,
  copiasDeLaQueMenosTiene,
  dentro,
  estaPerdida,
  esNumeroDePuntos,
  lesTocaA,
  trasladosPendientes,
} from './estado.ts';
import type {
  Cambio,
  ConfiguracionDeAnillo,
  EstadoDeAnillo,
  Hueco,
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
  | {
      readonly tipo: 'se-retira';
      readonly servidor: IdServidor;
      readonly unaPorFoto: boolean;
      readonly copias: number;
      /** Las que alguien puede recoger. Las demás no caben: los que quedan ya tienen una de cada foto. */
      readonly entregara: number;
    }
  | {
      readonly tipo: 'se-cae';
      readonly servidor: IdServidor;
      readonly unaPorFoto: boolean;
      readonly copias: number;
      /** Fotos que tenían ahí su última copia, por su índice. */
      readonly perdidas: readonly number[];
      readonly huecos: readonly Hueco[];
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
      /** El que se está retirando y entrega lo suyo. */
      readonly seVa: IdServidor | null;
      /** El que está entrando, si una caída le ha pillado a medias. */
      readonly llega: IdServidor | null;
    } & Movimiento)
  | ({ readonly tipo: 'de-golpe' } & Movimiento)
  | {
      readonly tipo: 'termina';
      readonly causa: Cambio['tipo'];
      readonly servidor: IdServidor;
      /** Si en este mismo paso ha cambiado de sitio alguna foto. */
      readonly moviendo: boolean;
      /** Las copias que se borran con el que se va porque no caben en ningún otro sitio. */
      readonly sinSitio: readonly Hueco[];
      /** Las copias que quedan de cada foto, las que se pedían y los servidores que hay. */
      readonly quedan: number;
      readonly pedidas: number;
      readonly total: number;
    }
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

const mismoCambio = (uno: Cambio, otro: Cambio): boolean =>
  uno.tipo === otro.tipo && uno.servidor === otro.servidor;

function motivoDeRechazo(estado: EstadoDeAnillo, cambio: Cambio): MotivoDeRechazo | null {
  const situacion = buscarServidor(estado, cambio.servidor)?.situacion;
  const estaDentro = situacion === 'dentro';
  // Una máquina se cae cuando quiere, también mientras otra entra, se retira o se repara lo que tiró otra.
  if (cambio.tipo === 'caer' && situacion === 'retirandose') return null;
  if (cambio.tipo !== 'caer' && estado.mudanza !== null) return 'hay-mudanza';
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

/** Los huecos que ocupa un servidor. */
const huecosDe = (guarda: readonly Huecos[], id: IdServidor): readonly Hueco[] =>
  guarda.flatMap((huecos, foto) => huecos.flatMap((quien, hueco) => (quien === id ? [{ foto, hueco }] : [])));

/** Si cada turno es del que suelta fotos. Con una caída de por medio, es siempre del que las recibe. */
const vaPorEntregas = ({ causa, caidas }: Mudanza): boolean => causa === 'entrar' && caidas.length === 0;

/** De quién es el turno en el que se hace un traslado. */
function turnoDe(estado: EstadoDeAnillo, mudanza: Mudanza, traslado: Traslado): IdServidor {
  if (!vaPorEntregas(mudanza)) return traslado.a;
  if (traslado.de !== null) return traslado.de;
  // Un hueco que estrena copia: la da la primera máquina que ya la tiene.
  return estado.guarda[traslado.foto]?.find((id) => id !== null) ?? traslado.a;
}

/** Empieza una mudanza, o la sigue con una caída más: calcula de nuevo a quién le toca mover algo. */
function conTurnos(estado: EstadoDeAnillo, mudanza: Mudanza): EstadoDeAnillo {
  const con: EstadoDeAnillo = { ...estado, mudanza };
  const conTurno = new Set(trasladosPendientes(con).map((traslado) => turnoDe(con, mudanza, traslado)));
  const turnos = estado.servidores.map(({ id }) => id).filter((id) => conTurno.has(id));
  return { ...estado, mudanza: { ...mudanza, turnos } };
}

/** Si hacía falta moverla: su hueco estaba vacío, va al que llega o la tenía el que se va. */
const tieneMotivo = ({ de, a }: Traslado, { causa, servidor }: Mudanza): boolean =>
  de === null || (causa === 'entrar' && a === servidor) || (causa === 'retirar' && de === servidor);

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

/** Cierra la mudanza. El que se retiraba se apaga, y con él se borra lo que no cabe en los demás. */
function cerrar(estado: EstadoDeAnillo, { causa, servidor }: Mudanza, moviendo: boolean): Transicion {
  const seVa = causa === 'retirar';
  const guarda = seVa ? vaciarHuecosDe(estado.guarda, servidor) : estado.guarda;
  const quedan = copiasDeLaQueMenosTiene(guarda);
  const cerrado: EstadoDeAnillo = {
    ...estado,
    servidores: seVa ? conServidor(estado.servidores, servidor, situar('fuera')) : estado.servidores,
    guarda,
    mudanza: null,
    caidasSinReparar: 0,
    copiasSeguras: quedan,
  };
  return {
    estado: { ...cerrado, guion: guionPosible(cerrado) },
    sucesos: [
      {
        tipo: 'termina',
        causa,
        servidor,
        moviendo,
        sinSitio: seVa ? huecosDe(estado.guarda, servidor) : [],
        quedan,
        pedidas: estado.copias,
        total: dentro(cerrado).length,
      },
    ],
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
  const moviendo = sucesos.some((suceso) => 'traslados' in suceso && suceso.traslados.length > 0);
  const cierre = cerrar(estado, mudanza, moviendo);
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
    (traslado) => turnoDe(estado, mudanza, traslado) === turno,
  );
  const { estado: siguiente, movimiento } = trasladar(estado, suyos, mudanza);
  const { causa, servidor } = mudanza;
  const suceso: SucesoDeAnillo = vaPorEntregas(mudanza)
    ? { tipo: 'entrega', servidor: turno, llega: servidor, ...movimiento }
    : {
        tipo: 'recibe',
        servidor: turno,
        seVa: causa === 'retirar' ? servidor : null,
        llega: causa === 'entrar' ? servidor : null,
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
    ? cerrar(estado, mudanza, false)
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
  const cierre = cerrar(siguiente, { ...mudanza, turnos: [] }, movimiento.traslados.length > 0);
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
  const mudanza: Mudanza = { causa: 'entrar', servidor: id, caidas: [], turnos: [] };
  return {
    estado: puntoAPunto ? { ...conNuevo, mudanza } : conTurnos(conNuevo, mudanza),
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
  const sinEl = conTurnos(
    { ...estado, servidores: conServidor(estado.servidores, id, situar('retirandose')) },
    { causa: 'retirar', servidor: id, caidas: [], turnos: [] },
  );
  return {
    estado: sinEl,
    sucesos: [
      {
        tipo: 'se-retira',
        servidor: id,
        unaPorFoto: estado.copias === 1,
        copias: cargaDe(estado, id),
        entregara: trasladosPendientes(sinEl).filter(({ de }) => de === id).length,
      },
    ],
  };
}

/**
 * Lo que tenía el que se cae se pierde, y se vuelve a mirar qué le falta a cada uno. Si otro estaba entrando
 * o retirándose, después sigue con lo suyo. Si el que se cae es ese mismo, ya no hay nada que seguir.
 */
function caer(estado: EstadoDeAnillo, id: IdServidor): Transicion {
  const huecos = huecosDe(estado.guarda, id);
  const guarda = vaciarHuecosDe(estado.guarda, id);
  const perdidas = [...new Set(huecos.map(({ foto }) => foto))].filter((foto) =>
    estaPerdida(guarda[foto] ?? []),
  );
  const caidasSinReparar = estado.caidasSinReparar + 1;
  const sinEl: EstadoDeAnillo = {
    ...estado,
    servidores: conServidor(estado.servidores, id, situar('caido')),
    guarda,
    caidasSinReparar,
    perdidasAntesDeTiempo:
      estado.perdidasAntesDeTiempo + (caidasSinReparar < estado.copiasSeguras ? perdidas.length : 0),
  };
  const { mudanza } = estado;
  const caidas = [...(mudanza?.caidas ?? []), { servidor: id, huecos }];
  const sigue: Mudanza =
    mudanza === null || mudanza.servidor === id
      ? { causa: 'caer', servidor: id, caidas, turnos: [] }
      : { ...mudanza, caidas };
  return {
    estado: conTurnos(sinEl, sigue),
    sucesos: [
      {
        tipo: 'se-cae',
        servidor: id,
        unaPorFoto: estado.copias === 1,
        copias: huecos.length,
        perdidas,
        huecos,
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
    copiasSeguras: 0,
    perdidasAntesDeTiempo: 0,
  };
  const guarda = Array.from({ length: configuracion.fotos }, (_, foto): Huecos => {
    const quienes = lesTocaA(vacio, foto);
    return Array.from({ length: copias }, (_hueco, orden) => quienes[orden] ?? null);
  });
  const estado: EstadoDeAnillo = { ...vacio, guarda, copiasSeguras: copiasDeLaQueMenosTiene(guarda) };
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
