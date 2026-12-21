/**
 * Lee tokens.css como lo haría el navegador para un tema y un volumen, y devuelve sus colores en
 * OKLCH. Solo entiende lo que tokens.css usa: propiedades personalizadas, `var()`, `light-dark()` y
 * `oklch()`. Sirve para comprobar contrastes sobre los valores reales, no sobre una copia.
 */
import type { Oklch } from './contraste.ts';

export type Tema = 'claro' | 'oscuro';

interface Bloque {
  readonly selectores: readonly string[];
  readonly declaraciones: ReadonlyMap<string, string>;
}

function bloques(css: string): readonly Bloque[] {
  const limpio = css.replace(/\/\*[\s\S]*?\*\//gu, '');
  return [...limpio.matchAll(/([^{};]+)\{([^{}]*)\}/gu)].map(([, selector = '', cuerpo = '']) => ({
    selectores: selector.split(',').map((parte) => parte.trim()),
    declaraciones: new Map(
      [...cuerpo.matchAll(/--([\w-]+)\s*:\s*([^;]+);/gu)].map(([, nombre = '', valor = '']) => [
        nombre,
        valor.trim(),
      ]),
    ),
  }));
}

/** Sustituye `var(--x)` por el valor ya calculado de `--x`, de dentro afuera. */
function sustituir(valor: string, valores: ReadonlyMap<string, string>): string {
  return valor.replace(/var\(--([\w-]+)\)/gu, (_, nombre: string) => {
    const sustituto = valores.get(nombre);
    if (sustituto === undefined) throw new RangeError(`Falta --${nombre}`);
    return sustituto;
  });
}

/** Valores calculados de un elemento: los propios, resueltos con lo heredado y entre sí. */
function calcular(
  propias: ReadonlyMap<string, string>,
  heredadas: ReadonlyMap<string, string>,
): ReadonlyMap<string, string> {
  const calculadas = new Map(heredadas);
  const pendientes = new Map(propias);
  for (const nombre of pendientes.keys()) calculadas.delete(nombre);
  while (pendientes.size > 0) {
    let avance = false;
    for (const [nombre, valor] of pendientes) {
      const usadas = [...valor.matchAll(/var\(--([\w-]+)\)/gu)].map(([, usada = '']) => usada);
      if (usadas.some((usada) => pendientes.has(usada) && usada !== nombre)) continue;
      calculadas.set(nombre, sustituir(valor, calculadas));
      pendientes.delete(nombre);
      avance = true;
    }
    if (!avance) throw new RangeError(`Referencias circulares entre ${[...pendientes.keys()].join(', ')}`);
  }
  return calculadas;
}

function elegirTema(valor: string, tema: Tema): string {
  const claroOscuro = /^light-dark\((.*)\)$/u.exec(valor);
  if (claroOscuro === null) return valor;
  const dentro = claroOscuro[1] ?? '';
  let profundidad = 0;
  for (let i = 0; i < dentro.length; i++) {
    if (dentro[i] === '(') profundidad++;
    if (dentro[i] === ')') profundidad--;
    if (dentro[i] === ',' && profundidad === 0) {
      return (tema === 'claro' ? dentro.slice(0, i) : dentro.slice(i + 1)).trim();
    }
  }
  throw new RangeError(`light-dark sin dos valores: ${valor}`);
}

function leerOklch(valor: string): Oklch | null {
  const partes = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*[\d.]+%?\s*)?\)$/u.exec(valor);
  if (partes === null) return null;
  const [, l = '0', porcentaje, c = '0', h = '0'] = partes;
  return { l: Number(l) / (porcentaje === '%' ? 100 : 1), c: Number(c), h: Number(h) };
}

const aplicaA = (bloque: Bloque, selector: (s: string) => boolean): boolean =>
  bloque.selectores.some(selector);

/**
 * Colores de los tokens para un tema y, si se da, dentro de `[data-volumen=N]`. Los que no son un
 * color (tamaños, tonos sueltos, sombras) no aparecen.
 */
export function evaluarTokens(css: string, tema: Tema, volumen: number | null): ReadonlyMap<string, Oklch> {
  const todos = bloques(css);
  const juntar = (elegidos: readonly Bloque[]): ReadonlyMap<string, string> =>
    new Map(elegidos.flatMap((bloque) => [...bloque.declaraciones]));

  const raiz = calcular(juntar(todos.filter((bloque) => aplicaA(bloque, (s) => s === ':root'))), new Map());
  const finales =
    volumen === null
      ? raiz
      : calcular(
          juntar(
            todos.filter((bloque) =>
              aplicaA(bloque, (s) => s === '[data-volumen]' || s === `[data-volumen='${volumen}']`),
            ),
          ),
          raiz,
        );

  const colores = new Map<string, Oklch>();
  for (const [nombre, valor] of finales) {
    const color = leerOklch(elegirTema(valor, tema));
    if (color !== null) colores.set(nombre, color);
  }
  return colores;
}
