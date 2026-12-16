/**
 * El estado de lectura de esta página. Hay uno solo: quien quiera saber qué está haciendo el lector, o
 * decirlo, importa este módulo. Ver docs/adr/0015-dos-sentidos-de-lectura.md
 */
import { crearCanal } from '#aplicacion/lectura/canal.ts';

export const canal = crearCanal((error) => {
  reportError(error);
});
