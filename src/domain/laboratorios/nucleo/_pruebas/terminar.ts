import type { Motor } from '../motor.ts';

/** Más pasos de los que da ninguna de las historias que se prueban. */
const DEMASIADOS = 2000;

/** Da los pasos que el motor daría solo, hasta el final. Si no acaba, está roto, y la prueba lo dice en vez de colgarse. */
export function terminar<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  desde: Estado,
  alPasar: (accion: Accion, antes: Estado) => void = () => undefined,
): Estado {
  let estado = desde;
  for (let pasos = 0; pasos < DEMASIADOS; pasos += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) return estado;
    alPasar(accion, estado);
    ({ estado } = motor.reducir(estado, accion));
  }
  throw new Error(`El motor «${motor.id}» lleva ${DEMASIADOS} pasos y no acaba`);
}
