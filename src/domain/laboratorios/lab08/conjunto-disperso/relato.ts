/** Cómo se cuentan las operaciones del conjunto y cada uno de sus pasos. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import type { Relato } from '../comun/taller.ts';
import { cuantas, enumerar, loPedido } from '../comun/texto.ts';
import { VACIA } from './modelo.ts';
import type { EstadoDelConjunto, Handle, Operacion, RegionConCasillas } from './modelo.ts';
import type { Motivo, Paso, Resultado } from './planes.ts';

const conArticulo = (valor: number): string => `el ${loPedido(valor)}`;
const casilla = (region: RegionConCasillas, indice: number): string => `\`${region}[${indice}]\``;
const pieza = (region: RegionConCasillas, indice: number): IdPieza => `${region}/${indice}`;
export const piezaDeElemento = (valor: number): IdPieza => `elemento-${valor}`;

const elHandle = ({ ranura, generacion }: Handle): string =>
  `el handle de la ranura ${ranura} y la generación ${generacion}`;

/** Con más elementos que estos se dice cuántos son. */
const SE_PUEDEN_LEER = 12;

function losElementos(lista: readonly number[]): string {
  return lista.length > SE_PUEDEN_LEER
    ? cuantas(lista.length, 'elemento', 'elementos')
    : enumerar(lista.map(conArticulo));
}

function nombrar(operacion: Operacion): string {
  switch (operacion.tipo) {
    case 'meter':
      return `meter ${conArticulo(operacion.valor)}`;
    case 'quitar':
      return `quitar ${conArticulo(operacion.valor)}`;
    case 'contiene':
      return `preguntar por ${conArticulo(operacion.valor)}`;
    case 'vaciar':
      return 'vaciar el conjunto';
    case 'recorrer':
      return 'recorrer todos los elementos';
    case 'quitar-pares':
      return operacion.sentido === 'adelante'
        ? 'quitar los pares recorriendo hacia delante'
        : 'quitar los pares recorriendo hacia atrás';
    case 'crear':
      return `crear un objeto en la ranura ${operacion.ranura}`;
    case 'destruir':
      return `destruir el objeto con ${elHandle(operacion.handle)}`;
    case 'usar':
      return `abrir un objeto con ${elHandle(operacion.handle)}`;
  }
}

const tramo = (region: RegionConCasillas, desde: number, hasta: number): string =>
  desde === hasta
    ? casilla(region, desde)
    : `\`${region}\` de la ${numeroEscrito(desde)} a la ${numeroEscrito(hasta)}`;

function rotular({ hecho }: Paso): string {
  switch (hecho.tipo) {
    case 'mira-indice':
      return `Lee ${casilla('disperso', hecho.valor)} y \`n\``;
    case 'sigue-indice':
      return `Mira si en ${casilla('denso', hecho.indice)} está ${conArticulo(hecho.valor)}`;
    case 'apunta':
      return `Escribe ${conArticulo(hecho.valor)} en ${casilla('denso', hecho.posicion)} y apunta dónde queda`;
    case 'sube-n':
      return `Sube \`n\` a ${hecho.n}`;
    case 'trae-ultimo':
      return `Lee el último, ${casilla('denso', hecho.posicion)}`;
    case 'tapa-hueco':
      return hecho.valor === hecho.ultimo
        ? 'Lo copia encima de sí mismo y baja `n`'
        : `Pone ${conArticulo(hecho.ultimo)} en el hueco`;
    case 'mira-par':
      return `Mira si es par el de ${casilla('denso', hecho.indice)}`;
    case 'pone-n-a-cero':
      return 'Pone `n` a cero';
    case 'lee-n':
      return 'Lee `n`';
    case 'lee-zona':
      return `Lee ${tramo(hecho.region, hecho.desde, hecho.hasta)}`;
    case 'borra-zona':
      return `Borra ${tramo(hecho.region, hecho.desde, hecho.hasta)}`;
    case 'mira-bit':
      return `Mira el bit ${hecho.bit} de ${casilla('palabras', hecho.palabra)}`;
    case 'cambia-bit':
      return `${hecho.encendido ? 'Enciende' : 'Apaga'} el bit ${hecho.bit} de ${casilla('palabras', hecho.palabra)}`;
    case 'mira-sitio':
      return 'Mira si queda sitio en la tabla';
    case 'mira-casilla':
      return `Mira ${casilla('casillas', hecho.casilla)}`;
    case 'guarda':
      return `Guarda ${conArticulo(hecho.valor)} en ${casilla('casillas', hecho.casilla)}`;
    case 'revisa':
      return `Mira si ${conArticulo(hecho.contenido)} tiene que subir al hueco`;
    case 'cierra-hueco':
      return `Deja vacía ${casilla('casillas', hecho.hueco)}`;
    case 'lee-generacion':
      return `Lee la generación de la ranura ${hecho.ranura}`;
    case 'entra-ranura':
      return `Pone la ranura ${hecho.ranura} entre las vivas`;
    case 'sube-generacion':
      return `Cambia la generación de la ranura ${hecho.ranura}`;
  }
}

function leido(region: RegionConCasillas, lista: readonly number[]): string {
  if (region === 'denso') return `Todos son elementos: ${losElementos(lista)}.`;
  if (lista.length === 0)
    return region === 'palabras' ? 'No hay ningún bit encendido.' : 'Todas las casillas están vacías.';
  return `${lista.length === 1 ? 'Ahí está' : 'Ahí están'} ${losElementos(lista)}.`;
}

function queDiceN(n: number, para: 'parar' | 'acabar' | 'empezar'): string {
  if (para === 'acabar') return 'no quedan más casillas que mirar';
  if (n === 0) return 'no hay nada que recorrer';
  return para === 'parar'
    ? 'es donde hay que parar'
    : `se empieza por ${casilla('denso', n - 1)}, la última que cuenta`;
}

function alPonerNACero(antes: number, borrados: boolean): string {
  if (borrados) return 'La tabla ya no guarda nada.';
  if (antes === 0) return 'Ya lo estaba: el conjunto no tenía ningún elemento.';
  return antes === 1
    ? 'Con esa escritura deja de contar 1 elemento, y nadie lo ha borrado.'
    : `Con esa escritura dejan de contar ${numeroEscrito(antes)} elementos, y nadie los ha borrado.`;
}

function contar({ hecho }: Paso): Narracion {
  switch (hecho.tipo) {
    case 'mira-indice': {
      const { valor, indice, n } = hecho;
      const lectura = `${casilla('disperso', valor)} dice ${indice} y \`n\` vale ${n}.`;
      return {
        texto:
          indice < n
            ? `${lectura} La casilla ${indice} de \`denso\` cuenta, así que hay que ir a mirarla.`
            : `${lectura} La casilla ${indice} de \`denso\` no cuenta: ${conArticulo(valor)} no está.`,
        piezas: [pieza('disperso', valor), 'n'],
      };
    }
    case 'sigue-indice': {
      const { valor, indice, encontrado } = hecho;
      return {
        texto:
          encontrado === valor
            ? `En ${casilla('denso', indice)} está ${conArticulo(valor)}. Las dos casillas se señalan.`
            : `En ${casilla('denso', indice)} está ${conArticulo(encontrado)}. Lo que decía ${casilla('disperso', valor)} no valía: ${conArticulo(valor)} no está.`,
        piezas: [pieza('denso', indice)],
      };
    }
    case 'apunta': {
      const { valor, posicion } = hecho;
      return {
        texto:
          `Pone ${conArticulo(valor)} en ${casilla('denso', posicion)}, la primera casilla que no cuenta, ` +
          `y escribe ${posicion} en ${casilla('disperso', valor)} para encontrarlo después.`,
        piezas: [pieza('denso', posicion), pieza('disperso', valor)],
      };
    }
    case 'sube-n':
      return {
        texto: `Sube \`n\` a ${hecho.n}. Desde ahora la casilla ${hecho.n - 1} de \`denso\` también cuenta.`,
        piezas: ['n'],
      };
    case 'trae-ultimo':
      return {
        texto: `El último de los que cuentan es ${conArticulo(hecho.ultimo)}, en ${casilla('denso', hecho.posicion)}.`,
        piezas: [pieza('denso', hecho.posicion)],
      };
    case 'tapa-hueco': {
      const { valor, ultimo, hueco, n } = hecho;
      const piezas = [
        pieza('denso', hueco),
        pieza('disperso', ultimo),
        'n',
        ...new Set([piezaDeElemento(valor), piezaDeElemento(ultimo)]),
      ];
      if (valor === ultimo)
        return {
          texto:
            `${conArticuloInicial(valor)} era el último, y el programa no lo comprueba: lo copia encima de sí mismo, ` +
            `vuelve a escribir un ${hueco} en ${casilla('disperso', ultimo)} y baja \`n\` a ${n}.`,
          piezas,
        };
      return {
        texto:
          `Copia ${conArticulo(ultimo)} en ${casilla('denso', hueco)}, encima ${delValor(valor)}, escribe ${hueco} en ` +
          `${casilla('disperso', ultimo)} y baja \`n\` a ${n}. Los demás no se han movido.`,
        piezas,
      };
    }
    case 'mira-par': {
      const { indice, valor, par } = hecho;
      return {
        texto: `En ${casilla('denso', indice)} está ${conArticulo(valor)}, que es ${par ? 'par: se va' : 'impar: se queda'}.`,
        piezas: [pieza('denso', indice)],
      };
    }
    case 'pone-n-a-cero':
      return { texto: `Pone \`n\` a cero. ${alPonerNACero(hecho.antes, hecho.borrados)}`, piezas: ['n'] };
    case 'lee-n':
      return {
        texto: `\`n\` vale ${numeroEscrito(hecho.n)}: ${queDiceN(hecho.n, hecho.para)}.`,
        piezas: ['n'],
      };
    case 'lee-zona': {
      const { region, desde, hasta, elementos } = hecho;
      return {
        texto: `Lee ${tramo(region, desde, hasta)}. ${leido(region, elementos)}`,
        piezas: Array.from({ length: hasta - desde + 1 }, (_, orden) => pieza(region, desde + orden)),
      };
    }
    case 'borra-zona': {
      const { region, desde, hasta } = hecho;
      return {
        texto: `Escribe ${region === 'palabras' ? 'ceros' : 'la marca de vacía'} en ${tramo(region, desde, hasta)}, hubiera algo o no.`,
        piezas: Array.from({ length: hasta - desde + 1 }, (_, orden) => pieza(region, desde + orden)),
      };
    }
    case 'mira-bit': {
      const { valor, palabra, bit, encendido } = hecho;
      return {
        texto: `${conArticuloInicial(valor)} es el bit ${bit} de ${casilla('palabras', palabra)}, y está ${encendido ? 'encendido' : 'apagado'}.`,
        piezas: [pieza('palabras', palabra)],
      };
    }
    case 'cambia-bit': {
      const { valor, palabra, bit, encendido } = hecho;
      return {
        texto:
          `Escribe la palabra ${palabra} entera con el bit ${bit} ${encendido ? 'encendido' : 'apagado'}. ` +
          `${conArticuloInicial(valor)} ${encendido ? 'ya está dentro' : 'ha salido'}.`,
        piezas: [pieza('palabras', palabra)],
      };
    }
    case 'mira-sitio': {
      const { n, casillas } = hecho;
      const ocupadas = `La tabla tiene ${cuantas(n, 'casilla ocupada', 'casillas ocupadas')} de ${numeroEscrito(casillas)}`;
      return {
        texto:
          n < casillas - 1
            ? `${ocupadas}. Cabe otro.`
            : `${ocupadas}. La que queda no se puede llenar: la búsqueda de uno que no está solo para al dar con una vacía.`,
        piezas: ['n'],
      };
    }
    case 'mira-casilla': {
      const { valor, casilla: donde, contenido, ideal } = hecho;
      const llega =
        donde === ideal
          ? `El hash manda ${conArticulo(valor)} a la casilla ${donde}.`
          : `Sigue en la casilla ${donde}.`;
      const ve =
        contenido === valor
          ? `Ahí está ${conArticulo(valor)}.`
          : contenido === VACIA
            ? `Está vacía, así que ${conArticulo(valor)} no está en la tabla.`
            : `La ocupa ${conArticulo(contenido)}: hay que mirar la siguiente.`;
      return { texto: `${llega} ${ve}`, piezas: [pieza('casillas', donde)] };
    }
    case 'guarda':
      return {
        texto: `Guarda ${conArticulo(hecho.valor)} en la casilla ${hecho.casilla}, la primera vacía que ha encontrado, y sube \`n\` a ${hecho.n}.`,
        piezas: [pieza('casillas', hecho.casilla), 'n'],
      };
    case 'revisa': {
      const { casilla: donde, contenido, ideal, hueco, sube } = hecho;
      return {
        texto: sube
          ? `${conArticuloInicial(contenido)} debería estar en la casilla ${ideal}. Desde ahí, una búsqueda se pararía en el hueco: sube a la casilla ${hueco}.`
          : `${conArticuloInicial(contenido)} se busca desde la casilla ${ideal} y no pasa por el hueco. Se queda en la ${donde}.`,
        piezas: sube ? [pieza('casillas', donde), pieza('casillas', hueco)] : [pieza('casillas', donde)],
      };
    }
    case 'cierra-hueco':
      return {
        texto:
          `La casilla ${hecho.casilla} está vacía y ahí acaban los que podían depender del hueco. ` +
          `La ${hecho.hueco} queda vacía y \`n\` baja a ${hecho.n}.`,
        piezas: [...new Set([pieza('casillas', hecho.casilla), pieza('casillas', hecho.hueco), 'n'])],
      };
    case 'lee-generacion': {
      const { ranura, generacion, esperada, destruido } = hecho;
      const piezas = [pieza('generaciones', ranura)];
      const deQuien = destruido ? 'es de un objeto que ya no existe' : 'ese handle no se ha repartido nunca';
      if (esperada === null)
        return {
          texto: `La ranura ${ranura} va por la generación ${generacion}. El handle nuevo se la lleva apuntada.`,
          piezas,
        };
      return {
        texto:
          generacion === esperada
            ? `La ranura ${ranura} va por la generación ${generacion}, la misma que trae el handle.`
            : `La ranura ${ranura} va por la generación ${generacion} y el handle trae la ${esperada}: ${deQuien}.`,
        piezas,
      };
    }
    case 'entra-ranura': {
      const { ranura, posicion } = hecho;
      return {
        texto: `Pone la ranura ${ranura} en ${casilla('denso', posicion)} y apunta en ${casilla('disperso', ranura)} dónde ha quedado.`,
        piezas: [pieza('denso', posicion), pieza('disperso', ranura), 'n'],
      };
    }
    case 'sube-generacion': {
      const { ranura, antes, despues } = hecho;
      return {
        texto:
          despues > antes
            ? `Sube la generación de la ranura ${ranura} de ${antes} a ${despues}. Los handles que llevaban la ${antes} dejan de valer.`
            : `La generación de la ranura ${ranura} estaba en ${antes} y no caben más: vuelve a ${despues}.`,
        piezas: [pieza('generaciones', ranura)],
      };
    }
  }
}

const conArticuloInicial = (valor: number): string => `El ${numeroEscrito(valor)}`;
const delValor = (valor: number): string => `del ${numeroEscrito(valor)}`;

function resolver(operacion: Operacion, resultado: Resultado): string {
  const quien = 'valor' in operacion ? conArticuloInicial(operacion.valor) : '';
  switch (resultado.tipo) {
    case 'metido':
      return `${quien} ya está dentro.`;
    case 'ya-estaba':
      return `${quien} ya estaba y no se ha escrito nada.`;
    case 'quitado':
      return `${quien} ha salido.`;
    case 'no-estaba':
      return `${quien} no estaba.`;
    case 'esta':
      return `${quien} está.`;
    case 'no-esta':
      return `${quien} no está.`;
    case 'vaciado':
      return 'El conjunto está vacío.';
    case 'llena':
      return `${quien} no cabe.`;
    case 'recorrido':
      return resultado.elementos.length === 0
        ? 'No había ningún elemento.'
        : `Ha visto ${losElementos(resultado.elementos)}.`;
    case 'sin-pares': {
      const { quitados, escapados } = resultado;
      const fuera =
        quitados.length === 0 ? 'No ha quitado ninguno.' : `Ha quitado ${losElementos(quitados)}.`;
      return escapados.length === 0
        ? `${fuera} No queda ningún par.`
        : `${fuera} Se le ${escapados.length === 1 ? 'ha' : 'han'} escapado ${losElementos(escapados)}.`;
    }
    case 'creado':
      return `Entrega ${elHandle(resultado.handle)}.`;
    case 'destruido':
      return `La ranura ${resultado.handle.ranura} queda libre.`;
    case 'vale':
      return 'El handle abre el objeto que hay ahora en su ranura.';
    case 'no-vale':
      return 'El handle no abre nada.';
  }
}

export const relato: Relato<Operacion, Paso, Resultado> = { nombrar, rotular, contar, resolver };

/** Por qué no se puede hacer una operación, dicho a quien la ha pedido. */
export function explicarMotivo({ configuracion }: EstadoDelConjunto, motivo: Motivo): string {
  const { universo, generacion } = configuracion;
  switch (motivo) {
    case 'fuera-del-universo':
      return `Aquí solo caben números del 0 al ${numeroEscrito(universo - 1)}.`;
    case 'solo-con-handles':
      return 'Este conjunto guarda números sueltos: no reparte handles.';
    case 'no-con-handles':
      return 'Este conjunto guarda qué ranuras están vivas, y eso solo cambia al crear y destruir objetos.';
    case 'ranura-viva':
      return 'En esa ranura ya hay un objeto vivo.';
    case 'generacion-imposible':
      return generacion === 0
        ? 'Los handles de este almacén no llevan generación: la suya es siempre 0.'
        : `Con ${cuantas(generacion, 'bit', 'bits')}, la generación va de 0 a ${2 ** generacion - 1}.`;
    case 'solo-disperso':
      return 'Quitar mientras se recorre solo está preparado en el conjunto disperso.';
  }
}
