/** Cómo se cuenta cada paso y cómo se anuncia cada acción. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { cuantos, enumerar, numero } from '../comun/texto.ts';
import { MAXIMO_DE_PUNTOS, buscarServidor, esNumeroDePuntos, trasladosPendientes } from './estado.ts';
import type { EstadoDeAnillo } from './estado.ts';
import type { AccionDeAnillo, Movimiento, SucesoDeAnillo } from './motor.ts';
import { idDeCopia, idDePunto, idDeServidor } from './piezas.ts';
import { NOMBRES, nombreDePunto } from './reparto.ts';
import type { IdServidor } from './reparto.ts';

/** Con una sola copia de cada foto se habla de fotos; con varias, de copias. */
const cosas = (cantidad: number, unaPorFoto: boolean): string =>
  cuantos(cantidad, unaPorFoto ? 'foto' : 'copia');

/** Las piezas que cambian al mover copias: las propias copias, los servidores y la cuenta de viajes. */
function piezasDe({ traslados, cargas }: Movimiento): readonly string[] {
  if (traslados.length === 0) return [];
  return [
    ...cargas.map(({ servidor }) => idDeServidor(servidor)),
    ...traslados.map(({ foto, hueco }) => idDeCopia(foto, hueco)),
    'viajes',
  ];
}

const aNombres = (ids: readonly IdServidor[]): string => enumerar([...new Set(ids)].map((id) => NOMBRES[id]));

function contarPunto(suceso: Extract<SucesoDeAnillo, { tipo: 'punto' }>): string {
  const { servidor, numero, tramoDe, traslados, unaPorFoto } = suceso;
  const nombre = NOMBRES[servidor];
  const punto = `El punto \`${nombreDePunto(servidor, numero)}\``;
  if (tramoDe === null) return `${punto} es el primero del círculo.`;
  const donde =
    tramoDe === servidor
      ? `cae en un tramo que ya era de ${nombre}`
      : `parte un tramo de ${NOMBRES[tramoDe]}`;
  if (traslados.length === 0) return `${punto} ${donde}. No se mueve ninguna foto.`;
  const antes = traslados.flatMap(({ de }) => de ?? []);
  const cuantas = cosas(traslados.length, unaPorFoto);
  if (unaPorFoto) return `${punto} ${donde}, y ${nombre} se lleva ${cuantas}.`;
  if (antes.length === 0) return `${punto} ${donde}. ${nombre} hace ${cuantas} de lo que cae ahí.`;
  return `${punto} ${donde}. ${nombre} hace ${cuantas}, y las borra quien las tenía de más: ${aNombres(antes)}.`;
}

function contarEntrega(suceso: Extract<SucesoDeAnillo, { tipo: 'entrega' }>): string {
  const { servidor, llega, traslados, cargas, unaPorFoto } = suceso;
  const nombre = NOMBRES[servidor];
  const alNuevo = traslados.filter(({ a }) => a === llega).length;
  const aViejos = traslados.length - alNuevo;
  if (aViejos === 0) return `${nombre} le pasa a ${NOMBRES[llega]} ${cosas(alNuevo, unaPorFoto)}.`;
  const quedan = cargas.find((carga) => carga.servidor === servidor)?.copias ?? 0;
  return `${nombre} rehace la división de todas sus fotos: le tocan ${alNuevo} a ${NOMBRES[llega]} y ${aViejos} a servidores que ya estaban. Aquí quedan ${quedan}.`;
}

/** «41 que tenía Soria», por cada sitio del que vienen las copias que recibe uno. */
function deDondeVienen({
  servidor,
  seVa,
  llega,
  traslados,
}: Extract<SucesoDeAnillo, { tipo: 'recibe' }>): readonly { cuantas: number; origen: string }[] {
  const entregadas = traslados.filter(({ de }) => de !== null && de === seVa).length;
  const cedidas = servidor === llega ? traslados.flatMap(({ de }) => de ?? []) : [];
  const caidos = [...new Set(traslados.flatMap(({ tenia }) => tenia ?? []))].toSorted();
  return [
    { cuantas: entregadas, origen: seVa === null ? '' : `que le entrega ${NOMBRES[seVa]}` },
    {
      cuantas: cedidas.length,
      origen: `que le ${cedidas.length === 1 ? 'pasa' : 'pasan'} ${aNombres(cedidas)}`,
    },
    ...caidos.map((quien) => ({
      cuantas: traslados.filter(({ tenia }) => tenia === quien).length,
      origen: `que tenía ${NOMBRES[quien]}`,
    })),
    {
      cuantas: traslados.filter(({ de, tenia }) => de === null && tenia === null).length,
      origen: 'que antes no cabían en ningún sitio',
    },
  ].filter(({ cuantas }) => cuantas > 0);
}

function contarRecibe(suceso: Extract<SucesoDeAnillo, { tipo: 'recibe' }>): string {
  const { servidor, traslados, unaPorFoto } = suceso;
  const origenes = deDondeVienen(suceso);
  const [primero, ...otros] = origenes;
  const total = `${NOMBRES[servidor]} se queda con ${cosas(traslados.length, unaPorFoto)}`;
  const conocidas = origenes.reduce((suma, { cuantas }) => suma + cuantas, 0);
  // Solo con el resto: la división cambia para todos, también para quien no tenía nada que ver.
  const cruzadas = traslados.length - conocidas;
  if (cruzadas > 0) {
    return `${total}. ${cruzadas === 1 ? 'Una estaba' : `${cruzadas} estaban`} en un servidor que sigue en pie, pero la división ha cambiado.`;
  }
  const detalle =
    primero === undefined || otros.length > 0
      ? `: ${enumerar(origenes.map(({ cuantas, origen }) => `${cuantas} ${origen}`))}`
      : ` ${primero.origen}`;
  const deLasOtras = traslados.every(({ tenia }) => tenia !== null);
  return `${total}${detalle}${deLasOtras ? ', sacadas de las máquinas que siguen en pie' : ''}.`;
}

function contarCaida(suceso: Extract<SucesoDeAnillo, { tipo: 'se-cae' }>): string {
  const { servidor, copias: cuantas, perdidas, unaPorFoto } = suceso;
  if (cuantas === 0) return `${NOMBRES[servidor]} se cae con el disco vacío.`;
  const caida = `${NOMBRES[servidor]} se cae con ${cosas(cuantas, unaPorFoto)} dentro.`;
  if (perdidas.length === 0) return `${caida} De cada una hay otra en una máquina que sigue en pie.`;
  if (perdidas.length === cuantas) return `${caida} No había copia en ningún otro sitio: se han perdido.`;
  return `${caida} ${cuantos(perdidas.length, 'foto')} no ${perdidas.length === 1 ? 'tenía' : 'tenían'} copia en ninguna otra máquina y se ${perdidas.length === 1 ? 'ha' : 'han'} perdido.`;
}

function contarRechazo(suceso: Extract<SucesoDeAnillo, { tipo: 'no-procede' }>): string {
  const nombre = suceso.servidor === null ? 'Ese servidor' : NOMBRES[suceso.servidor];
  switch (suceso.motivo) {
    case 'ya-esta-dentro':
      return `${nombre} ya está en el grupo.`;
    case 'no-esta-dentro':
      return `${nombre} no está en el grupo, así que no puede irse ni caerse.`;
    case 'es-el-ultimo':
      return `${nombre} es el único servidor que queda. Mete otro antes de quitarlo.`;
    case 'hay-mudanza':
      return `Antes hay que acabar la mudanza de ${suceso.ocupado === null ? 'otro servidor' : NOMBRES[suceso.ocupado]}. Mientras dura nadie puede entrar ni retirarse, aunque sí caerse.`;
    case 'no-hay-mudanza':
      return 'No hay ninguna mudanza a medias. Mete, retira o apaga un servidor para empezar una.';
    case 'puntos-imposibles':
      return `${nombre} necesita entre 1 y ${MAXIMO_DE_PUNTOS} puntos en el círculo.`;
  }
}

function contarRetirada(suceso: Extract<SucesoDeAnillo, { tipo: 'se-retira' }>): string {
  const { servidor, copias, entregara, unaPorFoto } = suceso;
  const avisa = `${NOMBRES[servidor]} avisa de que se va.`;
  if (copias === 0) return `${avisa} No guarda nada, así que no tiene nada que entregar.`;
  const suyas =
    copias === 1 ? `su única ${unaPorFoto ? 'foto' : 'copia'}` : `sus ${cosas(copias, unaPorFoto)}`;
  if (entregara === copias) return `${avisa} Antes de apagarse entregará ${suyas}.`;
  if (entregara === 0) {
    return `${avisa} Nadie puede recoger ${suyas}: los que quedan ya tienen una de cada foto.`;
  }
  return `${avisa} Antes de apagarse entregará ${numero(entregara)} de ${suyas}. Las demás no caben en ningún otro sitio.`;
}

function contarFinal({
  causa,
  servidor,
  moviendo,
  sinSitio,
  quedan,
  pedidas,
  total,
}: Extract<SucesoDeAnillo, { tipo: 'termina' }>): string {
  const nombre = NOMBRES[servidor];
  const final = {
    entrar: `${nombre} ya tiene lo suyo y la mudanza ha terminado.`,
    retirar:
      sinSitio.length === 0
        ? `${nombre} se apaga con el disco vacío.`
        : `${nombre} se apaga, y con él ${sinSitio.length === 1 ? 'se borra una copia que no cabe' : `se borran ${cuantos(sinSitio.length, 'copia')} que no caben`} en ningún otro sitio.`,
    caer:
      pedidas > 1
        ? 'Ya están rehechas todas las copias que se podían rehacer.'
        : moviendo
          ? 'Las fotos que quedaban ya están donde les toca ahora.'
          : 'No hay nada que rehacer, porque de cada foto solo había una copia.',
  }[causa];
  if (quedan === 0 || quedan === pedidas) return final;
  const caben = quedan === 1 ? 'solo cabe una copia' : `solo caben ${quedan} copias`;
  return `${final} Con ${cuantos(total, 'servidor', 'servidores')} ${caben} de cada foto, y se piden ${pedidas}.`;
}

export function narrarSuceso(suceso: SucesoDeAnillo): Narracion {
  switch (suceso.tipo) {
    case 'entra': {
      const { servidor, puntos, total } = suceso;
      const llega = `${NOMBRES[servidor]} se enciende con el disco vacío.`;
      const reparto =
        puntos === null
          ? `Ahora son ${total} servidores, y la posición de cada foto se divide entre ${total}.`
          : `Su nombre le da ${cuantos(puntos, 'punto')} del círculo.`;
      return { texto: `${llega} ${reparto}`, piezas: [idDeServidor(servidor)] };
    }
    case 'se-retira':
      return { texto: contarRetirada(suceso), piezas: [idDeServidor(suceso.servidor)] };
    case 'se-cae':
      return {
        texto: contarCaida(suceso),
        piezas: [
          idDeServidor(suceso.servidor),
          ...suceso.huecos.map(({ foto, hueco }) => idDeCopia(foto, hueco)),
        ],
      };
    case 'punto':
      return {
        texto: contarPunto(suceso),
        piezas: [idDePunto(suceso.servidor, suceso.numero), ...piezasDe(suceso)],
      };
    case 'entrega':
      return { texto: contarEntrega(suceso), piezas: piezasDe(suceso) };
    case 'recibe':
      return { texto: contarRecibe(suceso), piezas: piezasDe(suceso) };
    case 'de-golpe':
      return {
        texto:
          suceso.traslados.length === 0
            ? 'No hay que mover nada.'
            : `Se ${suceso.traslados.length === 1 ? 'mueve' : 'mueven'} de una vez ${cosas(suceso.traslados.length, suceso.unaPorFoto)}.`,
        piezas: piezasDe(suceso),
      };
    case 'termina':
      return {
        texto: contarFinal(suceso),
        piezas: suceso.sinSitio.map(({ foto, hueco }) => idDeCopia(foto, hueco)),
      };
    case 'no-procede':
      return { texto: contarRechazo(suceso) };
  }
}

function describirSeguir(estado: EstadoDeAnillo): string {
  const { mudanza } = estado;
  if (mudanza === null) return 'Seguir, aunque no hay ninguna mudanza a medias';
  const [turno] = mudanza.turnos;
  const nombre = NOMBRES[mudanza.servidor];
  if (turno === undefined) {
    const colocados = buscarServidor(estado, mudanza.servidor)?.colocados ?? 0;
    return `Se coloca el punto \`${nombreDePunto(mudanza.servidor, colocados)}\``;
  }
  const suyos = trasladosPendientes(estado).filter(({ a }) => a === turno);
  const caidos = suyos.flatMap(({ tenia }) => tenia ?? []).toSorted();
  if (caidos.length > 0) {
    return `${NOMBRES[turno]} rehace copias que ${new Set(caidos).size === 1 ? 'tenía' : 'tenían'} ${aNombres(caidos)}`;
  }
  if (mudanza.causa === 'retirar') return `${nombre} entrega lo suyo a ${NOMBRES[turno]}`;
  return mudanza.caidas.length === 0
    ? `${NOMBRES[turno]} mueve lo que ya no le toca`
    : `${NOMBRES[turno]} recoge lo que le toca ahora`;
}

export function describirAccion(accion: AccionDeAnillo, estado: EstadoDeAnillo): string {
  switch (accion.tipo) {
    case 'entrar':
      if (!esNumeroDePuntos(accion.puntos))
        return `Entra ${NOMBRES[accion.servidor]} con un número de puntos que no vale`;
      return estado.reparto === 'circulo'
        ? `Entra ${NOMBRES[accion.servidor]} con ${cuantos(accion.puntos, 'punto')}`
        : `Entra ${NOMBRES[accion.servidor]}`;
    case 'retirar':
      return `Se retira ${NOMBRES[accion.servidor]}`;
    case 'caer':
      return `Se cae ${NOMBRES[accion.servidor]}`;
    case 'seguir':
      return describirSeguir(estado);
    case 'terminar':
      return estado.mudanza === null
        ? 'Terminar, aunque no hay ninguna mudanza a medias'
        : `Se termina de golpe la mudanza de ${NOMBRES[estado.mudanza.servidor]}`;
  }
}
