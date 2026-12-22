/** Qué es cada pieza y por qué está así. */
import { disponerValor, escribirTipo } from '../comun/opcion.ts';
import type { TipoDeValor } from '../comun/opcion.ts';
import { esReferencia } from './memoria.ts';
import type { Lista, Numero } from './tipos.ts';

export function explicarLista(lista: Lista): string {
  switch (lista.lenguaje) {
    case 'c':
      return 'C no tiene tipos genéricos. Esta lista sirve para todo porque guarda direcciones sin tipo, `void *`. Quien la usa pide memoria para cada número y se acuerda de que son `int`. Un array de `int` ocuparía lo mismo que el `vector` de C++, y solo serviría para `int`.';
    case 'cpp':
      return 'El compilador escribe un `vector` para `int`, así que los números van en el propio array, uno detrás de otro.';
    case 'java':
      return lista.guarda === 'cajas'
        ? 'Una lista genérica de Java solo sabe guardar referencias a objetos. Un `int` no lo es, y cada número viaja dentro de una caja de la clase `Integer`.'
        : 'Un array de `int` no es genérico: los números van seguidos, detrás de la cabecera del array.';
    case 'rust':
      return esReferencia(lista.tipo)
        ? 'Cada elemento es una referencia. Los números están en otra lista, un `Vec<u8>`.'
        : 'El compilador escribe un `Vec` para este tipo, y los valores van en el propio array, uno detrás de otro.';
  }
}

export function explicarCabecera({ lenguaje }: Lista): string {
  return lenguaje === 'java'
    ? 'Los doce bytes de cabecera de cualquier objeto, cuántas veces se ha modificado la lista, cuántos elementos tiene y la referencia a su array.'
    : 'Tres palabras de ocho bytes: dónde está el array, cuántos elementos hay y cuántos caben.';
}

export function explicarArreglo(lista: Lista): string {
  if (lista.lenguaje === 'java') {
    return 'Empieza con dieciséis bytes de cabecera: la marca, la clase y la longitud. Detrás van los elementos, de cuatro bytes cada uno.';
  }
  return lista.lenguaje === 'c' || (lista.lenguaje === 'rust' && esReferencia(lista.tipo))
    ? 'Aquí solo hay direcciones. Para llegar a cada número hay que leer una y después ir a donde dice.'
    : 'Los números van seguidos. Quien lee uno se trae los que van detrás en la misma línea de caché.';
}

export function explicarRegion({ lenguaje }: Lista, hechas: boolean): string {
  if (hechas) {
    return 'Java tiene hechas desde el principio las cajas de los números de −128 a 127, y las reparte a quien las pida. Dos listas con un 5 llevan a la misma caja.';
  }
  switch (lenguaje) {
    case 'java':
      return 'Una caja por número: doce bytes de cabecera y cuatro para el `int`. Se crean seguidas, y el recolector puede cambiarlas de sitio más tarde.';
    case 'rust':
      return 'Los bytes a los que llevan las referencias, seguidos en su propia lista.';
    case 'c':
    case 'cpp':
      return 'Cada número tiene su propio trozo de `malloc`. El trozo más pequeño ocupa 32 bytes, aunque dentro solo haya un `int` de cuatro.';
  }
}

export const explicarSuelto = ({ lenguaje }: Lista, hecha: boolean): string =>
  lenguaje === 'java'
    ? `Ocho bytes de marca, cuatro que dicen que es un \`Integer\` y los cuatro del número. ${hecha ? 'Es de las que ya estaban hechas: todos los que conviertan este número sin `new` reciben esta misma.' : 'Al sumar se leen los dos últimos campos: primero se comprueba la clase y después se toma el número.'}`
    : lenguaje === 'rust'
      ? 'Un byte de otra lista. La referencia solo lo mira: su dueño es la otra lista.'
      : 'Un `int` en su propio trozo de `malloc`.';

function explicarValor(tipo: TipoDeValor, numero: Numero): string {
  if (typeof tipo === 'string') return `Un \`${tipo}\`, sin nada más.`;
  const { ninguno, dato } = disponerValor(tipo);
  const dentro = disponerValor(tipo.opcion);
  const conMarca = dato > dentro.dato;
  const como = `\`0x${(ninguno?.valor ?? 0n).toString(16)}\``;
  if (conMarca) {
    return numero === null
      ? `Los primeros ${dentro.alineacion} bytes son la marca, y un cero dice que no hay nada. Lo que haya en los demás no significa nada.`
      : `\`${escribirTipo(tipo.opcion)}\` usa todos sus valores, así que delante va una marca: un uno dice que hay algo.`;
  }
  return numero === null
    ? `Un \`${escribirTipo(tipo.opcion)}\` nunca vale ${como}, y eso es lo que se escribe para decir que no hay nada.`
    : `No hay marca. Como un \`${escribirTipo(tipo.opcion)}\` nunca vale ${como}, basta con mirar el propio valor.`;
}

export function explicarElemento(lista: Lista, numero: Numero, guardado: number): string {
  switch (lista.lenguaje) {
    case 'c':
      return 'Una dirección de ocho bytes. La lista no sabe qué hay en ella.';
    case 'cpp':
      return 'Un `int` de cuatro bytes, sin nada más.';
    case 'java':
      return lista.guarda === 'cajas'
        ? `Cuatro bytes, \`0x${guardado.toString(16)}\`, que por ocho dan la dirección de la caja. En la lista solo pone que es un objeto: que sea un \`Integer\` se comprueba al sacarlo.`
        : 'Un `int` de cuatro bytes, sin nada más.';
    case 'rust':
      return explicarValor(lista.tipo, numero);
  }
}
