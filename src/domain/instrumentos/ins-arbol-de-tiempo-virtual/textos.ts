/** Lo que se lee del árbol: cada paso, antes y después de darlo. */
import { escritor, numeroEscrito } from '#dominio/texto/numeros.ts';
import { leToca, listas, PESO_DE_CERO, porOrden, puedeElegirse } from './maquina.ts';
import type { Accion, Configuracion, Eleccion, Estado, Rato, Suceso, Tarea } from './maquina.ts';

export const conUno = escritor({ maximumFractionDigits: 1 });
const conDos = escritor({ maximumFractionDigits: 2 });
const conTres = escritor({ maximumFractionDigits: 3 });

export const enMs = (micros: number): string => `${conDos(micros / 1000)} ms`;
/** Sin redondear. */
export const justo = (micros: number): string => `${conTres(micros / 1000)} ms`;
export const enTanto = (parte: number): string => `${conUno(100 * parte)} %`;
export const peso = numeroEscrito;

export const conSigno = numeroEscrito;
export const deNice = (nice: number): string => `nice ${conSigno(nice)}`;

/** «va a la hora», «corre 3,1 veces más deprisa»… */
export function velocidad(suPeso: number): string {
  if (suPeso === PESO_DE_CERO) return 'va a la hora';
  const veces = suPeso < PESO_DE_CERO ? PESO_DE_CERO / suPeso : suPeso / PESO_DE_CERO;
  return `va ${conUno(veces)} veces más ${suPeso < PESO_DE_CERO ? 'deprisa' : 'despacio'}`;
}

const lista = new Intl.ListFormat('es', { type: 'conjunction' });
const nombres = (unas: Eleccion['candidatas']): string => lista.format(unas.map(({ nombre }) => nombre));

function porQueEnCfs({ cuando, candidatas }: Eleccion): string {
  const [primera, ...otras] = candidatas;
  if (primera === undefined) return '';
  const iguales = otras.filter(({ virtual }) => virtual === primera.virtual);
  const [segunda] = otras;
  if (iguales.length > 0)
    return `A los ${justo(cuando)}, ${nombres([primera, ...iguales])} empataban a ${enMs(primera.virtual)} de tiempo virtual. Entró ${primera.nombre}, la de más a la izquierda.`;
  if (segunda === undefined) return '';
  // Si se llevan tan poco que redondeados parecen iguales, enteros.
  const escribir = enMs(primera.virtual) === enMs(segunda.virtual) ? justo : enMs;
  return `A los ${justo(cuando)}, ${primera.nombre} era la que menos tiempo virtual llevaba, ${escribir(primera.virtual)}. La siguiente era ${segunda.nombre}, con ${escribir(segunda.virtual)}.`;
}

function porQueEnEevdf(quien: string, { cuando, media, candidatas }: Eleccion): string {
  const pueden = candidatas.filter(({ puede }) => puede);
  const esperan = candidatas.filter(({ puede }) => !puede);
  const [primera, segunda] = pueden;
  const apartadas =
    esperan.length === 0
      ? 'y no la pasaba ninguna'
      : `y ${nombres(esperan)} ${esperan.length === 1 ? 'tenía que esperar, porque la pasaba' : 'tenían que esperar, porque la pasaban'}`;
  const principio = `A los ${justo(cuando)}, la media iba por ${enMs(media)}, ${apartadas}.`;
  if (primera === undefined || segunda === undefined) return `${principio} Solo quedaba ${quien}.`;
  const iguales = pueden.filter(({ plazo }) => plazo === primera.plazo);
  return iguales.length > 1
    ? `${principio} ${nombres(iguales)} tenían el mismo plazo, ${enMs(primera.plazo)}. Entró ${quien}, la de más a la izquierda.`
    : `${principio} El plazo más próximo era el de ${quien}, ${enMs(primera.plazo)}. El de ${segunda.nombre} era ${enMs(segunda.plazo)}.`;
}

/** Por qué fue suyo un rato, y si pudo haber sido de otra mientras tanto. */
export function porQueFue(reparto: Configuracion['reparto'], { quien, elecciones }: Rato): string {
  const contar = (eleccion: Eleccion): string =>
    eleccion.candidatas.length <= 1
      ? `A los ${justo(eleccion.cuando)} era la única despierta.`
      : reparto === 'cfs'
        ? porQueEnCfs(eleccion)
        : porQueEnEevdf(quien ?? '', eleccion);
  const [primera, ...otras] = elecciones;
  if (primera === undefined) return '';
  const ultima = otras.at(-1);
  if (ultima === undefined) return contar(primera);
  const veces = otras.length === 1 ? 'una vez más' : `${String(otras.length)} veces más`;
  return `${contar(primera)} Se miró ${veces}, y siguió ella. ${contar(ultima)}`;
}

/** Si otra está igual que ella en lo que mira la regla. Entonces solo cuenta cuál está más a la izquierda. */
function empata(estado: Estado, tarea: Tarea): boolean {
  const candidatas = porOrden(estado);
  return candidatas.some((otra) => {
    if (otra.nombre === tarea.nombre) return false;
    return estado.reglas.reparto === 'cfs'
      ? otra.virtual === tarea.virtual
      : otra.plazo === tarea.plazo && puedeElegirse(candidatas, otra);
  });
}

export function describir(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'nice')
    return `${accion.quien} pasa a ${deNice(Math.min(19, Math.max(-20, Math.trunc(accion.valor) || 0)))}`;
  const tarea = leToca(estado);
  if (tarea === undefined) return 'El procesador se queda parado hasta que despierte alguna';
  if (listas(estado).length === 1) return `Corre ${tarea.nombre}, que es la única despierta`;
  if (empata(estado, tarea)) return `Corre ${tarea.nombre}, la de más a la izquierda de las que empatan`;
  return estado.reglas.reparto === 'cfs'
    ? `Corre ${tarea.nombre}, que es la que lleva menos tiempo virtual`
    : `Corre ${tarea.nombre}, que tiene el plazo más próximo entre las que pueden elegirse`;
}

const FINALES = {
  porcion: '',
  duerme: ' Después se duerme.',
  despiertan: ' Se para ahí porque alguien despierta.',
} as const;

export function narrar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'corre': {
      const reloj =
        suceso.peso === PESO_DE_CERO
          ? 'Su reloj avanza lo mismo.'
          : `Su reloj avanza ${enMs(suceso.avanza)}, porque su peso es ${peso(suceso.peso)}.`;
      return `${suceso.quien} corre ${enMs(suceso.hasta - suceso.desde)}. ${reloj}${FINALES[suceso.motivo]}`;
    }
    case 'parado':
      return `El procesador está parado ${enMs(suceso.hasta - suceso.desde)}, porque duermen todas.`;
    case 'despierta':
      return `${suceso.quien} despierta y entra en el árbol con ${enMs(suceso.virtual)} de tiempo virtual.`;
    case 'nice':
      return `${suceso.quien} tiene ahora ${deNice(suceso.valor)} y peso ${peso(suceso.peso)}. Si quieren correr todas, le toca el ${enTanto(suceso.parte)}.`;
    case 'no-existe':
      return `No hay ninguna tarea ${suceso.quien}.`;
    case 'nadie':
      return 'No queda ninguna tarea que quiera correr.';
  }
}
