/** Los números que se escriben en un eje, y dónde cae cada valor. */

export interface Eje {
  readonly desde: number;
  readonly hasta: number;
  /** Cada trecho multiplica por lo mismo, en lugar de sumar. `desde` tiene que ser mayor que cero. */
  readonly multiplica?: boolean;
}

/** Entre 0 y 1: a qué parte del eje cae un valor. Lo que se sale se queda en el borde. */
export function lugarEn({ desde, hasta, multiplica = false }: Eje, valor: number): number {
  const pasa = (numero: number): number => (multiplica ? Math.log(Math.max(numero, desde)) : numero);
  const largo = pasa(hasta) - pasa(desde);
  return largo > 0 ? Math.min(1, Math.max(0, (pasa(valor) - pasa(desde)) / largo)) : 0;
}

/** El salto redondo (1, 2 o 5 por una potencia de diez) con el que salen como mucho `cuantos` números. */
export function saltoRedondo(largo: number, cuantos: number): number {
  if (!(largo > 0)) return 1;
  const bruto = largo / Math.max(1, cuantos);
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const redondo = [1, 2, 5, 10].find((veces) => veces * potencia >= bruto * (1 - 1e-9)) ?? 10;
  return redondo * potencia;
}

/** Los números de un eje, del primero al último. Si multiplica, van de potencia en potencia de `base`. */
export function numerosDe(eje: Eje, cuantos = 5, base = 10): readonly number[] {
  const { desde, hasta, multiplica = false } = eje;
  const primera = Math.ceil(Math.log(desde) / Math.log(base) - 1e-9);
  const ultima = Math.floor(Math.log(hasta) / Math.log(base) + 1e-9);
  // Con una sola potencia no se sabe a qué escala va el eje: entonces lleva los números de uno que suma.
  if (multiplica && ultima > primera) {
    const cada = Math.max(1, Math.ceil((ultima - primera) / cuantos));
    return Array.from(
      { length: Math.max(0, Math.floor((ultima - primera) / cada) + 1) },
      (_, i) => base ** (primera + i * cada),
    );
  }
  const salto = saltoRedondo(hasta - desde, cuantos);
  const primero = Math.ceil(desde / salto - 1e-9);
  const ultimo = Math.floor(hasta / salto + 1e-9);
  // Se cuenta en saltos y se multiplica al final: sumando, 0,1 tres veces no da 0,3.
  return Array.from({ length: Math.max(0, ultimo - primero + 1) }, (_, i) =>
    Number(((primero + i) * salto).toPrecision(12)),
  );
}
