/** Lo que se lee en cada paso. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Cambio, Edicion, IdExpresion, Suceso } from './estado.ts';
import { EXPRESIONES } from './expresiones.ts';
import { buscar } from './ordenes.ts';

export const EDICIONES: Readonly<Record<Edicion, string>> = { cpp14: 'C++14', cpp17: 'C++17' };

export const idDeEvaluacion = (id: string): IdPieza => `linea/${id}`;
export const idDeVariable = (nombre: string): IdPieza => `variable-${nombre}`;

const enLista = (textos: readonly string[]): string =>
  textos.length < 2 ? textos.join('') : `${textos.slice(0, -1).join(', ')} y ${textos.at(-1) ?? ''}`;

export const enMinuscula = (texto: string): string => `${texto.charAt(0).toLowerCase()}${texto.slice(1)}`;

const nombreDe = (expresion: IdExpresion, id: string): string =>
  enMinuscula(buscar({ expresion }, id)?.nombre ?? id);

const contarCambio = (expresion: IdExpresion, { variable, antes, despues }: Cambio): string =>
  EXPRESIONES[expresion].variables[variable]?.cuenta(antes, despues) ?? '';

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'evaluada': {
      const { expresion, cual, valor, cambios, salida } = suceso;
      const una = buscar({ expresion }, cual);
      const da = valor === null ? '' : ` Da ${valor}.`;
      const cambia =
        cambios.length === 0
          ? ''
          : ` Ahora ${enLista(cambios.map((cambio) => contarCambio(expresion, cambio)))}.`;
      const fin = salida === null ? '' : ` Sale «${salida}».`;
      return {
        texto: `${una?.accion ?? cual}.${da}${cambia}${fin}`,
        categoria: 'norma',
        // También las que la esperaban, que ahora quizá puedan ir.
        piezas: [
          'linea',
          ...EXPRESIONES[expresion].evaluaciones.map(({ id }) => idDeEvaluacion(id)),
          ...cambios.map(({ variable }) => idDeVariable(variable)),
          'salida',
        ],
      };
    }
    case 'espera': {
      const { expresion, cual, a } = suceso;
      return {
        texto: `Eso todavía no puede ir. Antes hay que ${enLista(a.map((id) => nombreDe(expresion, id)))}.`,
        categoria: 'norma',
        piezas: [idDeEvaluacion(cual), ...a.map(idDeEvaluacion)],
      };
    }
    case 'ya-hecha':
      return {
        texto: 'Eso ya está evaluado, y cada trozo se evalúa una sola vez.',
        piezas: [idDeEvaluacion(suceso.cual)],
      };
    case 'acabada':
      return { texto: 'La línea ya ha acabado. Vuelve atrás y elige otro orden.' };
    case 'no-esta':
      return { texto: 'Eso no está en esta línea.' };
  }
}
