/** Lo que se cuenta en cada paso y lo que dice el botón que lo da. */
import type { Valor } from './expresion.ts';
import type { Tuberia } from './programa.ts';
import { tuberiaDe } from './tuberia.ts';
import type { Elemento, Estado, Hecho } from './tuberia.ts';

/** «el 5», «"sol"». */
export const nombrar = (valor: Valor): string => (typeof valor === 'string' ? `«${valor}»` : `el ${valor}`);
const conMayuscula = (texto: string): string => texto.charAt(0).toLocaleUpperCase('es') + texto.slice(1);
/** «al 20» y «a «sol»» no hacen falta: se nombra siempre igual, y la frase se arma alrededor. */
const con = (valor: Valor): string => `con ${nombrar(valor)}`;

/** Cómo se llama lo que hay en una fila: la fuente, una operación o la última. */
export function nombreDeFila({ etapas, final }: Tuberia, fila: number): string {
  if (fila === 0) return 'la fuente';
  return `\`${(etapas[fila - 1] ?? final).op}\``;
}

const elementoDe = ({ elementos }: Estado, id: number): Elemento | undefined =>
  elementos.find((uno) => uno.id === id);

function contarQuePasa(
  tuberia: Tuberia,
  { fila, antes }: Extract<Hecho, { tipo: 'pasa' }>,
  { valor }: Elemento,
  despues: Estado,
): string {
  const etapa = tuberia.etapas[fila - 1];
  const quien = nombreDeFila(tuberia, fila);
  switch (etapa?.op) {
    case 'map':
    case 'mapToObj':
      return `${quien} cambia ${nombrar(antes)} por ${nombrar(valor)}.`;
    case 'boxed':
      return `${quien} mete ${nombrar(valor)} en un objeto \`Integer\` y lo pasa.`;
    case 'limit':
      return `${quien} deja pasar ${nombrar(valor)}${(despues.memorias[fila - 1]?.quedan ?? 0) === 0 ? ', y ya no quiere más' : ''}.`;
    case 'distinct':
      return `${quien} deja pasar ${nombrar(valor)} y lo apunta.`;
    case 'sorted':
      return `${quien} deja pasar ${nombrar(valor)}, porque ya vienen ordenados.`;
    case 'filter':
    case 'skip':
    case 'takeWhile':
    case undefined:
      return `${quien} deja pasar ${nombrar(valor)}.`;
  }
}

function contarQueDescarta(tuberia: Tuberia, fila: number, { valor }: Elemento): string {
  const descarta = `${nombreDeFila(tuberia, fila)} descarta ${nombrar(valor)}`;
  switch (tuberia.etapas[fila - 1]?.op) {
    case 'skip':
      return `${descarta}, que es de los primeros.`;
    case 'distinct':
      return `${descarta}, que ya había pasado.`;
    case 'takeWhile':
      return `${descarta}, y desde ahora no deja pasar a nadie.`;
    case 'filter':
    case 'map':
    case 'mapToObj':
    case 'boxed':
    case 'limit':
    case 'sorted':
    case undefined:
      return `${descarta}. Lo que hay detrás no se entera.`;
  }
}

function contarUno(tuberia: Tuberia, antes: Estado, hecho: Hecho, despues: Estado): string {
  const { final } = tuberia;
  const quien = 'elemento' in hecho ? elementoDe(despues, hecho.elemento) : undefined;
  switch (hecho.tipo) {
    case 'pide': {
      const yaHaPedido = despues.elementos.some(({ id, en }) => id !== hecho.elemento && en > despues.bucle);
      const de = nombreDeFila(tuberia, despues.bucle);
      return `\`${final.op}\` pide ${yaHaPedido ? 'otro' : 'un elemento'}, y ${de} da ${nombrar(quien?.valor ?? '')}.`;
    }
    case 'pasa':
      return quien === undefined ? '' : contarQuePasa(tuberia, hecho, quien, despues);
    case 'descarta':
      return quien === undefined ? '' : contarQueDescarta(tuberia, hecho.fila, quien);
    case 'guarda':
      return `${nombreDeFila(tuberia, hecho.fila)} se guarda ${nombrar(quien?.valor ?? '')}, porque puede venir otro que vaya antes.`;
    case 'llega':
      return `${conMayuscula(nombrar(quien?.valor ?? ''))} llega a \`${final.op}\`.`;
    case 'para':
      return hecho.basta === null
        ? `${conMayuscula(nombreDeFila(tuberia, antes.bucle))} no tiene más.`
        : `${nombreDeFila(tuberia, hecho.basta)} ya tiene bastante, así que no se pide otro.`;
    case 'ordena': {
      const quienOrdena = nombreDeFila(tuberia, hecho.fila);
      return hecho.cuantos === 0
        ? `${quienOrdena} no ha guardado ninguno.`
        : `${quienOrdena} ordena ${hecho.cuantos === 1 ? 'el que' : `los ${hecho.cuantos} que`} ha guardado y empieza otro bucle desde ahí.`;
    }
    case 'sin-recorrer':
      return 'La fuente sabe cuántos tiene, y ninguna operación cambia cuántos salen.';
    case 'da': {
      const sinPedir = tuberiaSinPedir(despues) && final.op === 'count' ? ' sin pedir ninguno' : '';
      return hecho.resultado === 'nada'
        ? `\`${final.op}\` no devuelve nada.`
        : `\`${final.op}\` devuelve \`${hecho.resultado}\`${sinPedir}.`;
    }
    case 'falla':
      return `${nombreDeFila(tuberia, hecho.fila)} divide por cero ${con(quien?.valor ?? '')}. Sale una excepción y se acaba todo.`;
    case 'ya-acabada':
      return 'La tubería ya se ha recorrido, y no se puede recorrer dos veces. Monta otra.';
  }
}

const tuberiaSinPedir = ({ elementos }: Estado): boolean => elementos.every(({ como }) => como === 'espera');

export function contar(antes: Estado, hechos: readonly Hecho[], despues: Estado): string {
  const tuberia = tuberiaDe(antes.programa);
  return tuberia === null
    ? 'No hay ninguna tubería montada.'
    : hechos.map((hecho) => contarUno(tuberia, antes, hecho, despues)).join(' ');
}

/** Lo que va a pasar, sin adelantar en qué acaba. */
export function loQueToca(estado: Estado): string {
  const tuberia = tuberiaDe(estado.programa);
  if (tuberia === null || estado.acabado) return 'Seguir';
  const va = estado.va === null ? undefined : elementoDe(estado, estado.va);
  if (va === undefined) return 'Pedir un elemento';
  return `Pasar ${nombrar(va.valor)} por ${nombreDeFila(tuberia, va.en + 1)}`;
}
