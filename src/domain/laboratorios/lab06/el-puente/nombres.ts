/** Cómo se escriben las clases, los métodos y las líneas de la mesa. */
import { borrar, escribirTipo } from '../comun/genericos-java.ts';
import type { ClaseGenerica, MetodoGenerico, TipoGenerico, Variable } from '../comun/genericos-java.ts';
import { programaDe, VALORES } from './programas.ts';
import type { NombreDePrograma } from './programas.ts';
import type { Linea } from './tipos.ts';

/** «NodoDeEnteros» → «nodo-de-enteros». */
export const enId = (nombre: string): string =>
  nombre.replace(/(?<=[a-z])[A-Z]/gu, (letra) => `-${letra}`).toLowerCase();

/** «void poner(T)». */
export const escribirMetodo = ({ nombre, parametros, devuelve }: MetodoGenerico): string =>
  `${escribirTipo(devuelve)} ${nombre}(${parametros.map(escribirTipo).join(', ')})`;

export const borrarMetodo = (metodo: MetodoGenerico, variables: readonly Variable[]): MetodoGenerico => ({
  ...metodo,
  parametros: metodo.parametros.map((tipo) => borrar(tipo, variables)),
  devuelve: borrar(metodo.devuelve, variables),
});

/** Por qué queda así un método al borrar sus tipos; nulo si no había nada que borrar. */
export function porQueQueda(
  { parametros, devuelve }: MetodoGenerico,
  variables: readonly Variable[],
): string | null {
  const tipos = [devuelve, ...parametros];
  const [suya] = variables.filter(({ nombre }) =>
    tipos.some((tipo) => 'variable' in tipo && tipo.variable === nombre),
  );
  if (suya !== undefined) {
    return suya.cota === null
      ? `\`${suya.nombre}\` puede ser cualquier cosa, y en su lugar queda \`Object\`.`
      : `En lugar de \`${suya.nombre}\` queda su límite, \`${escribirTipo(borrar(suya.cota, variables))}\`.`;
  }
  return tipos.some((tipo) => 'clase' in tipo && tipo.argumentos.length > 0)
    ? 'Lo que iba entre `<` y `>` desaparece.'
    : null;
}

/** «(Ljava/lang/Object;)V» → «(Object)». */
export function parametrosDelDescriptor(descriptor: string): string {
  const dentro = /^\((.*)\)/u.exec(descriptor)?.[1] ?? '';
  const nombres = [...dentro.matchAll(/L([^;]+);/gu)].map(([, nombre = '']) =>
    nombre.replace('java/lang/', ''),
  );
  return `(${nombres.join(', ')})`;
}

export const vueltaDelDescriptor = (descriptor: string): string => {
  const vuelta = descriptor.replace(/^.*\)/u, '');
  return vuelta === 'V' ? 'void' : vuelta === 'I' ? 'int' : vuelta.replace(/^L(?:java\/lang\/)?|;$/gu, '');
};

/** «int compareTo(Object)», a partir de lo que guarda el archivo compilado. */
export const metodoDelDescriptor = (nombre: string, descriptor: string): string =>
  `${vueltaDelDescriptor(descriptor)} ${nombre}${parametrosDelDescriptor(descriptor)}`;

/** Lo que se escribe a la izquierda: la variable con su tipo. */
export function declaracionDe(programa: NombreDePrograma, linea: Linea): string {
  const { variable, vistas } = programaDe(programa);
  const tipo = vistas[linea.como];
  return `${tipo === null ? '?' : escribirTipo(tipo)} ${variable}`;
}

/** «nodo.poner(42)». */
export function escribirLlamada(programa: NombreDePrograma, linea: Linea): string {
  const argumento = linea.metodo === 'dame' ? '' : VALORES[linea.argumento].escrito;
  return `${programaDe(programa).variable}.${linea.metodo}(${argumento})`;
}

/** La línea entera: «String dato = nodo.dame();». */
export function escribirLinea(programa: NombreDePrograma, linea: Linea, recibe: TipoGenerico | null): string {
  const llamada = `${escribirLlamada(programa, linea)};`;
  return recibe === null ? llamada : `${escribirTipo(recibe)} dato = ${llamada}`;
}

/** «class NodoDeEnteros extends Nodo<Integer>». */
export function cabeceraDe({ nombre, variables, padre, interfaces }: ClaseGenerica): string {
  const pide = variables.map((una) =>
    una.cota === null ? una.nombre : `${una.nombre} extends ${escribirTipo(una.cota)}`,
  );
  return [
    `class ${nombre}${pide.length === 0 ? '' : `<${pide.join(', ')}>`}`,
    ...(padre === null ? [] : [`extends ${escribirTipo(padre)}`]),
    ...(interfaces.length === 0 ? [] : [`implements ${interfaces.map(escribirTipo).join(', ')}`]),
  ].join(' ');
}
