/** Todos los análisis que salen de la geometría medida. El contraste va aparte: necesita los píxeles. */
import type { Defecto } from '../defectos.ts';
import type { Instantanea } from '../instantanea.ts';
import { blancos } from './blancos.ts';
import { cruces } from './cruces.ts';
import { desbordes } from './desbordes.ts';
import { fijos } from './fijos.ts';
import { integridad } from './integridad.ts';
import { letraPequena, lineasLargas } from './lectura.ts';
import { recortes } from './recortes.ts';
import { solapes } from './solapes.ts';
import { tapados } from './tapados.ts';

export function analizar(instantanea: Instantanea): readonly Defecto[] {
  return [
    ...solapes(instantanea),
    ...tapados(instantanea),
    ...fijos(instantanea),
    ...cruces(instantanea),
    ...recortes(instantanea),
    ...desbordes(instantanea),
    ...letraPequena(instantanea),
    ...lineasLargas(instantanea),
    ...blancos(instantanea),
    ...integridad(instantanea),
  ];
}
