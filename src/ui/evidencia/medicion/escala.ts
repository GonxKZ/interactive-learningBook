/** Dónde cae cada cosa en una gráfica. Todo va de 0 a 1: la hoja de estilos y el SVG lo estiran al ancho que haya. */

export interface EjeHorizontal {
  /** De cada valor, su sitio. */
  readonly sitio: ReadonlyMap<number | string, number>;
  /** Lo que hay entre dos columnas vecinas, en la parte más apretada. */
  readonly hueco: number;
  /** Cada columna es el doble que la anterior, y están a la misma distancia. */
  readonly doblando: boolean;
}

const LEJOS_DE_IGUAL = 1e-9;

export function ejeHorizontal(valores: readonly (number | string)[]): EjeHorizontal {
  const distintos = [...new Set(valores)];
  const numeros = distintos.flatMap((valor) => (typeof valor === 'number' ? [valor] : []));
  // Con un solo texto, los números son nombres: «1», «8», «varios».
  const deNumeros = numeros.length === distintos.length && distintos.length > 1;
  const enOrden = deNumeros ? numeros.toSorted((uno, otro) => uno - otro) : distintos;
  const saltos = deNumeros
    ? enOrden.slice(1).map((valor, i) => [Number(enOrden[i]), Number(valor)] as const)
    : [];
  const doblando =
    saltos.length > 1 && saltos.every(([uno, otro]) => Math.abs(otro / uno - 2) < LEJOS_DE_IGUAL);
  if (!deNumeros || doblando) {
    const hueco = 1 / enOrden.length;
    return { sitio: new Map(enOrden.map((valor, i) => [valor, (i + 0.5) * hueco])), hueco, doblando };
  }
  const menorSalto = Math.min(...saltos.map(([uno, otro]) => otro - uno));
  const [primero, ultimo] = [Number(enOrden[0]), Number(enOrden.at(-1))];
  const largo = ultimo - primero + menorSalto;
  return {
    sitio: new Map(numeros.map((valor) => [valor, (valor - primero + menorSalto / 2) / largo])),
    hueco: menorSalto / largo,
    doblando,
  };
}

/** Marcas redondas desde cero hasta pasar del mayor. El eje empieza siempre en cero: así las alturas se comparan. */
export function ejeVertical(mayor: number): readonly number[] {
  if (!(mayor > 0)) return [0, 1];
  const basto = mayor / 4;
  const potencia = 10 ** Math.floor(Math.log10(basto));
  const paso = [1, 2, 5, 10].map((uno) => uno * potencia).find((uno) => uno >= basto) ?? 10 * potencia;
  const cuantas = Math.ceil(mayor / paso - LEJOS_DE_IGUAL);
  return Array.from({ length: cuantas + 1 }, (_, i) => Number((i * paso).toPrecision(12)));
}

/**
 * Qué valores se escriben debajo del eje: todos si caben y, si no, uno de cada dos, de cada tres… siempre a la misma
 * distancia y empezando por el primero. `anchoDeLetra` es lo que ocupa una cifra, en la misma medida que el eje.
 */
export function rotulosQueCaben(
  rotulos: readonly { readonly sitio: number; readonly texto: string }[],
  anchoDeLetra: number,
): ReadonlySet<number> {
  const mitad = ({ texto }: { readonly texto: string }): number => ((texto.length + 1.5) * anchoDeLetra) / 2;
  for (let cada = 1; cada < rotulos.length; cada++) {
    const puestos = rotulos.filter((_, lugar) => lugar % cada === 0);
    const sePisan = puestos.some((uno, i) => {
      const anterior = puestos[i - 1];
      return anterior !== undefined && uno.sitio - mitad(uno) < anterior.sitio + mitad(anterior);
    });
    if (!sePisan) return new Set(rotulos.keys().filter((lugar) => lugar % cada === 0));
  }
  return new Set(rotulos.length === 0 ? [] : [0]);
}
