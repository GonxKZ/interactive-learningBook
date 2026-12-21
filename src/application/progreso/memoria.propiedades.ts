import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { modelo, operacionArbitraria, ordenar } from './_pruebas/marcas.ts';
import { crearAlmacenEnMemoria } from './memoria.ts';

describe('almacén en memoria', () => {
  test.prop([fc.array(operacionArbitraria, { maxLength: 40 })])(
    'tras cualquier serie de operaciones guarda lo mismo que el modelo',
    async (operaciones) => {
      const almacen = crearAlmacenEnMemoria();
      for (const operacion of operaciones) {
        if (operacion.tipo === 'vaciar') await almacen.vaciar();
        else if (operacion.tipo === 'guardar') await almacen.guardar(operacion.marca);
        else await almacen.quitar(operacion.marca.clase, operacion.marca.elemento);
      }
      expect(ordenar(await almacen.todas())).toEqual(modelo(operaciones));
    },
  );
});
