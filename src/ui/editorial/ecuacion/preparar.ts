/**
 * Busca una fórmula en el libro y comprueba que se puede tocar entera. Lo usan la página al dibujarla y la orden que
 * revisa el contenido sin construir el sitio: las dos dicen lo mismo.
 */
import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';
import { esperado } from '../alcance.ts';
import type { Alcance } from '../alcance.ts';
import { dibujarFormula, RESULTADO } from './formula.ts';
import type { FormulaDibujada } from './formula.ts';

export interface EcuacionPreparada {
  readonly ecuacion: Ecuacion;
  readonly dibujada: FormulaDibujada;
}

/** La fórmula con ese nombre, ya dibujada. `null` si no hay ninguna. */
export function prepararEcuacion(alcance: Alcance, id: string): EcuacionPreparada | null {
  const anotar = (problema: string, que: string): void => {
    alcance.anotar({ componente: 'Ecuacion', atributo: 'id', valor: id, problema, esperado: que });
  };
  const ecuaciones = [...alcance.libro.contenido.ecuaciones.values()];
  const ecuacion = ecuaciones.find((una) => una.id === id);
  if (ecuacion === undefined) {
    anotar(
      `no hay ninguna fórmula «${id}»`,
      esperado(
        'el nombre de un archivo de contenido/ecuaciones/',
        id,
        ecuaciones.map((una) => una.id),
      ),
    );
    return null;
  }
  const dibujada = dibujarFormula(ecuacion);
  if (dibujada.faltan.length > 0) {
    const cuales = dibujada.faltan.map((falta) =>
      falta === RESULTADO ? 'el resultado' : `el símbolo «${falta}»`,
    );
    anotar(
      `su fórmula no lleva ${cuales.join(', ')}`,
      'Se esperaba el mismo `tex` en el símbolo y en la fórmula.',
    );
  }
  return { ecuacion, dibujada };
}
