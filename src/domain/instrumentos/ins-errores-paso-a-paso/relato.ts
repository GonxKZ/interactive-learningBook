/** Lo que se dice de cada paso: qué ha pasado según las reglas de C y qué ha hecho glibc. */
import type { Fin, Hecho } from './glibc.ts';
import type { Estado, Falta, Objeto } from './maquina.ts';

export interface Relato {
  readonly segunC: string;
  readonly segunGlibc: string;
}

const bytes = (cuantos: number): string => (cuantos === 1 ? '1 byte' : `${String(cuantos)} bytes`);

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
      return `Lee ${bytes(cuantos)} de ${objeto} que nadie había escrito.`;
    case 'copia-un-colgante':
      return `Copia la dirección de ${objeto}, que ya no existe.`;
    case 'usa-sin-valor':
      return 'Usa un puntero al que nadie ha dado valor.';
  }
}

function sinFaltas({ objetos, paso, salida }: Estado): string {
  const nuevo = objetos.find(({ nace }) => nace === paso);
  if (nuevo !== undefined) return `Existe un objeto nuevo de ${bytes(nuevo.bytes)}, \`${nuevo.variable}\`.`;
  const muerto = objetos.find(({ muere }) => muere === paso);
  if (muerto !== undefined) return `Termina la vida de \`${muerto.variable}\`.`;
  if (salida !== null) return 'Lee solo bytes que el programa había escrito.';
  return 'Todo cabe y todo está vivo.';
}

function segunC(estado: Estado): string {
  if (estado.faltas.length === 0) return sinFaltas(estado);
  const nombre = (id: number | null): string => {
    const objeto: Objeto | undefined = id === null ? undefined : estado.objetos[id];
    return objeto === undefined ? 'un objeto' : `\`${objeto.variable}\``;
  };
  const frases = estado.faltas.map((falta) => decirFalta(falta, nombre(falta.objeto)));
  const soloSinEscribir = estado.faltas.every(({ clase }) => clase === 'lee-sin-escribir');
  return [
    ...frases,
    soloSinEscribir ? 'Ahí puede salir cualquier cosa.' : 'Desde aquí el comportamiento es indefinido.',
  ].join(' ');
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
      return `Va a leer una dirección en la que no hay memoria. El procesador para el programa con \`${fin.senal}\`.`;
    case 'fuera-del-modelo':
      return `Este modelo no sabe seguir, porque ${fin.motivo}.`;
  }
}

function segunGlibc({ hechos, fin }: Estado): string {
  const frases = [...hechos.map(decirHecho), ...(fin === null ? [] : [decirFin(fin)])];
  return frases.length === 0
    ? 'No se entera, porque esta instrucción no pasa por el asignador.'
    : frases.join(' ');
}

export function relatar(estado: Estado): Relato {
  return { segunC: segunC(estado), segunGlibc: segunGlibc(estado) };
}
