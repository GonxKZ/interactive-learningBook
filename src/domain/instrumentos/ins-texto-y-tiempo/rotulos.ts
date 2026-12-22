/**
 * Cómo se llama cada cosa cuando se habla de ella. Un mismo nombre del texto puede referirse a varios objetos, así que
 * aquí cada objeto dice de qué llamada es.
 */
import type { IdPieza } from '../../compartido/identificadores.ts';
import { valorActual, type Llamada, type Maquina, type Objeto, type Valor } from './maquina.ts';
import { expresionesDe, funciones, sentencias, type Programa } from './programa.ts';

export const piezaDeObjeto = (id: number): IdPieza => `objeto-${id}`;
export const piezaDeLlamada = (id: number): IdPieza => `llamada-${id}`;
export const piezaDeLinea = (numero: number): IdPieza => `linea-${numero}`;
export const piezaDeNombre = (declaracion: string): IdPieza => `nombre/${declaracion}`;
/** La clave de una aparición es «main/2#0», y en un identificador no caben almohadillas. */
export const piezaDeUso = (clave: string): IdPieza => `uso/${clave.replace('#', '/')}`;

/** Cada cosa que imprime el programa, contando desde 1. */
export const piezaDeSalida = (numero: number): IdPieza => `salida/${numero}`;

/** Cuántas veces se llamará a una función. Sin bucles ni recursión se sabe leyendo el programa. */
export function vecesQueSeLlama(programa: Programa, funcion: string): number {
  if (funcion === 'main') return 1;
  const suyas = (de: string): number =>
    sentencias(programa)
      .filter(({ camino }) => camino.startsWith(`${de}/`))
      .flatMap(({ sentencia }) => expresionesDe(sentencia))
      .filter((expresion) => expresion.clase === 'llamada' && expresion.funcion === funcion).length;
  return funciones(programa).reduce((total, { nombre }) => {
    const aqui = nombre === funcion ? 0 : suyas(nombre);
    return aqui === 0 ? total : total + aqui * vecesQueSeLlama(programa, nombre);
  }, 0);
}

export const conMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

/** El número con el que se encendió un faro. */
export function numeroDeFaro(faro: Objeto): number {
  const valor = faro.valores[0]?.valor;
  return valor?.clase === 'entero' ? valor.n : 0;
}

export function nombreDeLlamada(maquina: Maquina, llamada: Llamada): string {
  const { funcion, id, objeto } = llamada;
  if (objeto !== null) {
    const cual = funcion === 'Faro::Faro' ? 'el constructor' : 'el destructor';
    const faro = maquina.objetos[objeto - 1];
    return faro === undefined ? cual : `${cual} del faro ${numeroDeFaro(faro)}`;
  }
  if (vecesQueSeLlama(maquina.programa, funcion) === 1) return `\`${funcion}\``;
  const cuantas = maquina.llamadas.filter((otra) => otra.funcion === funcion && otra.id <= id).length;
  return `la ${cuantas}.ª llamada a \`${funcion}\``;
}

export const ordinal = (numero: number): string =>
  `${numero}${numero % 10 === 1 || numero % 10 === 3 ? '.er' : '.º'}`;

/**
 * El nombre de un objeto dentro de una frase. Dentro de su propia llamada basta con el que tiene en el texto; desde
 * fuera hace falta decir de cuál es.
 */
export function nombreDeObjeto(
  maquina: Maquina,
  objeto: Objeto,
  desdeLaLlamada: number | null = null,
): string {
  if (objeto.tipo === 'Faro') return `el faro ${numeroDeFaro(objeto)}`;
  const declaracion = maquina.analisis.declaraciones.find(({ id }) => id === objeto.declaracion);
  if (declaracion === undefined) {
    const creadoEn = objeto.creadoEn ?? '';
    const cual = maquina.objetos.filter((otro) => otro.creadoEn === creadoEn && otro.id <= objeto.id).length;
    const unico = vecesQueSeLlama(maquina.programa, creadoEn.split('/')[0] ?? '') === 1;
    return `el ${unico ? '' : `${ordinal(cual)} `}bloque de la línea ${maquina.analisis.texto.sentencias[creadoEn] ?? 0}`;
  }
  const suya = maquina.llamadas.find(({ id }) => id === objeto.llamada);
  const suNombre = `\`${declaracion.nombre}\``;
  if (suya === undefined || suya.id === desdeLaLlamada) return suNombre;
  if (vecesQueSeLlama(maquina.programa, suya.funcion) === 1) return suNombre;
  return `${suNombre} de ${nombreDeLlamada(maquina, suya)}`;
}

/** «de el» y «a el», como se dicen. */
export const contraer = (texto: string): string =>
  texto.replaceAll(/\bde el\b/gu, 'del').replaceAll(/\ba el\b/gu, 'al');

/** Un valor dentro de una frase: «1», «la dirección de `x`», «un puntero nulo». */
export function valorEnFrase(maquina: Maquina, valor: Valor, desdeLaLlamada: number | null = null): string {
  if (valor.clase === 'entero') return String(valor.n);
  const destino = valor.a === null ? undefined : maquina.objetos[valor.a - 1];
  return destino === undefined
    ? 'un puntero nulo'
    : `la dirección de ${nombreDeObjeto(maquina, destino, desdeLaLlamada)}`;
}

/** El valor de un objeto, en dos o tres palabras. */
export function valorEnRotulo(objeto: Objeto): string {
  if (objeto.sitio.hasta !== null) return 'ya no existe';
  if (objeto.vida === null) return 'aún no vive';
  if (objeto.vida.hasta !== null) return 'ha muerto';
  if (objeto.tipo === 'almacen' || objeto.tipo === 'bytes') return `${objeto.bytes} bytes`;
  const valor = valorActual(objeto);
  if (valor === null) return 'sin valor';
  if (valor.clase === 'entero') return String(valor.n);
  return valor.a === null ? 'puntero nulo' : 'una dirección';
}
