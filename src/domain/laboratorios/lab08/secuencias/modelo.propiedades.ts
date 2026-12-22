import { test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { trozosEnUso } from '../comun/asignador.ts';
import { formas, operaciones } from './_pruebas/alAzar.ts';
import { cuantosHay, direccionesDe, elementosDe } from './modelo.ts';
import type { Operacion } from './modelo.ts';
import { aplicarPlan, montar, motivoParaNoHacer, planear } from './planes.ts';

interface Fila {
  readonly numeros: readonly number[];
  /** La posición del número apuntado, o `null` si no se ha apuntado ninguno o se ha quitado. */
  readonly apuntado: number | null;
}

/** Lo mismo con una fila corriente. */
function enLaFila({ numeros, apuntado }: Fila, operacion: Operacion): Fila {
  switch (operacion.tipo) {
    case 'anadir':
      return {
        numeros: numeros.concat(
          Array.from({ length: operacion.cuantos }, (_, orden) => operacion.valor + orden),
        ),
        apuntado,
      };
    case 'meter':
    case 'meter-aqui': {
      const donde = operacion.tipo === 'meter' ? operacion.posicion : (apuntado ?? 0);
      return {
        numeros: numeros.toSpliced(donde, 0, operacion.valor),
        apuntado: apuntado !== null && apuntado >= donde ? apuntado + 1 : apuntado,
      };
    }
    case 'quitar': {
      const { posicion } = operacion;
      const seVa = apuntado === posicion;
      return {
        numeros: numeros.toSpliced(posicion, 1),
        apuntado: seVa || apuntado === null ? null : apuntado > posicion ? apuntado - 1 : apuntado,
      };
    }
    case 'apuntar':
      return { numeros, apuntado: operacion.posicion };
    case 'recorrer':
    case 'seguir':
      return { numeros, apuntado };
  }
}

test.prop([formas, operaciones])(
  'guarda lo mismo que una fila corriente y no pierde memoria',
  (forma, todas) => {
    let estado = montar(forma);
    let fila: Fila = { numeros: forma.inicial, apuntado: null };
    for (const operacion of todas) {
      if (motivoParaNoHacer(estado, operacion) !== null) continue;
      const antes = fila;
      const plan = planear(estado, operacion);
      const { puntero: llevaba } = estado.cabecera;
      estado = aplicarPlan(estado, plan);
      fila = enLaFila(fila, operacion);
      expect(elementosDe(estado)).toEqual(fila.numeros);
      expect(cuantosHay(estado)).toBe(fila.numeros.length);

      const { resultado } = plan;
      if (resultado.tipo === 'suma')
        expect(resultado.valor).toBe(fila.numeros.reduce((suma, uno) => suma + uno, 0));
      if (resultado.tipo === 'quitado' && operacion.tipo === 'quitar')
        expect(resultado.valor).toBe(antes.numeros[operacion.posicion]);
      if (resultado.tipo === 'leido' && llevaba?.suerte === 'vale')
        expect(resultado.valor).toBe(fila.numeros[fila.apuntado ?? -1]);

      // El puntero vale justo cuando sigue señalando al número que se apuntó y nadie lo ha movido.
      const { puntero, monton, bloques } = estado.cabecera;
      const donde = direccionesDe(estado)[fila.apuntado ?? -1];
      if (puntero?.suerte === 'vale') expect(puntero.direccion).toBe(donde);
      if (puntero !== null && puntero.suerte !== 'vale' && forma.estrategia === 'lista')
        expect(fila.apuntado).toBeNull();

      const enUso = Object.keys(trozosEnUso(monton)).length;
      expect(enUso).toBe(
        forma.estrategia === 'lista'
          ? fila.numeros.length
          : bloques.filter(({ suerte }) => suerte === 'en-uso').length,
      );
    }
  },
);
