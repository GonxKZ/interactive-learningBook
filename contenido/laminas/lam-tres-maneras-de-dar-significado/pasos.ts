/**
 * Los 78 pasos de dividir 7 entre 3, contados desde el 1, y cuánto vale `r` después de cada uno. Son los del ejemplo
 * `semantica-formal/de-l`, y una prueba comprueba que siguen siendo iguales.
 */
export const PASOS = 78;
/** Cuántas veces se da la vuelta al bucle. */
export const VUELTAS = 7;

/** El primer paso de cada vuelta y cuántos lleva. Las dos que restan son más largas. */
const PRIMERO = 4;
const QUE_RESTAN = 2;
export const pasosDeLaVuelta = (vuelta: number): readonly number[] => {
  const largo = (cual: number): number => (cual < QUE_RESTAN ? 17 : 8);
  const desde = Array.from({ length: vuelta }, (_, cual) => largo(cual)).reduce((a, b) => a + b, PRIMERO);
  return Array.from({ length: largo(vuelta) }, (_, i) => desde + i);
};

/** Lo que vale `r` después de un paso. Hasta el segundo no se declara. */
export const erreTras = (paso: number): number | null => {
  if (paso < 2) return null;
  if (paso < 15) return 7;
  return paso < 32 ? 4 : 1;
};
