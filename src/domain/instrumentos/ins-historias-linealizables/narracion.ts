/** Cómo se cuenta la búsqueda, y qué se puede hacer en cada momento. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Estado, Suceso } from './busqueda.ts';
import { comoEstan, nombreDe } from './historia.ts';
import type { Operacion } from './historia.ts';
import { idDeOperacion } from './piezas.ts';

const alPonerla = ({ que, quien, dato, valor }: Operacion): string =>
  que === 'escribe'
    ? `${quien} escribe, y \`${dato}\` pasa a valer ${valor}.`
    : `${quien} lee un ${valor}, que es lo que hay.`;

function contar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'puesta':
      return `Va ahora ${nombreDe(suceso.operacion)}. ${alPonerla(suceso.operacion)}`;
    case 'no-cuadra':
      return `${nombreDe(suceso.operacion)} no puede ir ahora. A ${suceso.operacion.quien} le contestaron ${suceso.operacion.valor}, y en la copia hay un ${suceso.hay}.`;
    case 'ya-se-sabe':
      return `Con ${nombreDe(suceso.operacion)} se llega a algo que ya se ha probado, con las mismas por poner y ${comoEstan(suceso.datos)}. De ahí no se salía.`;
    case 'atras':
      return suceso.sinSalida
        ? `No puede ir ninguna de las que faltan. Se quita ${nombreDe(suceso.operacion)}, y se prueba con otra en su sitio.`
        : `Se quita ${nombreDe(suceso.operacion)}.`;
    case 'hay-orden':
      return suceso.conReloj
        ? 'Están todas. Hay un orden que lo explica, así que la historia es linealizable.'
        : 'Están todas. Hay un orden que lo explica sin mirar el reloj, así que la historia es secuencial.';
    case 'no-hay':
      return `No queda nada por probar, y no vale ningún orden. La historia no es ${suceso.conReloj ? 'linealizable' : 'secuencial'}.`;
    case 'va-detras':
      return `${nombreDe(suceso.operacion)} tiene que esperar a ${nombreDe(suceso.de)}, que acabó antes de que esta empezara.`;
    case 'no-procede':
      return 'Eso ahora no se puede hacer.';
  }
}

export function narrar(suceso: Suceso): Narracion {
  const { cambian } = suceso;
  return {
    texto: contar(suceso),
    piezas:
      cambian === undefined
        ? ['orden']
        : [
            ...cambian.operaciones.map(idDeOperacion),
            ...(cambian.orden ? ['orden'] : []),
            ...(cambian.copia ? ['copia'] : []),
            ...(cambian.cuentas ? ['cuentas'] : []),
          ],
  };
}

export function describir(accion: Accion, { historia, puestas }: Estado): string {
  const cual = accion.tipo === 'pon' ? accion.cual : (puestas.at(-1) ?? -1);
  const operacion = historia[cual];
  if (operacion === undefined) return 'No hay ninguna que mover';
  return accion.tipo === 'pon' ? `Prueba con ${nombreDe(operacion)}` : `Quita ${nombreDe(operacion)}`;
}
