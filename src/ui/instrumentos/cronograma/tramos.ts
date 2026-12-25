/** Un trozo del eje, del paso en que empieza a aquel en el que ya no está. */
export interface Tramo {
  readonly desde: number;
  readonly hasta: number;
}

/** Los pasos seguidos en los que una señal está llena. */
export function tramosLlenos(valores: readonly boolean[]): readonly Tramo[] {
  const cambia = valores.flatMap((valor, paso) => (valor === (valores[paso - 1] ?? false) ? [] : [paso]));
  return cambia.flatMap((desde, lugar) =>
    valores[desde] === true ? [{ desde, hasta: cambia[lugar + 1] ?? valores.length }] : [],
  );
}
