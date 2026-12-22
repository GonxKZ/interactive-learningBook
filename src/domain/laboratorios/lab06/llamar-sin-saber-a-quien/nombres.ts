/** Cómo se llama cada cosa de la mesa dentro de una frase. */
import type { Funcion, Lenguaje, Modo } from './tipos.ts';

export const LENGUAJES: Readonly<Record<Lenguaje, string>> = {
  c: 'C',
  cpp: 'C++',
  java: 'Java',
  rust: 'Rust',
};

/** El nombre completo, para cuando el mismo lenguaje sale dos veces. */
export function nombreDeModo(modo: Modo): string {
  switch (modo.lenguaje) {
    case 'c':
      return {
        tabla: 'C con una tabla',
        'funcion-en-el-objeto': 'C con la función en el objeto',
        directa: 'C con llamadas directas',
      }[modo.llamada];
    case 'cpp':
      return {
        virtual: 'C++ con `virtual`',
        final: 'C++ con `final`',
        plantilla: 'C++ con una plantilla',
        function: 'C++ con `std::function`',
      }[modo.llamada];
    case 'java':
      return { virtual: 'Java', final: 'Java con `final`' }[modo.llamada];
    case 'rust':
      return { dyn: 'Rust con `dyn`', generico: 'Rust con un genérico' }[modo.llamada];
  }
}

/** El nombre de una función tal como se escribe en el código, o de quién es el ajuste. */
export function nombreDeFuncion({ nombre, papel }: Funcion): string {
  if (papel === 'reparto') return nombre;
  return papel === 'ajuste' ? `Ajuste de \`${nombre}\`` : `\`${nombre}\``;
}

const CON_ARTICULO: readonly (readonly [RegExp, string])[] = [
  [/^Círculo/u, 'el círculo'],
  [/^Rectángulo/u, 'el rectángulo'],
  [/^Triángulo/u, 'el triángulo'],
  [/^Parte/u, 'la parte'],
  [/^Ajuste/u, 'el ajuste'],
  [/^El reparto/u, 'el reparto'],
  [/^`std::function`/u, 'la `std::function`'],
  [/^Tabla/u, 'la tabla'],
  [/^Segunda/u, 'la segunda'],
  [/^Método/u, 'el método'],
  [/^La /u, 'la '],
  [/^Lo /u, 'lo '],
];

/** «Tabla virtual de `Circulo`» → «la tabla virtual de `Circulo`». */
export function enFrase(nombre: string): string {
  const regla = CON_ARTICULO.find(([patron]) => patron.test(nombre));
  return regla === undefined ? nombre : nombre.replace(regla[0], regla[1]);
}

/** «de la tabla…», «del círculo 1». */
export const de = (nombre: string): string => `de ${enFrase(nombre)}`.replace(/^de el /u, 'del ');

/** «a la tabla…», «al ajuste…». */
export const a = (nombre: string): string => `a ${enFrase(nombre)}`.replace(/^a el /u, 'al ');

/** «a, b y c», con «e» delante de una i. */
export function enumerar(partes: readonly string[]): string {
  const ultima = partes.at(-1);
  if (ultima === undefined) return '';
  if (partes.length === 1) return ultima;
  return `${partes.slice(0, -1).join(', ')} ${/^h?i/iu.test(ultima) ? 'e' : 'y'} ${ultima}`;
}

export const contar = (cuantos: number, uno: string, varios: string): string =>
  `${cuantos} ${cuantos === 1 ? uno : varios}`;
