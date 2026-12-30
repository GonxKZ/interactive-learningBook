/**
 * Almacén que solo vive mientras la página está abierta. Es el respaldo cuando el navegador no deja
 * guardar nada y sirve en las pruebas de quien use el progreso.
 */
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import type { AlmacenDeProgreso, ClaseDeMarca, Marca } from './progreso.ts';

const clave = (clase: ClaseDeMarca, elemento: Elemento): string => JSON.stringify([clase, elemento]);

export function crearAlmacenEnMemoria(iniciales: readonly Marca[] = []): AlmacenDeProgreso {
  const marcas = new Map(iniciales.map((marca) => [clave(marca.clase, marca.elemento), marca]));
  return {
    todas: () => Promise.resolve([...marcas.values()]),
    guardar: (marca) => {
      marcas.set(clave(marca.clase, marca.elemento), marca);
      return Promise.resolve();
    },
    quitar: (clase, elemento) => {
      marcas.delete(clave(clase, elemento));
      return Promise.resolve();
    },
    vaciar: () => {
      marcas.clear();
      return Promise.resolve();
    },
    completo: () => Promise.resolve(true),
  };
}
