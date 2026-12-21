/** Cómo se cuenta cada paso y cómo se anuncia cada acción. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { cuantos, enumerar } from '../comun/texto.ts';
import { MAXIMO_DE_PUNTOS, buscarServidor, esNumeroDePuntos } from './estado.ts';
import type { EstadoDeAnillo, Traslado } from './estado.ts';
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

function contarRecibe(suceso: Extract<SucesoDeAnillo, { tipo: 'recibe' }>): string {
  const { servidor, falta, caido, traslados, unaPorFoto } = suceso;
  const deOtros = traslados.filter(({ de }: Traslado) => de !== null && de !== falta).length;
  const total = `${NOMBRES[servidor]} se queda con ${cosas(traslados.length, unaPorFoto)}`;
  const origen = caido
    ? `que tenía ${NOMBRES[falta]}, sacadas de las máquinas que siguen en pie`
    : `que le entrega ${NOMBRES[falta]}`;
  if (deOtros === 0) return `${total} ${origen}.`;
  return `${total}. ${deOtros === 1 ? 'Una estaba' : `${deOtros} estaban`} en un servidor que sigue en pie, pero la división ha cambiado.`;
}

function contarCaida(suceso: Extract<SucesoDeAnillo, { tipo: 'se-cae' }>): string {
  const { servidor, copias: cuantas, perdidas, unaPorFoto } = suceso;
  const caida = `${NOMBRES[servidor]} se cae con ${cosas(cuantas, unaPorFoto)} dentro.`;
  if (cuantas === 0) return caida;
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
      return `Antes hay que acabar la mudanza de ${suceso.ocupado === null ? 'otro servidor' : NOMBRES[suceso.ocupado]}: aquí los cambios van de uno en uno.`;
    case 'no-hay-mudanza':
      return 'No hay ninguna mudanza a medias. Mete, retira o apaga un servidor para empezar una.';
    case 'puntos-imposibles':
      return `${nombre} necesita entre 1 y ${MAXIMO_DE_PUNTOS} puntos en el círculo.`;
  }
}

function contarFinal(causa: AccionDeAnillo['tipo'], servidor: IdServidor): string {
  if (causa === 'entrar') return `${NOMBRES[servidor]} ya tiene lo suyo y la mudanza ha terminado.`;
  if (causa === 'retirar') return `${NOMBRES[servidor]} se apaga con el disco vacío.`;
  return 'Ya están rehechas todas las copias que se podían rehacer.';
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
      return {
        texto: `${NOMBRES[suceso.servidor]} avisa de que se va. Antes de apagarse entregará ${suceso.copias === 1 ? 'su única' : 'sus'} ${cosas(suceso.copias, suceso.unaPorFoto).replace(/^1 /u, '')}.`,
        piezas: [idDeServidor(suceso.servidor)],
      };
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
      return { texto: contarFinal(suceso.causa, suceso.servidor) };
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
  if (mudanza.causa === 'entrar') return `${NOMBRES[turno]} mueve lo que ya no le toca`;
  return mudanza.causa === 'caer'
    ? `${NOMBRES[turno]} rehace copias que tenía ${nombre}`
    : `${nombre} entrega lo suyo a ${NOMBRES[turno]}`;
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
