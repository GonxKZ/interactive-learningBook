import { LECTURA_INICIAL, seguirLectura } from './lectura-actual.ts';
import type { CanalDeLectura, LecturaActual, SucesoDeLectura } from './lectura-actual.ts';

/**
 * Reparte los sucesos de lectura entre todos los que escuchan.
 *
 * Un suceso enviado mientras se reparte otro espera su turno, así que todos los oyentes ven la misma
 * historia en el mismo orden. Si uno falla, los demás se enteran igual y el error sale al final.
 */
export function crearCanal(inicial: LecturaActual = LECTURA_INICIAL): CanalDeLectura {
  const oyentes = new Set<(lectura: LecturaActual, suceso: SucesoDeLectura) => void>();
  const pendientes: SucesoDeLectura[] = [];
  let lectura = inicial;
  let repartiendo = false;

  function repartir(): readonly unknown[] {
    const errores: unknown[] = [];
    for (let suceso = pendientes.shift(); suceso !== undefined; suceso = pendientes.shift()) {
      lectura = seguirLectura(lectura, suceso);
      for (const oyente of [...oyentes]) {
        // Otro oyente puede haberlo dado de baja durante este mismo reparto.
        if (!oyentes.has(oyente)) continue;
        try {
          oyente(lectura, suceso);
        } catch (error) {
          errores.push(error);
        }
      }
    }
    return errores;
  }

  return {
    actual: () => lectura,
    enviar: (suceso) => {
      pendientes.push(suceso);
      if (repartiendo) return;
      repartiendo = true;
      const errores = repartir();
      repartiendo = false;
      if (errores.length > 0) throw new AggregateError(errores, 'Han fallado oyentes del canal de lectura');
    },
    escuchar: (oyente) => {
      // Cada alta es independiente: registrar dos veces la misma función son dos oyentes.
      const propio: typeof oyente = (actual, suceso) => {
        oyente(actual, suceso);
      };
      oyentes.add(propio);
      return () => {
        oyentes.delete(propio);
      };
    },
  };
}
