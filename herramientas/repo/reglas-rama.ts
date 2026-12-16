/** Reglas del nombre de una rama: el mismo tipo que sus commits y un resumen corto con guiones. */
import { TIPOS_DE_COMMIT } from './reglas-mensaje.ts';

const RAMA = new RegExp(`^(?:${TIPOS_DE_COMMIT.join('|')})/[a-z0-9]+(?:-[a-z0-9]+)*$`, 'u');
const RAMAS_PERMANENTES: readonly string[] = ['main'];
const LARGO_MAXIMO = 60;

/** Devuelve los defectos del nombre; vacío si es válido. */
export function defectosDeRama(nombre: string): readonly string[] {
  if (RAMAS_PERMANENTES.includes(nombre)) return [];
  const defectos: string[] = [];
  if (!RAMA.test(nombre)) {
    defectos.push(`debe ser «tipo/resumen-con-guiones» con tipo en {${TIPOS_DE_COMMIT.join(', ')}}`);
  }
  if (nombre.length > LARGO_MAXIMO) defectos.push(`supera ${LARGO_MAXIMO} caracteres`);
  return defectos;
}
