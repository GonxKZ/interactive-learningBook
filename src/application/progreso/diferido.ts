/**
 * Un almacén que se puede usar antes de saber cuál será el de verdad.
 *
 * La interfaz no conoce la infraestructura: un componente importa el almacén diferido y la página, que
 * sí la conoce, lo conecta con el del navegador al arrancar. Lo que se pida antes espera a la conexión.
 */
import type { AlmacenDeProgreso } from './progreso.ts';

export interface AlmacenDiferido {
  readonly almacen: AlmacenDeProgreso;
  /** Solo cuenta la primera conexión. */
  readonly conectar: (real: AlmacenDeProgreso) => void;
  readonly conectado: () => boolean;
}

export function crearAlmacenDiferido(): AlmacenDiferido {
  let conectarCon: (real: AlmacenDeProgreso) => void = () => undefined;
  let conectado = false;
  const real = new Promise<AlmacenDeProgreso>((resolver) => {
    conectarCon = resolver;
  });
  return {
    almacen: {
      todas: async () => (await real).todas(),
      guardar: async (marca) => (await real).guardar(marca),
      quitar: async (clase, elemento) => (await real).quitar(clase, elemento),
      vaciar: async () => (await real).vaciar(),
      completo: async () => (await real).completo(),
    },
    conectar: (almacen) => {
      conectado = true;
      conectarCon(almacen);
    },
    conectado: () => conectado,
  };
}
