import { LECTURA_INICIAL, seguirLectura } from './lectura-actual.ts';
import type { CanalDeLectura, LecturaActual, SucesoDeLectura } from './lectura-actual.ts';

/** Sucesos que pueden salir de un solo envío. Más quiere decir que unos oyentes se contestan sin fin. */
const ENCADENADOS = 100;

/**
 * Reparte los sucesos de lectura entre todos los que escuchan.
 *
 * Un suceso enviado mientras se reparte otro espera su turno, así que todos los oyentes ven la misma
 * historia en el mismo orden. Si uno falla, los demás se enteran igual: el error se entrega a `alFallar`
 * y no a quien envió el suceso, que no tiene la culpa ni puede arreglarlo.
 */
export function crearCanal(
  alFallar: (error: unknown) => void,
  /** Si viene de fuera, como lo guardado en el dispositivo, se comprueba antes con `esLecturaActual`. */
  inicial: LecturaActual = LECTURA_INICIAL,
): CanalDeLectura {
  const oyentes = new Set<(lectura: LecturaActual, suceso: SucesoDeLectura) => void>();
  let pendientes: SucesoDeLectura[] = [];
  let lectura = inicial;
  let repartiendo = false;

  function intentar(accion: () => void): void {
    try {
      accion();
    } catch (error) {
      alFallar(error);
    }
  }

  function repartir(suceso: SucesoDeLectura): void {
    lectura = seguirLectura(lectura, suceso);
    for (const oyente of [...oyentes]) {
      // Otro oyente puede haberlo dado de baja durante este mismo reparto.
      if (oyentes.has(oyente)) {
        intentar(() => {
          oyente(lectura, suceso);
        });
      }
    }
  }

  return {
    actual: () => lectura,
    enviar: (suceso) => {
      pendientes.push(suceso);
      if (repartiendo) return;
      repartiendo = true;
      let repartidos = 0;
      // Si `alFallar` lanza, el error sale de aquí, pero el canal no puede quedarse repartiendo para siempre.
      try {
        for (let turno = pendientes.shift(); turno !== undefined; turno = pendientes.shift()) {
          const actual = turno;
          intentar(() => {
            repartidos += 1;
            if (repartidos > ENCADENADOS) {
              pendientes = [];
              throw new Error(`Los oyentes del canal de lectura se contestan sin fin con «${actual.tipo}»`);
            }
            repartir(actual);
          });
        }
      } finally {
        repartiendo = false;
      }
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
