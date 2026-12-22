/**
 * Todas las sumas de dos números de un byte, en una tabla cuadrada: el primero crece hacia la derecha y el
 * segundo hacia arriba. La creencia «el resultado no es menor que ninguno de los dos» acierta por debajo de la
 * diagonal y falla por encima, donde la suma pasa de 255 y vuelve a empezar desde 0.
 */
export const MAYOR = 255;
export const LADO = MAYOR + 1;

export const enUnByte = (a: number, b: number): number => (a + b) % LADO;
export const falla = (a: number, b: number): boolean => enUnByte(a, b) < Math.max(a, b);

/** Lo que mide la ventana, de lado, y desde dónde: sin salirse de la tabla. */
export const VENTANA = 56;
export function ventanaEn(a: number, b: number): { readonly x: number; readonly y: number } {
  const dentro = (centro: number): number =>
    Math.min(LADO - VENTANA, Math.max(0, Math.round(centro - VENTANA / 2)));
  return { x: dentro(a), y: dentro(LADO - b) };
}

/** El papel que tapa la tabla, con su agujero. */
export function papelCon(a: number, b: number): string {
  const { x, y } = ventanaEn(a, b);
  return `M0 0H${LADO}V${LADO}H0ZM${x} ${y}v${VENTANA}h${VENTANA}v${-VENTANA}z`;
}

/** Las rayas de la mitad que falla: paralelas a la diagonal y más juntas cuanto más lejos de ella. */
export function rayasDeLosFallos(): string {
  const rayas: string[] = [];
  for (let resto = 2, paso = 5.2; resto < LADO - 2; resto += paso, paso = Math.max(2.4, paso * 0.975)) {
    const x = Math.round(resto * 10) / 10;
    rayas.push(`M${x} 0L${LADO} ${Math.round((LADO - x) * 10) / 10}`);
  }
  return rayas.join('');
}

export const escribirSuma = (a: number, b: number): string => `${a} + ${b} = ${enUnByte(a, b)}`;
export function juzgar(a: number, b: number): string {
  if (!falla(a, b)) return 'Aquí acierta.';
  return `Aquí falla: ${a + b} no cabe en un byte, y se guarda ${a + b} − 256.`;
}
