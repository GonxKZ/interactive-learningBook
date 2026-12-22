/**
 * El sitio que hay que guardar para los números de una fórmula. Al mover un símbolo cambian sus cifras, y con el hueco
 * de los valores del principio se movería todo lo que hay detrás.
 */
import type { Ecuacion } from '../ecuacion.ts';
import { inicialesDe, perfilesDe } from './perfil.ts';

export interface Escritura {
  readonly valor: (numero: number) => string;
  readonly resultado: (numero: number) => string;
}

export interface MasLargos {
  readonly valores: Readonly<Record<string, string>>;
  readonly resultado: string;
}

/** Cuántas veces se mueven todos los símbolos a la vez, además de probar las puntas de cada uno. */
const MEZCLAS = 200;
/** Con sus raíces, las mezclas se reparten por igual y no se repiten. */
const PRIMOS = [2, 3, 5, 7, 11, 13, 17, 19];

export const masLargo = (textos: readonly string[]): string =>
  textos.reduce((uno, otro) => (otro.length > uno.length ? otro : uno), '');

/** Lo más largo que se va a escribir de cada símbolo y del resultado. */
export function masLargosDe(
  ecuacion: Pick<Ecuacion, 'simbolos' | 'calcular' | 'ejemplo'>,
  { valor, resultado }: Escritura,
): MasLargos {
  const iniciales = inicialesDe(ecuacion);
  const perfiles = perfilesDe(ecuacion, iniciales);
  const puntas = perfiles.reduce<readonly Readonly<Record<string, number>>[]>(
    (juntas, { id, recorrido }) =>
      juntas.flatMap((una) =>
        [recorrido[0], iniciales[id], recorrido.at(-1)].map((parada) => ({ ...una, [id]: parada ?? 0 })),
      ),
    [{}],
  );
  const mezclas = Array.from({ length: MEZCLAS }, (_, vuelta) =>
    Object.fromEntries(
      perfiles.map(({ id, recorrido }, lugar) => [
        id,
        recorrido[
          Math.floor(((vuelta * Math.sqrt(PRIMOS[lugar % PRIMOS.length] ?? 2)) % 1) * recorrido.length)
        ] ?? 0,
      ]),
    ),
  );
  const resultados = [
    ...perfiles.flatMap((perfil) => perfil.resultados),
    ...[...puntas, ...mezclas].map((valores) => ecuacion.calcular(valores)),
  ];
  return {
    valores: Object.fromEntries(perfiles.map(({ id, recorrido }) => [id, masLargo(recorrido.map(valor))])),
    resultado: masLargo(resultados.map(resultado)),
  };
}
