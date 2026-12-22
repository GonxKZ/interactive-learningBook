/**
 * Al mutar un archivo, `herramientas/calidad/mutacion.ts` dice qué mesas llegan a él. Las demás no pueden notar el
 * cambio, y repetirlas contra cada mutante era casi todo lo que tardaba. Fuera de la mutación se prueban todas.
 *
 * La usa toda prueba que recorra las mesas del libro.
 */
const afectadas = process.env['MESAS_DE_LA_MUTACION']?.split(',');

export const sePrueba = (id: string): boolean => afectadas?.includes(id) ?? true;
