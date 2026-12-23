/** Cómo se cuentan las operaciones de las tablas y cada uno de sus pasos. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { rango } from '../comun/numeros.ts';
import type { Relato } from '../comun/taller.ts';
import { cuantas, enumerar, hex, loPedido, tamano } from '../comun/texto.ts';
import type { Hecho, Paso, Resultado, Sitios } from './hechos.ts';
import { CAPACIDAD_MAXIMA, CLAVE_MAXIMA, GRUPO, NINGUNO } from './modelo.ts';
import type { Operacion } from './modelo.ts';
import type { Motivo } from './planes.ts';

export const piezaDeClave = (clave: number): IdPieza => `clave-${clave}`;
export const piezaDeNodo = (direccion: number): IdPieza => `nodos/${direccion.toString(16)}`;
const casilla = (indice: number): IdPieza => `casillas/${indice}`;

const la = (clave: number): string => `la ${numeroEscrito(clave)}`;
const La = (clave: number): string => `La ${numeroEscrito(clave)}`;
export const etiquetaEn = (etiqueta: number): string => `0x${etiqueta.toString(16).padStart(2, '0')}`;

/** «la casilla 5», «las casillas 5 a 7» o, si da la vuelta, «las casillas 14 a 1». */
const tramo = (que: Sitios, desde: number, hasta: number): string => {
  const [una, varias] = que === 'cubos' ? ['el cubo', 'los cubos'] : ['la casilla', 'las casillas'];
  return desde === hasta ? `${una} ${desde}` : `${varias} ${desde} a ${hasta}`;
};

function nombrar({ tipo, clave }: Operacion): string {
  return `${tipo} la clave ${loPedido(clave)}`;
}

function rotular({ hecho }: Paso): string {
  switch (hecho.tipo) {
    case 'mira-cubo':
      return `Mira el cubo ${hecho.cubo}`;
    case 'mira-nodo':
      return `Sigue el puntero hasta ${hex(hecho.nodo)}`;
    case 'cuelga-nodo':
      return `Pide un nodo y lo cuelga del cubo ${hecho.cubo}`;
    case 'descuelga-nodo':
      return `Descuelga el nodo de ${la(hecho.clave)}`;
    case 'sondea':
      return `Mira ${tramo('casillas', hecho.desde, hecho.hasta)}`;
    case 'ocupa':
      return `Guarda ${la(hecho.clave)} en la casilla ${hecho.casilla}`;
    case 'desaloja':
      return `Le quita la casilla ${hecho.casilla} a ${la(hecho.sale)}`;
    case 'corre':
      return `Retrocede ${la(hecho.clave)} a la casilla ${hecho.a}`;
    case 'se-queda':
      return `Mira si ${la(hecho.clave)} tiene que retroceder`;
    case 'cierra-hueco':
      return `Deja vacía la casilla ${hecho.casilla}`;
    case 'borra':
      return hecho.queda === 'lapida'
        ? `Deja una lápida en la casilla ${hecho.casilla}`
        : `Marca como vacía la casilla ${hecho.casilla}`;
    case 'mira-grupo':
      return `Compara ${hecho.juntos ? 'de una vez' : 'uno a uno'} los dieciséis bytes del grupo ${hecho.grupo}`;
    case 'mira-casilla':
      return `Lee la clave de la casilla ${hecho.casilla}`;
    case 'pide-tabla':
      return `Pide una tabla de ${hecho.capacidad} ${hecho.que}`;
    case 'muda':
      return `Vacía ${tramo(hecho.que, hecho.desde, hecho.hasta)} de la tabla vieja`;
    case 'suelta-vieja':
      return 'Devuelve la tabla vieja';
    case 'busca-hueco':
      return `Busca sitio para ${la(hecho.clave)} en la tabla nueva`;
  }
}

/** Lo que hay en unas casillas en las que la búsqueda no puede parar. */
function sinVacias(cuantasSon: number, lapidas: number): string {
  if (cuantasSon === 1) {
    return lapidas === 1 ? 'Hay una lápida, y en una lápida no se para.' : 'La ocupa otra clave.';
  }
  if (lapidas === 0) return 'Todas las ocupan otras claves.';
  const claves = cuantasSon - lapidas;
  const hay =
    claves === 0
      ? 'Solo hay lápidas'
      : `Hay ${cuantas(lapidas, 'lápida', 'lápidas')} y ${claves === 1 ? 'otra clave' : `otras ${numeroEscrito(claves)} claves`}`;
  return `${hay}, y ninguna está vacía.`;
}

function contarSondeo({
  clave,
  desde,
  hasta,
  fin,
  lapidas,
  empieza,
  fiable,
}: Hecho & { readonly tipo: 'sondea' }): Narracion {
  const donde = empieza
    ? `A la clave ${numeroEscrito(clave)} le toca la casilla ${desde}.`
    : `Sigue por ${tramo('casillas', desde, hasta)}.`;
  const ve = {
    esta: desde === hasta ? 'Ahí está.' : `Está en la ${hasta}.`,
    vacia: `${desde === hasta ? 'Está' : `La ${hasta} está`} vacía: ${
      fiable ? `${la(clave)} no puede estar más allá` : 'la búsqueda se para aquí'
    }.`,
    'mas-cerca': `En la ${hasta} hay una clave más cerca de su sitio que ${la(clave)} del suyo. De estar dentro, ${la(clave)} le habría quitado la casilla.`,
    sigue: sinVacias(hasta - desde + 1, lapidas),
  }[fin];
  const camino = empieza && desde !== hasta ? ` Mira hasta la ${hasta}.` : '';
  // Un tramo no pasa de una línea, así que no da la vuelta a la tabla.
  return {
    texto: `${donde}${camino} ${ve}`,
    piezas: [...rango(desde, hasta + 1).map(casilla), ...(empieza ? ['huella'] : [])],
  };
}

function contarGrupo({
  clave,
  etiqueta,
  grupo,
  coinciden,
  hayVacia,
  lapidas,
  juntos,
  empieza,
  fiable,
}: Hecho & { readonly tipo: 'mira-grupo' }): Narracion {
  const donde = empieza
    ? `A la clave ${numeroEscrito(clave)} le toca el grupo ${grupo}, con la etiqueta ${etiquetaEn(etiqueta)}.`
    : `Toca el grupo ${grupo}.`;
  const mira = juntos
    ? 'Una instrucción compara la etiqueta con sus dieciséis bytes de control.'
    : 'Compara la etiqueta con sus dieciséis bytes de control, uno detrás de otro.';
  const ve =
    coinciden.length === 1
      ? `Coincide la casilla ${coinciden.join('')}.`
      : coinciden.length > 1
        ? `Coinciden las casillas ${enumerar(coinciden.map(String))}.`
        : hayVacia
          ? `Ninguno coincide y al grupo le quedan casillas vacías: ${fiable ? `${la(clave)} no está` : 'la búsqueda se para aquí'}.`
          : lapidas === 0
            ? `Ninguno coincide, pero el grupo está lleno: ${la(clave)} puede haber ido a otro.`
            : `Ninguno coincide, pero no hay ninguna casilla vacía, y una lápida no cuenta como vacía: ${la(clave)} puede haber ido a otro grupo.`;
  return {
    texto: `${donde} ${mira} ${ve}`,
    piezas: [`grupos/${grupo}`, ...coinciden.map((una) => `control/${una}`), ...(empieza ? ['huella'] : [])],
  };
}

function contarMudanza({ que, desde, hasta, claves }: Hecho & { readonly tipo: 'muda' }): Narracion {
  const viejas = rango(desde, hasta + 1).map((sitio) => `vieja/${sitio}`);
  const sitios = tramo(que, desde, hasta);
  if (claves.length === 0) return { texto: `En ${sitios} no hay nada que pasar.`, piezas: viejas };
  const lista = enumerar(claves.map(({ clave }) => la(clave)));
  const texto =
    que === 'cubos'
      ? `Cuelga de los cubos nuevos los nodos que había en ${sitios}: ${lista}. Los nodos no se mueven, solo cambia quién los señala.`
      : `Copia en la tabla nueva las claves que había en ${sitios}: ${lista}. A cada una le vuelve a tocar un sitio según su huella.`;
  return {
    texto,
    piezas: claves.map(({ clave, nodo }) => (nodo === null ? piezaDeClave(clave) : piezaDeNodo(nodo))),
  };
}

function contar({ hecho }: Paso): Narracion {
  switch (hecho.tipo) {
    case 'mira-cubo': {
      const { clave, cubo, nodo } = hecho;
      return {
        texto: `A la clave ${numeroEscrito(clave)} le toca el cubo ${cubo}. ${
          nodo === NINGUNO ? `No tiene lista: ${la(clave)} no está.` : `Su lista empieza en ${hex(nodo)}.`
        }`,
        piezas: [`cubos/${cubo}`, 'huella'],
      };
    }
    case 'mira-nodo': {
      const { clave, nodo, suya, siguiente } = hecho;
      const sigue =
        siguiente === null
          ? ''
          : siguiente === NINGUNO
            ? ` La lista acaba aquí: ${la(clave)} no está.`
            : ` El siguiente está en ${hex(siguiente)}, y no se puede pedir hasta haber leído este.`;
      return {
        texto: `En ${hex(nodo)} está ${la(suya)}${suya === clave ? '' : ', que no es la que se busca'}.${sigue}`,
        piezas: [piezaDeNodo(nodo)],
      };
    }
    case 'cuelga-nodo': {
      const { clave, cubo, nodo, siguiente } = hecho;
      return {
        texto:
          `El asignador le da los bytes de ${hex(nodo)}. Escribe allí ${la(clave)} y pone el nodo el primero del cubo ${cubo}` +
          `${siguiente === NINGUNO ? '' : `, delante del que había en ${hex(siguiente)}`}.`,
        piezas: [piezaDeNodo(nodo), piezaDeClave(clave), `cubos/${cubo}`],
      };
    }
    case 'descuelga-nodo': {
      const { cubo, nodo, anterior, siguiente } = hecho;
      return {
        texto:
          `${anterior === null ? `El cubo ${cubo}` : `El nodo de ${hex(anterior)}`} deja de señalar a ${hex(nodo)} y ` +
          `${siguiente === NINGUNO ? 'ya no señala a ninguno' : `señala al siguiente, el de ${hex(siguiente)}`}. ` +
          'El asignador recupera el nodo.',
        piezas: [anterior === null ? `cubos/${cubo}` : piezaDeNodo(anterior), piezaDeNodo(nodo)],
      };
    }
    case 'sondea':
      return contarSondeo(hecho);
    case 'ocupa': {
      const { clave, casilla: donde, era, etiqueta } = hecho;
      return {
        texto: `${
          era === 'lapida'
            ? `Aprovecha la lápida de la casilla ${donde} y guarda ahí ${la(clave)}`
            : `Guarda ${la(clave)} en la casilla ${donde}`
        }${etiqueta === null ? '' : `, y su etiqueta, ${etiquetaEn(etiqueta)}, en el byte de control`}.`,
        piezas: [casilla(donde), piezaDeClave(clave), ...(etiqueta === null ? [] : [`control/${donde}`])],
      };
    }
    case 'desaloja': {
      const { clave, casilla: donde, sale, lejos, cerca } = hecho;
      return {
        texto:
          `${La(clave)} está a ${cuantas(lejos, 'casilla', 'casillas')} de su sitio y ${la(sale)}, ` +
          `${cerca === 0 ? 'en el suyo' : `a ${cuantas(cerca, 'casilla', 'casillas')}`}. ` +
          `${La(clave)} se queda la casilla ${donde} y ${la(sale)} tiene que buscar otra.`,
        piezas: [casilla(donde), piezaDeClave(clave), piezaDeClave(sale)],
      };
    }
    case 'corre': {
      const { clave, de, a } = hecho;
      return {
        texto: `${La(clave)} retrocede de la casilla ${de} a la ${a}. Con una vacía en medio, nadie la encontraría.`,
        piezas: [casilla(de), casilla(a), piezaDeClave(clave)],
      };
    }
    case 'se-queda':
      return {
        texto: `${La(hecho.clave)} se busca desde después del hueco, así que no le estorba. Se queda en la casilla ${hecho.casilla}.`,
        piezas: [casilla(hecho.casilla)],
      };
    case 'cierra-hueco':
      return {
        texto: `Detrás ya no queda ninguna clave que dependa del hueco. La casilla ${hecho.casilla} queda vacía.`,
        piezas: [casilla(hecho.casilla), casilla(hecho.vista)],
      };
    case 'borra': {
      const { clave, casilla: donde, queda, nadiePasa } = hecho;
      const texto =
        queda === 'lapida'
          ? `Deja una lápida en la casilla ${donde}. Si quedara vacía, las búsquedas que pasan por ella se pararían ahí.`
          : nadiePasa
            ? `Marca como vacía la casilla ${donde}. A su grupo le quedaban otras vacías, así que ninguna búsqueda pasa de él y no hace falta lápida.`
            : `Marca como vacía la casilla ${donde} sin mirar si alguna búsqueda pasa por ella.`;
      return { texto, piezas: [casilla(donde), piezaDeClave(clave)] };
    }
    case 'mira-grupo':
      return contarGrupo(hecho);
    case 'mira-casilla': {
      const { clave, casilla: donde, suya, despues, fiable } = hecho;
      const sigue = {
        esta: '',
        otra: ' Falta mirar la siguiente que coincide.',
        'otro-grupo': ` Ya no quedan más, pero al grupo no le queda ninguna vacía: ${la(clave)} puede haber ido a otro.`,
        'no-esta': ` Ya no quedan más y al grupo le sobran casillas vacías: ${fiable ? `${la(clave)} no está` : 'la búsqueda se para aquí'}.`,
      }[despues];
      return {
        texto: `En la casilla ${donde} está ${la(suya)}${suya === clave ? '' : ': la misma etiqueta y otra clave'}.${sigue}`,
        piezas: [casilla(donde)],
      };
    }
    case 'pide-tabla': {
      const { que, antes, capacidad, bytes, n, lapidas, conControl } = hecho;
      const marcas = lapidas === 0 ? '' : ` y ${cuantas(lapidas, 'lápida', 'lápidas')}`;
      return {
        texto:
          capacidad === antes
            ? `Las lápidas han gastado el sitio: solo hay ${cuantas(n, 'clave', 'claves')} en ${antes} casillas. Pide otra tabla igual, de ${tamano(bytes)}, y la deja vacía.`
            : `Con ${cuantas(n, 'clave', 'claves')}${marcas} en ${antes} ${que} la tabla está llena. Pide otra de ${capacidad}, que ocupa ${tamano(bytes)}, y la deja vacía.`,
        piezas: ['tabla', que, 'vieja', ...(conControl ? ['control'] : [])],
      };
    }
    case 'muda':
      return contarMudanza(hecho);
    case 'suelta-vieja':
      return {
        texto:
          hecho.que === 'cubos'
            ? 'Devuelve los cubos viejos. Cada nodo sigue en la dirección de siempre, y quien la tuviera apuntada puede seguir usándola.'
            : 'Devuelve la tabla vieja. Todas las claves han cambiado de dirección, y las que alguien tuviera apuntadas ya no valen.',
        piezas: ['vieja'],
      };
    case 'busca-hueco': {
      const { clave, casilla: donde, ocupadaPor, conControl } = hecho;
      return {
        texto:
          ocupadaPor === null
            ? `En la tabla nueva, la primera casilla libre para ${la(clave)} es la ${donde}.`
            : `En la tabla nueva, ${la(clave)} se para en la casilla ${donde}. La ocupa ${la(ocupadaPor)}, que está más cerca de su sitio.`,
        piezas: [conControl ? `control/${donde}` : casilla(donde)],
      };
    }
  }
}

function resolver({ clave }: Operacion, { tipo }: Resultado): string {
  const texto: Readonly<Record<Resultado['tipo'], string>> = {
    puesta: 'ya está dentro',
    'ya-estaba': 'ya estaba, y no se ha escrito nada',
    esta: 'está',
    'no-esta': 'no está',
    quitada: 'ya no está',
    'no-estaba': 'no estaba',
    'no-aparece': 'no aparece',
    'queda-otra': 'sigue en la tabla: estaba repetida y solo se ha quitado una',
  };
  return `La clave ${numeroEscrito(clave)} ${texto[tipo]}.`;
}

export function explicarMotivo(motivo: Motivo): string {
  switch (motivo) {
    case 'clave-rara':
      return `Las claves son números enteros de 0 a ${numeroEscrito(CLAVE_MAXIMA - 1)}.`;
    case 'no-crece-mas':
      return `La tabla está llena y esta mesa no pasa de ${CAPACIDAD_MAXIMA} casillas.`;
  }
}

/** El grupo de una casilla. */
export const grupoDe = (indice: number): number => Math.floor(indice / GRUPO);

export const relato: Relato<Operacion, Paso, Resultado> = { nombrar, rotular, contar, resolver };
