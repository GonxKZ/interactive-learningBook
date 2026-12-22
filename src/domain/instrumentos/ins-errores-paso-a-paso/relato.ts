/** Lo que se dice de cada paso: qué ha pasado según las reglas de C y qué ha hecho glibc. */
import type { Fin, Hecho } from './glibc.ts';
import { rotura } from './maquina.ts';
import type { Estado, Falta } from './maquina.ts';
import type { Instruccion } from './programa.ts';

export interface Relato {
  readonly segunC: string;
  readonly segunGlibc: string;
}

const bytes = (cuantos: number): string => (cuantos === 1 ? '1 byte' : `${String(cuantos)} bytes`);

/** Para que `Array.join` no deje espacios donde no hay frase. */
const juntar = (frases: readonly string[]): string => frases.filter((frase) => frase !== '').join(' ');

function nombrar({ objetos }: Estado, id: number | null): string {
  const objeto = id === null ? undefined : objetos[id];
  return objeto === undefined ? 'un objeto' : `\`${objeto.variable}\``;
}

function decirFalta({ clase, bytes: cuantos }: Falta, objeto: string): string {
  switch (clase) {
    case 'escribe-fuera':
      return `Escribe ${bytes(cuantos)} más allá del final de ${objeto}.`;
    case 'lee-fuera':
      return `Lee ${bytes(cuantos)} más allá del final de ${objeto}.`;
    case 'escribe-tarde':
      return `Escribe ${bytes(cuantos)} en ${objeto}, que ya se había liberado.`;
    case 'lee-tarde':
      return `Lee ${bytes(cuantos)} de ${objeto}, que ya se había liberado.`;
    case 'libera-otra-vez':
      return `Libera ${objeto} por segunda vez.`;
    case 'lee-sin-escribir':
      return `Lee ${bytes(cuantos)} de ${objeto} en ${cuantos === 1 ? 'el' : 'los'} que el programa no ha escrito nada desde que se pidió.`;
    case 'copia-un-colgante':
      return `Copia la dirección de ${objeto}, que ya no existe.`;
    case 'usa-sin-valor':
      return 'Usa un puntero al que nadie ha dado valor.';
  }
}

/** Lo que ha hecho una instrucción que no comete ninguna falta. */
function decirLimpia({ objetos, paso, salida }: Estado, rota: number | null): string {
  const nuevo = objetos.find(({ nace }) => nace === paso);
  if (nuevo !== undefined) return `Existe un objeto nuevo de ${bytes(nuevo.bytes)}, \`${nuevo.variable}\`.`;
  const muerto = objetos.find(({ muere }) => muere === paso);
  if (muerto !== undefined) return `Termina la vida de \`${muerto.variable}\`.`;
  if (rota !== null) return '';
  return salida === null ? 'Todo cabe y todo está vivo.' : 'Lee solo bytes que el programa había escrito.';
}

/** A quién más ha alcanzado, que es donde se ve el daño de una falta anterior. */
function decirAjenos(estado: Estado, { clase }: Instruccion): string {
  return estado.ajenos
    .map(({ objeto, bytes: cuantos }) => {
      const otro = nombrar(estado, objeto);
      switch (clase) {
        case 'pedir':
          return `Ese sitio es también de ${otro}, que sigue vivo.`;
        case 'copiar':
          return `Con eso cambia ${bytes(cuantos)} de ${otro}.`;
        case 'imprimir':
          return `De lo que lee, ${bytes(cuantos)} ${cuantos === 1 ? 'está' : 'están'} en ${otro}.`;
        case 'liberar':
          return `En ese bloque vive ${otro}, que se queda sin él y no lo sabe.`;
        case 'apuntar':
          return '';
      }
    })
    .join(' ');
}

/** Con qué se cierra una línea que comete una falta. */
function decirConsecuencia(paso: number, rota: number | null): string {
  if (rota === null) return 'Ahí puede salir cualquier cosa.';
  return rota === paso
    ? 'Desde aquí el comportamiento es indefinido.'
    : `El comportamiento ya era indefinido desde la línea ${String(rota)}.`;
}

/** Con qué se cierra una línea que está bien, si alguna anterior no lo estaba. */
function decirCulpa(estado: Estado, limpia: string, rota: number | null): string {
  if (rota === null) return '';
  if (estado.ajenos.length > 0) return `Esta línea está bien. El error es el de la ${String(rota)}.`;
  return limpia === ''
    ? `Esta línea está bien, aunque desde el error de la ${String(rota)} eso no garantiza nada.`
    : '';
}

function segunC(estado: Estado, instruccion: Instruccion, rota: number | null): string {
  const ajenos = decirAjenos(estado, instruccion);
  if (estado.faltas.length > 0) {
    const faltas = estado.faltas.map((falta) => decirFalta(falta, nombrar(estado, falta.objeto)));
    return juntar([...faltas, ajenos, decirConsecuencia(estado.paso, rota)]);
  }
  const limpia = decirLimpia(estado, rota);
  return juntar([limpia, ajenos, decirCulpa(estado, limpia, rota)]);
}

function decirHecho(hecho: Hecho): string {
  switch (hecho.clase) {
    case 'parte-la-cima':
      return `Corta de la cima un bloque de ${bytes(hecho.tamano)}.`;
    case 'saca-de-la-lista':
      return `Entrega el primero de la lista de ${bytes(hecho.tamano)}.`;
    case 'guarda-en-la-lista':
      return `Guarda el bloque en la lista de los de ${bytes(hecho.tamano)}.`;
    case 'crea-las-listas':
      return 'Crea la tabla de sus listas de bloques libres.';
  }
}

function decirFin(fin: Fin): string {
  switch (fin.clase) {
    case 'aborta':
      return `Para el programa con «${fin.mensaje}».`;
    case 'senal':
      return `Va a leer una dirección en la que no hay memoria. El procesador avisa a Linux, que mata el programa con \`${fin.senal}\`.`;
    case 'fuera-del-modelo':
      return `Este modelo no sabe seguir, porque ${fin.motivo}.`;
  }
}

function segunGlibc({ hechos, fin }: Estado, { clase }: Instruccion): string {
  const frases = [...hechos.map(decirHecho), ...(fin === null ? [] : [decirFin(fin)])];
  if (frases.length > 0) return frases.join(' ');
  return clase === 'imprimir'
    ? 'No se entera. `puts` no le pide memoria, porque en este programa `stdout` no tiene búfer.'
    : 'No se entera, porque esta instrucción no pasa por el asignador.';
}

/** Lo que se cuenta de una instrucción: cómo queda todo tras ella, y los estados por los que se ha pasado antes. */
export function relatar(antes: readonly Estado[], estado: Estado, instruccion: Instruccion): Relato {
  return {
    segunC: segunC(estado, instruccion, rotura([...antes, estado])),
    segunGlibc: segunGlibc(estado, instruccion),
  };
}
