/** Cómo se cuentan las operaciones del vector y de la lista y cada uno de sus pasos. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { rango } from '../comun/numeros.ts';
import type { Relato } from '../comun/taller.ts';
import { cuantas, hex, loPedido } from '../comun/texto.ts';
import type { CambioDelPuntero, Casillas, Hecho, Paso, Resultado } from './hechos.ts';
import { DATO, ELEMENTOS_COMO_MUCHO, LINEA, NADA, OBJETO, POR_LINEA, VALOR_COMO_MUCHO } from './modelo.ts';
import type { Operacion } from './modelo.ts';
import type { Motivo } from './planes.ts';

/** Con más casillas o más nodos que estos, solo se enseñan los últimos que ha tocado la operación. */
export const CASILLAS_A_LA_VISTA = 64;

export const piezaDeBloque = (bloque: number): IdPieza => `bloques/${bloque.toString(16)}`;
export const piezaDeCasilla = (bloque: number, casilla: number): IdPieza =>
  `${piezaDeBloque(bloque)}/${casilla}`;
export const piezaDeNodo = (nodo: number): IdPieza => `nodos/${nodo.toString(16)}`;
/** Lo que puede ser vecino de un nodo: otro nodo o la propia lista. */
export const piezaDeVecino = (nodo: number): IdPieza => (nodo === OBJETO ? 'objeto' : piezaDeNodo(nodo));

type De<Tipo extends Hecho['tipo']> = Hecho & { readonly tipo: Tipo };

export const elDe = (posicion: number): string => `el de la posición ${loPedido(posicion)}`;

function nombrar(operacion: Operacion): string {
  switch (operacion.tipo) {
    case 'anadir': {
      const { valor, cuantos } = operacion;
      return cuantos === 1
        ? `añadir el ${loPedido(valor)} al final`
        : `añadir ${loPedido(cuantos)} números al final`;
    }
    case 'meter':
      return `meter el ${loPedido(operacion.valor)} en la posición ${loPedido(operacion.posicion)}`;
    case 'meter-aqui':
      return `meter el ${loPedido(operacion.valor)} delante del apuntado`;
    case 'quitar':
      return `quitar ${elDe(operacion.posicion)}`;
    case 'recorrer':
      return 'sumarlos todos';
    case 'apuntar':
      return `guardar la dirección ${elDe(operacion.posicion).replace('el de', 'del de')}`;
    case 'seguir':
      return 'leer lo que hay en la dirección guardada';
  }
}

/** «la casilla 6», «las casillas 6 y 7», «las casillas de la 8 a la 15». */
function lasCasillas({ desde, hasta }: Pick<Casillas, 'desde' | 'hasta'>): string {
  if (desde === hasta) return `la casilla ${numeroEscrito(desde)}`;
  const [una, otra] = [numeroEscrito(desde), numeroEscrito(hasta)];
  return hasta - desde === 1 ? `las casillas ${una} y ${otra}` : `las casillas de la ${una} a la ${otra}`;
}

const cuantasSon = ({ desde, hasta }: Casillas): number => hasta - desde + 1;
const sonVarias = (casillas: Casillas): boolean => casillas.desde !== casillas.hasta;

function rotular({ hecho }: Paso): string {
  switch (hecho.tipo) {
    case 'pone':
      return 'Mira si cabe';
    case 'pone-seguidos':
      return 'Llena las casillas libres';
    case 'pide-bloque':
      return 'Mira si cabe';
    case 'estrena':
      return `Escribe el ${numeroEscrito(hecho.valor)} en el bloque nuevo`;
    case 'muda':
      return `Copia ${lasCasillas(hecho.de)}`;
    case 'cambia-de-bloque':
      return hecho.viejo === NADA ? 'Apunta dónde está el bloque' : 'Devuelve el bloque viejo';
    case 'se-muda':
      return 'Mira si cabe otro';
    case 'alarga':
      return 'Abre sitio al final';
    case 'corre':
      return `Corre ${lasCasillas(hecho.casillas)}`;
    case 'mete':
      return `Escribe el ${numeroEscrito(hecho.valor)}`;
    case 'acorta':
      return 'Apunta que hay uno menos';
    case 'suma-casillas':
      return `Suma ${lasCasillas(hecho.casillas)}`;
    case 'suma-nada':
      return 'Mira si hay alguno';
    case 'crea-nodo':
      return `Pide un nodo para el ${numeroEscrito(hecho.valor)}`;
    case 'engancha':
      return 'Engancha el nodo';
    case 'crea-seguidos':
      return `Crea ${cuantas(hecho.nodos.length, 'nodo', 'nodos')} y los engancha`;
    case 'anda':
      return hecho.nodos.length === 1 ? 'Pasa al nodo siguiente' : `Pasa ${hecho.nodos.length} nodos`;
    case 'suma-nodos':
      return hecho.nodos.length === 1 ? 'Suma el nodo siguiente' : `Suma ${hecho.nodos.length} nodos`;
    case 'desengancha':
      return 'Suelta el nodo';
    case 'apunta':
      return 'Guarda la dirección';
    case 'rehace-puntero':
      return 'Rehace el puntero';
    case 'sigue':
      return `Lee en ${hex(hecho.puntero.direccion)}`;
  }
}

const casillasDe = ({ bloque, desde, hasta }: Casillas): readonly IdPieza[] =>
  rango(desde, hasta + 1).map((casilla) => piezaDeCasilla(bloque, casilla));

/** Las últimas casillas de una tanda, que son las que se ven cuando el bloque es grande. */
const ultimas = ({ bloque, desde, hasta }: Casillas): readonly IdPieza[] =>
  casillasDe({ bloque, desde: Math.max(desde, hasta - CASILLAS_A_LA_VISTA + 1), hasta });

/** Las casillas de un paso, una por una si son pocas; si no, el bloque en el que están. */
const lasDe = (casillas: Casillas, deMas = 0): readonly IdPieza[] =>
  cuantasSon(casillas) > POR_LINEA
    ? [piezaDeBloque(casillas.bloque)]
    : casillasDe({ ...casillas, hasta: casillas.hasta + deMas });
/** Los nodos de un paso, uno por uno si son pocos; si no, el primero y el último. */
const losDe = (nodos: readonly number[]): readonly IdPieza[] =>
  (nodos.length > POR_LINEA ? [...nodos.slice(0, 1), ...nodos.slice(-1)] : nodos).map(piezaDeNodo);

/** Las líneas de caché que ocupan unas casillas seguidas. */
const lineasQueOcupan = ({ bloque, desde, hasta }: Casillas): number =>
  Math.floor((bloque + hasta * DATO) / LINEA) - Math.floor((bloque + desde * DATO) / LINEA) + 1;

/** Lo que se dice del puntero guardado cuando deja de valer. */
function delPuntero(puntero: CambioDelPuntero | null): {
  readonly texto: string;
  readonly piezas: IdPieza[];
} {
  if (puntero === null) return { texto: '', piezas: [] };
  const { antes, ahora } = puntero;
  return {
    texto:
      ahora === 'perdido'
        ? ` El puntero que se guardó sigue diciendo ${hex(antes.direccion)}, y esa memoria ya no es suya.`
        : ` El puntero que se guardó para el ${numeroEscrito(antes.valor)} señala ahora a otro sitio de la fila: el ${numeroEscrito(antes.valor)} se ha ido.`,
    piezas: ['puntero'],
  };
}

const quedanLibres = (quedan: number): string =>
  quedan === 0
    ? 'El bloque queda lleno.'
    : quedan === 1
      ? 'Queda una libre.'
      : `Quedan ${numeroEscrito(quedan)} libres.`;

const dondeCae = (reutiliza: boolean): string =>
  reutiliza
    ? ' Cae sobre memoria que el vector ya había usado y devuelto.'
    : ' Cae en memoria que el vector no había usado nunca.';

function contarFinal(hecho: De<'pone' | 'pone-seguidos'>): Narracion {
  if (hecho.tipo === 'pone') {
    const { bloque, casilla, valor, quedan } = hecho;
    return {
      texto: `Hay sitio. Escribe el ${numeroEscrito(valor)} en la casilla ${numeroEscrito(casilla)}, la primera libre, y apunta que los números acaban una más allá. ${quedanLibres(quedan)}`,
      piezas: [piezaDeCasilla(bloque, casilla), piezaDeBloque(bloque), 'objeto'],
    };
  }
  const { casillas, quedan } = hecho;
  return {
    texto: `${sonVarias(casillas) ? `Caben ${numeroEscrito(cuantasSon(casillas))}: van a` : 'Cabe uno: va a'} ${lasCasillas(casillas)}. ${quedanLibres(quedan)}`,
    piezas: [...ultimas(casillas), piezaDeBloque(casillas.bloque), 'objeto'],
  };
}

function contarMudanza(
  hecho: De<'pide-bloque' | 'estrena' | 'muda' | 'cambia-de-bloque' | 'se-muda'>,
): Narracion {
  switch (hecho.tipo) {
    case 'pide-bloque': {
      const { n, bloque, capacidad, reutiliza } = hecho;
      const pide = `${cuantas(capacidad, 'casilla', 'casillas')}, que ${capacidad === 1 ? 'empieza' : 'empiezan'} en ${hex(bloque)}.`;
      return {
        texto:
          n === 0
            ? `Todavía no tiene ningún bloque. Pide uno de ${pide}`
            : `No cabe: ${n === 1 ? 'la única casilla está ocupada' : `las ${numeroEscrito(n)} casillas están ocupadas`}, y detrás puede haber algo de otro. Pide un bloque de ${pide}${dondeCae(reutiliza)}`,
        piezas: [piezaDeBloque(bloque)],
      };
    }
    case 'estrena': {
      const { bloque, casilla, valor } = hecho;
      return {
        texto: `Escribe el ${numeroEscrito(valor)} en la casilla ${numeroEscrito(casilla)} del bloque nuevo, antes de mudar a nadie. Así vale también si el número que se añade es uno de los que ya tenía.`,
        piezas: [piezaDeCasilla(bloque, casilla)],
      };
    }
    case 'muda': {
      const { de, a } = hecho;
      const van =
        de.desde === a.desde
          ? 'al bloque nuevo, cada número a la casilla que tenía'
          : 'al bloque nuevo, una casilla más allá';
      return {
        texto: `Copia ${lasCasillas(de)} ${van}.`,
        piezas: [...lasDe(de), ...lasDe(a)],
      };
    }
    case 'cambia-de-bloque': {
      const { viejo, nuevo, puntero } = hecho;
      const pierde = delPuntero(puntero);
      if (viejo === NADA)
        return {
          texto: 'Apunta dónde empieza el bloque, dónde acaban los números y dónde acaba el bloque.',
          piezas: ['objeto', piezaDeBloque(nuevo)],
        };
      return {
        texto: `Devuelve el bloque viejo y apunta el nuevo: dónde empieza, dónde acaban los números y dónde acaba él.${pierde.texto}`,
        piezas: ['objeto', piezaDeBloque(viejo), piezaDeBloque(nuevo), ...pierde.piezas],
      };
    }
    case 'se-muda': {
      const { copias, viejo, nuevo, capacidad, valor, reutiliza, puntero } = hecho;
      const pierde = delPuntero(puntero);
      if (viejo === NADA)
        return {
          texto: `Todavía no tiene ningún bloque. Pide uno de ${cuantas(capacidad, 'casilla', 'casillas')} y escribe en él el ${numeroEscrito(valor)}.`,
          piezas: ['objeto', piezaDeBloque(nuevo)],
        };
      return {
        texto: `No cabe ninguno más. Pide un bloque de ${numeroEscrito(capacidad)} casillas, escribe en él el ${numeroEscrito(valor)}, copia ${copias === 1 ? 'el que tenía' : `los ${numeroEscrito(copias)} que tenía`} y devuelve el viejo.${dondeCae(reutiliza)}${pierde.texto}`,
        piezas: ['objeto', piezaDeBloque(viejo), piezaDeBloque(nuevo), ...pierde.piezas],
      };
    }
  }
}

function contarHueco(hecho: De<'alarga' | 'corre' | 'mete' | 'acorta'>): Narracion {
  switch (hecho.tipo) {
    case 'alarga': {
      const { bloque, casilla, valor } = hecho;
      return {
        texto: `Queda sitio detrás. Copia el último, el ${numeroEscrito(valor)}, en la casilla ${numeroEscrito(casilla)}, que estaba libre.`,
        piezas: [piezaDeCasilla(bloque, casilla), piezaDeBloque(bloque), 'objeto'],
      };
    }
    case 'corre': {
      const { casillas, hacia, puntero } = hecho;
      const pierde = delPuntero(puntero);
      const varias = sonVarias(casillas);
      return {
        texto: `${varias ? `Los ${numeroEscrito(cuantasSon(casillas))} números de ${lasCasillas(casillas)} pasan` : `El de ${lasCasillas(casillas)} pasa`} a la casilla de ${hacia === 'atras' ? 'detrás' : 'delante'}.${pierde.texto}`,
        piezas: [
          ...lasDe(
            hacia === 'atras'
              ? casillas
              : { ...casillas, desde: casillas.desde - 1, hasta: casillas.hasta - 1 },
            1,
          ),
          ...pierde.piezas,
        ],
      };
    }
    case 'mete': {
      const { bloque, casilla, valor, puntero } = hecho;
      const pierde = delPuntero(puntero);
      return {
        texto: `La casilla ${numeroEscrito(casilla)} ya se puede pisar. Escribe el ${numeroEscrito(valor)}.${pierde.texto}`,
        piezas: [piezaDeCasilla(bloque, casilla), ...pierde.piezas],
      };
    }
    case 'acorta': {
      const { bloque, n, capacidad, puntero } = hecho;
      const pierde = delPuntero(puntero);
      return {
        texto: `Apunta que los números acaban una casilla antes. El bloque sigue siendo de ${numeroEscrito(capacidad)}: no se devuelve nada.${pierde.texto}`,
        piezas: ['objeto', piezaDeBloque(bloque), piezaDeCasilla(bloque, n), ...pierde.piezas],
      };
    }
  }
}

const lleva = (cuanto: number): string => `Lleva ${numeroEscrito(cuanto)}.`;

function contarSuma(hecho: De<'suma-casillas' | 'suma-nada' | 'suma-nodos'>): Narracion {
  const suma: readonly IdPieza[] = hecho.cambiaLaSuma ? ['suma'] : [];
  if (hecho.tipo === 'suma-nada') return { texto: 'No hay ninguno: la suma es 0.', piezas: suma };
  if (hecho.tipo === 'suma-casillas') {
    const { casillas, suman } = hecho;
    const lineas = lineasQueOcupan(casillas);
    return {
      texto: sonVarias(casillas)
        ? `Los ${numeroEscrito(cuantasSon(casillas))} de ${lasCasillas(casillas)} están ${lineas === 1 ? 'en la misma línea' : `en ${numeroEscrito(lineas)} líneas seguidas`}. Suman ${numeroEscrito(suman)}. ${lleva(hecho.lleva)}`
        : `En la casilla ${numeroEscrito(casillas.desde)} hay un ${numeroEscrito(suman)}. ${lleva(hecho.lleva)}`,
      piezas: [...lasDe(casillas), ...suma],
    };
  }
  const { nodos, posicion, suman, acaba } = hecho;
  const [nodo = NADA] = nodos;
  const sigue = acaba
    ? 'El último señala a la propia lista: no hay más.'
    : nodos.length === 1
      ? 'El mismo nodo dice dónde está el siguiente.'
      : 'Para saber dónde está cada uno ha habido que leer el de antes.';
  return {
    texto:
      nodos.length === 1
        ? `El nodo de ${hex(nodo)} guarda un ${numeroEscrito(suman)}. ${lleva(hecho.lleva)} ${sigue}`
        : `Los ${numeroEscrito(nodos.length)} nodos de la posición ${numeroEscrito(posicion)} a la ${numeroEscrito(posicion + nodos.length - 1)} suman ${numeroEscrito(suman)}. ${lleva(hecho.lleva)} ${sigue}`,
    piezas: [...losDe(nodos), ...suma, ...(hecho.seMueve ? ['cursor' as const] : [])],
  };
}

const elVecino = (nodo: number, sino: string): string => (nodo === OBJETO ? sino : `el de ${hex(nodo)}`);

function contarNodos(
  hecho: De<'crea-nodo' | 'engancha' | 'crea-seguidos' | 'anda' | 'desengancha'>,
): Narracion {
  switch (hecho.tipo) {
    case 'crea-nodo':
      return {
        texto: `Pide 24 bytes para un nodo, le tocan los de ${hex(hecho.nodo)}, y escribe en él el ${numeroEscrito(hecho.valor)}. Todavía no lo señala nadie.`,
        piezas: [piezaDeNodo(hecho.nodo)],
      };
    case 'engancha': {
      const { nodo, anterior, siguiente } = hecho;
      const vecinos = [...new Set([anterior, siguiente])].map(piezaDeVecino);
      const entre =
        anterior === OBJETO && siguiente === OBJETO
          ? 'Es el único: la lista lo señala como primero y como último, y él señala a la lista por los dos lados.'
          : `Cuatro punteros: el nuevo señala a ${elVecino(anterior, 'la lista por delante')} y a ${elVecino(siguiente, 'la lista por detrás')}, y los dos lo señalan a él.`;
      return {
        texto: `${entre} Los demás no se enteran.`,
        piezas: [piezaDeNodo(nodo), ...vecinos, ...(vecinos.includes('objeto') ? [] : ['objeto' as const])],
      };
    }
    case 'crea-seguidos': {
      const { nodos, cuantos } = hecho;
      return {
        texto: `Pide ${cuantas(nodos.length, 'nodo', 'nodos')}, uno por número, y engancha cada uno detrás del anterior. Ya hay ${numeroEscrito(cuantos)}.`,
        piezas: ['objeto', ...losDe(nodos)],
      };
    }
    case 'anda': {
      const { nodos, posicion, falta } = hecho;
      const pasa =
        nodos.length === 1
          ? `Lee en el nodo de la posición ${numeroEscrito(posicion)} dónde está el siguiente.`
          : `Lee en ${numeroEscrito(nodos.length)} nodos, hasta el de la posición ${numeroEscrito(posicion)}, dónde está el que va detrás de cada uno.`;
      return {
        texto: `${pasa} ${falta === 0 ? 'Ya ha llegado.' : `Quedan ${numeroEscrito(falta)} por pasar.`.replace('Quedan 1 ', 'Queda 1 ')}`,
        piezas: [...losDe(nodos), 'cursor'],
      };
    }
    case 'desengancha': {
      const { nodo, valor, anterior, siguiente, puntero } = hecho;
      const pierde = delPuntero(puntero);
      const vecinos = [...new Set([anterior, siguiente])].map(piezaDeVecino);
      return {
        texto:
          anterior === OBJETO && siguiente === OBJETO
            ? `El nodo del ${numeroEscrito(valor)} era el único. La lista se queda señalándose a sí misma, y el nodo se devuelve.${pierde.texto}`
            : `Los dos vecinos del ${numeroEscrito(valor)} se señalan el uno al otro, y el nodo se devuelve. No se mueve nadie.${pierde.texto}`,
        piezas: [
          piezaDeNodo(nodo),
          ...vecinos,
          ...(vecinos.includes('objeto') ? [] : ['objeto' as const]),
          ...pierde.piezas,
        ],
      };
    }
  }
}

function contarPuntero(hecho: De<'apunta' | 'rehace-puntero' | 'sigue'>): Narracion {
  switch (hecho.tipo) {
    case 'apunta': {
      const { direccion, posicion, valor, yaEstaba } = hecho;
      const que = `El ${numeroEscrito(valor)}, que es ${elDe(posicion)}, está en ${hex(direccion)}.`;
      return yaEstaba
        ? { texto: `${que} El puntero ya lo decía.` }
        : { texto: `${que} El puntero guarda ese número y nada más.`, piezas: ['puntero'] };
    }
    case 'rehace-puntero':
      return {
        texto: `\`insert\` devuelve dónde ha quedado el nuevo. El de detrás es el ${numeroEscrito(hecho.valor)} de antes, en ${hex(hecho.direccion)}, y el puntero se cambia por esa dirección.`,
        piezas: ['puntero'],
      };
    case 'sigue': {
      const { puntero, lee, posicion } = hecho;
      const donde = `En ${hex(puntero.direccion)} hay un ${numeroEscrito(lee)}`;
      if (puntero.suerte === 'vale') return { texto: `${donde}, el que se apuntó.`, piezas: ['operacion'] };
      const de =
        posicion === null
          ? 'Ya no es ninguno de los números del vector: es lo que quedó escrito en la casilla.'
          : `Es ${elDe(posicion)}.`;
      return {
        texto: `${donde}. ${de} Se había apuntado el ${numeroEscrito(puntero.valor)}. El programa no falla ni avisa, y para la norma de C++ ese puntero ya no se podía usar.`,
        piezas: ['operacion'],
      };
    }
  }
}

function contar({ hecho }: Paso): Narracion {
  switch (hecho.tipo) {
    case 'pone':
    case 'pone-seguidos':
      return contarFinal(hecho);
    case 'pide-bloque':
    case 'estrena':
    case 'muda':
    case 'cambia-de-bloque':
    case 'se-muda':
      return contarMudanza(hecho);
    case 'alarga':
    case 'corre':
    case 'mete':
    case 'acorta':
      return contarHueco(hecho);
    case 'suma-casillas':
    case 'suma-nada':
    case 'suma-nodos':
      return contarSuma(hecho);
    case 'crea-nodo':
    case 'engancha':
    case 'crea-seguidos':
    case 'anda':
    case 'desengancha':
      return contarNodos(hecho);
    case 'apunta':
    case 'rehace-puntero':
    case 'sigue':
      return contarPuntero(hecho);
  }
}

const seHanMovido = (movidos: number): string =>
  movidos === 0
    ? 'No se ha movido ningún otro.'
    : movidos === 1
      ? 'Se ha movido uno.'
      : `Se han movido ${numeroEscrito(movidos)}.`;
/** Cuántos se han movido, o cuántos nodos se han pasado para llegar. */
const loQueHaHechoFalta = (movidos: number, pasados: number): string =>
  pasados === 0
    ? seHanMovido(movidos)
    : `Para llegar ha pasado por ${cuantas(pasados, 'nodo', 'nodos')}, y no ha movido ninguno.`;

function resolver(_: Operacion, resultado: Resultado): string {
  switch (resultado.tipo) {
    case 'anadido': {
      const { n, copias, mudanzas } = resultado;
      const hay = `Ya hay ${cuantas(n, 'número', 'números')}.`;
      if (mudanzas === 0) return hay;
      return `${hay} ${mudanzas === 1 ? 'Se ha mudado una vez' : `Se ha mudado ${numeroEscrito(mudanzas)} veces`} y ha copiado ${cuantas(copias, 'número', 'números')}.`;
    }
    case 'metido':
      return `Ya hay ${cuantas(resultado.n, 'número', 'números')}. ${loQueHaHechoFalta(resultado.movidos, resultado.pasados)}`;
    case 'quitado':
      return `Era un ${numeroEscrito(resultado.valor)}. ${loQueHaHechoFalta(resultado.movidos, resultado.pasados)}`;
    case 'suma':
      return `Suman ${numeroEscrito(resultado.valor)}.`;
    case 'apuntado':
      return `El puntero señala al ${numeroEscrito(resultado.valor)}.`;
    case 'leido':
      return resultado.valor === resultado.apuntado
        ? `Ha leído un ${numeroEscrito(resultado.valor)}.`
        : `Ha leído un ${numeroEscrito(resultado.valor)}, y se había apuntado un ${numeroEscrito(resultado.apuntado)}.`;
  }
}

export function explicarMotivo(motivo: Motivo, n: number, operacion: Operacion): string {
  switch (motivo) {
    case 'valor-raro':
      return `Se guardan números enteros, hasta ${numeroEscrito(VALOR_COMO_MUCHO)}.`;
    case 'cuantos-raros':
      return `Se pueden añadir de 1 a ${numeroEscrito(ELEMENTOS_COMO_MUCHO)}.`;
    case 'no-caben-mas':
      return `En esta mesa caben ${numeroEscrito(ELEMENTOS_COMO_MUCHO)} números, y ya hay ${numeroEscrito(n)}.`;
    case 'no-hay-esa-posicion': {
      const ultima = operacion.tipo === 'meter' ? n : n - 1;
      if (n === 0 && operacion.tipo !== 'meter') return 'No hay ningún número.';
      return ultima === 0
        ? 'Solo vale la posición 0.'
        : `Las posiciones van de la 0 a la ${numeroEscrito(ultima)}.`;
    }
    case 'sin-puntero':
      return 'No hay ninguna dirección guardada.';
    case 'puntero-perdido':
      return 'La dirección guardada es de una memoria que se ha devuelto. Usarla es comportamiento indefinido: lo que pase no lo decide el programa.';
    case 'puntero-corrido':
      return 'En la dirección guardada hay ahora otro número. Hay que volver a apuntar al que se busca.';
  }
}

export const relato: Relato<Operacion, Paso, Resultado> = { nombrar, rotular, contar, resolver };
