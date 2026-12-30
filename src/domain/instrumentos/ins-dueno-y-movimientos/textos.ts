/** Lo que se cuenta de cada paso, con los nombres y los valores del programa. */
import { citarCodigo } from '#dominio/texto/marcado.ts';
import { SIN_NOMBRE } from './ejecutar.ts';
import type { Hecho, Visto } from './ejecutar.ts';
import { porQueSePara } from './estado.ts';
import type { Estado } from './estado.ts';
import { loQueSePone } from './programa.ts';
import type { Cambio } from './programa.ts';

/** «`a`», «`a` y `b`», «`a`, `b` y `c`». */
export const enSerie = (partes: readonly string[]): string => {
  const ultima = partes.at(-1) ?? '';
  return partes.length < 2 ? ultima : `${partes.slice(0, -1).join(', ')} y ${ultima}`;
};
/** Una casilla, un campo o lo que hay en una caja: el dueño es la variable entera. */
const estaDentro = (nombre: string): boolean => /[.[*]/u.test(nombre);

function decirLlegada(valor: Visto, a: string): string {
  if (valor.id !== null)
    return estaDentro(a)
      ? `${citarCodigo(a)} tiene ahora ${citarCodigo(valor.dice)}`
      : `${citarCodigo(a)} es la dueña de ${citarCodigo(valor.dice)}`;
  if (!valor.dice.startsWith('&')) return `${citarCodigo(a)} vale ${citarCodigo(valor.dice)}`;
  const suyo = valor.dice.replace(/^&(?:mut )?/u, '');
  if (suyo === SIN_NOMBRE) return `${citarCodigo(a)} apunta a un valor que no tiene nombre`;
  return estaDentro(suyo)
    ? `${citarCodigo(a)} apunta a lo que hay en ${citarCodigo(suyo)}, que sigue en su sitio`
    : `${citarCodigo(a)} apunta a lo que tiene ${citarCodigo(suyo)}, que sigue siendo su dueña`;
}

export function decirElHecho(hecho: Hecho): string {
  switch (hecho.que) {
    case 'tiene':
      return `${decirLlegada(hecho.valor, hecho.variable)}.`;
    case 'mueve': {
      const { valor, de, a } = hecho;
      return `${citarCodigo(valor.dice)} pasa de ${citarCodigo(de)} a ${citarCodigo(a)}.${estaDentro(de) ? '' : ` ${citarCodigo(de)} se queda vacía.`}`;
    }
    case 'copia':
      return `${citarCodigo(hecho.a)} recibe una copia de ${citarCodigo(hecho.de)}: ${citarCodigo(hecho.valor.dice)}. No se mueve nada.`;
    case 'clona':
      return `${citarCodigo(hecho.a)} recibe una copia nueva de lo que hay en ${citarCodigo(hecho.de)}. Ahora son dos valores, y cada uno tiene su dueña.`;
    case 'entra': {
      const llegan = hecho.lleva.map(({ valor, de, a }) =>
        valor.id !== null && de !== null
          ? `${citarCodigo(valor.dice)} pasa de ${citarCodigo(de)} a ${citarCodigo(a)}`
          : decirLlegada(valor, a),
      );
      const conReferencia = hecho.lleva.some(({ valor }) => valor.dice.startsWith('&'));
      const todas = conReferencia ? llegan.join('. ') : enSerie(llegan);
      return `Se entra en ${citarCodigo(hecho.funcion)}.${todas === '' ? '' : ` ${todas}.`}`;
    }
    case 'devuelve': {
      const { funcion, valor, de } = hecho;
      if (valor.id === null) return `${citarCodigo(funcion)} devuelve ${citarCodigo(valor.dice)}.`;
      return `${citarCodigo(funcion)} devuelve ${citarCodigo(valor.dice)}${de === null ? '' : `, que sale de ${citarCodigo(de)}`}. Será de quien lo reciba.`;
    }
    case 'destruye':
      return decirDestruccion(hecho);
    case 'mira':
      return hecho.nombres.length === 0
        ? 'Ningún valor cambia de dueña.'
        : `Se ${hecho.nombres.length === 1 ? 'lee' : 'leen'} ${enSerie(hecho.nombres.map(citarCodigo))}. Leer no cambia de dueña ningún valor.`;
    case 'cambia':
      if (hecho.por === null) return `Cambia lo que hay en ${citarCodigo(hecho.variable)}.`;
      return hecho.variable === SIN_NOMBRE
        ? `Cambia el valor al que apunta ${citarCodigo(hecho.por)}.`
        : `Cambia lo que hay en ${citarCodigo(hecho.variable)}, a través de ${citarCodigo(hecho.por)}.`;
    case 'declara':
      return `${citarCodigo(hecho.variable)} se declara sin ningún valor.`;
    case 'decide':
      return hecho.si ? 'La condición se cumple.' : 'La condición no se cumple.';
    case 'cierra':
      return hecho.vacias.length === 0
        ? `${hecho.porque === 'llave' ? 'Se cierra la llave, y' : 'Al salir'} no hay nada que destruir.`
        : `${enSerie(hecho.vacias.map(citarCodigo))} ya ${hecho.vacias.length === 1 ? 'estaba vacía' : 'estaban vacías'}, y ahí no hay nada que destruir.`;
    case 'se-para':
      return `El programa entra en pánico: ${hecho.porque}. Va saliendo de las funciones y destruye lo que encuentra en cada una.`;
  }
}

function decirDestruccion({ valor, de, porque }: Hecho & { que: 'destruye' }): string {
  const cual = citarCodigo(valor.dice);
  const conLoSuyo = valor.dentro.length === 0 ? '' : ', con todo lo que tiene dentro';
  const deQuien = `${de === null ? '' : `, que era de ${citarCodigo(de)}`}${conLoSuyo}`;
  switch (porque) {
    case 'llave':
      return `Se cierra la llave y se destruye ${cual}${deQuien}.`;
    case 'asignar':
      return `Se destruye ${cual}, lo que ${citarCodigo(de ?? '')} tenía antes${conLoSuyo}.`;
    case 'drop':
      return `${citarCodigo('drop')} destruye ${cual}${deQuien}.`;
    case 'vaciar':
      return `Se destruye ${cual}, que estaba en ${citarCodigo(de ?? '')}${conLoSuyo}.`;
    case 'nadie':
      return `Nadie se queda con ${cual}, y se destruye al acabar la línea${conLoSuyo}.`;
    case 'salir':
    case 'panico':
      return `Al salir se destruye ${cual}${deQuien}.`;
  }
}

/** En qué acaba el programa entero, o qué le impide acabar. */
export function decirLoQueHay(estado: Estado): string {
  const { noSeLee, fallos, ejecucion } = estado;
  if (noSeLee !== null) return `Así no se entiende la línea ${noSeLee.linea}: ${noSeLee.porque}.`;
  if (fallos.length > 0) {
    const { linea, fallo } = porQueSePara(estado);
    const cual = fallo?.codigo ?? null;
    const error = cual === null ? 'un error' : citarCodigo(`error[${cual}]`);
    return `No compila. En la línea ${linea} hay ${error}. ${fallo?.porque ?? ''}`.trim();
  }
  if (ejecucion.final === 'sin-acabar')
    return `Van ${ejecucion.pasos.length} pasos, y el programa sigue dando vueltas. Aquí se corta.`;
  const destruidos = ejecucion.pasos
    .flatMap(({ hechos }) => hechos)
    .flatMap((hecho) => (hecho.que === 'destruye' ? [citarCodigo(hecho.valor.dice)] : []));
  if (destruidos.length < 2)
    return destruidos.length === 0
      ? 'No se destruye ningún valor.'
      : `Solo se destruye ${destruidos.join('')}.`;
  return `Se destruyen en este orden: ${enSerie(destruidos)}.`;
}

/** Lo que hace un cambio, dicho antes de hacerlo. */
export function decirElCambio(cambio: Cambio, programa: string): string {
  const { que, linea } = cambio;
  const texto = programa.split('\n')[linea - 1]?.trim() ?? '';
  switch (que) {
    case 'sube':
      return `Sube la línea ${linea}`;
    case 'baja':
      return `Baja la línea ${linea}`;
    case 'quita':
      return /^\}|\{$/u.test(texto)
        ? `Quita las llaves de la línea ${linea} y deja lo de dentro`
        : `Quita la línea ${linea}`;
    case 'mut':
      return texto.startsWith('let mut ')
        ? `Quita ${citarCodigo('mut')} de la línea ${linea}`
        : `Pon ${citarCodigo('mut')} en la línea ${linea}`;
    case 'suelta':
    case 'mueve':
    case 'mueve-dentro':
    case 'asigna':
      return `Escribe ${citarCodigo(loQueSePone(programa, cambio)?.join(' ') ?? '…')} debajo de la línea ${linea}`;
  }
}
