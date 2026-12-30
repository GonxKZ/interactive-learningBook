/** Lo que contesta la mesa de un caso, en una línea: el tipo que sale, o por qué no. */
import { tiposDeLosParametros } from '#dominio/laboratorios/lab05/comun/deduccion.ts';
import { estudiarLinea } from '#dominio/laboratorios/lab05/comun/linea.ts';
import { escribirTipo } from '#dominio/laboratorios/lab05/comun/tipos.ts';
import { COMUN } from './generador.ts';
import type { Caso } from './generador.ts';

export interface Respuesta {
  readonly clase: 'sale' | 'error' | 'limite';
  readonly tipo: string | null;
  readonly mensaje: string;
}

/** Lo de siempre, sin los `#include`: la mesa conoce la biblioteca de antemano. */
const ANTES = COMUN.split('\n')
  .filter((linea) => !linea.startsWith('#'))
  .join('\n');

const no = (clase: 'error' | 'limite', mensaje: string): Respuesta => ({ clase, tipo: null, mensaje });

export function contestar(
  { cabecera, linea }: Pick<Caso, 'cabecera' | 'linea'>,
  conLoComun = true,
): Respuesta {
  const antes = [...(conLoComun ? [ANTES] : []), ...cabecera];
  const estudiada = estudiarLinea(antes.join('\n'), linea);
  if (estudiada.clase === 'fallo') return no(estudiada.fallo.clase, estudiada.fallo.mensaje);
  if (estudiada.clase === 'copia') return { clase: 'sale', tipo: escribirTipo(estudiada.tipo), mensaje: '' };
  const { candidatas, eleccion, que, construccion, uso } = estudiada;
  // Una candidata que no se sabe si vale podría ganar a las demás.
  const dudosa = candidatas.find(({ fallo }) => fallo?.clase === 'limite');
  if (dudosa !== undefined) return no('limite', dudosa.fallo?.mensaje ?? '');
  if (eleccion.clase === 'limite') return no('limite', eleccion.mensaje);
  if (eleccion.clase !== 'una') {
    const [unica] = candidatas;
    return no(
      'error',
      eleccion.clase === 'ambigua' ? 'Empatan.' : (unica?.fallo?.mensaje ?? 'Ninguna vale.'),
    );
  }
  if (uso !== null) return no(uso.clase, uso.mensaje);
  if (construccion !== null && construccion.clase !== 'sale')
    return no(construccion.clase, construccion.mensaje);
  const elegida = candidatas[eleccion.cual];
  if (elegida === undefined) return no('limite', 'No se sabe cuál se elige.');
  const suyo = que === 'variable' ? tiposDeLosParametros(elegida)[0] : elegida.tipo?.devuelve;
  // Con `auto` y sin retorno final, lo que devuelve sale de su cuerpo.
  return suyo === null || suyo === undefined || ['marcador', 'expresion'].includes(suyo.clase)
    ? no('limite', 'No se sabe qué devuelve.')
    : { clase: 'sale', tipo: escribirTipo(suyo), mensaje: '' };
}
