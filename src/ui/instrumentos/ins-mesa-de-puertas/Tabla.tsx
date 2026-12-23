/** La tabla de verdad, en un papel aparte: una fila por cada combinación, que se rellena al probarla. */
import { entradasDeFila, filasDe } from '#dominio/circuitos/tabla.ts';
import { ENTRADAS_CON_TABLA } from '#dominio/instrumentos/ins-mesa-de-puertas/circuito.ts';
import { cifra } from '#dominio/instrumentos/ins-mesa-de-puertas/textos.ts';
import type { Estado } from '#dominio/instrumentos/ins-mesa-de-puertas/tipos.ts';
import type { Tocable } from './Hilos.tsx';

interface Props {
  readonly estado: Estado;
  readonly pieza: Tocable;
  /** La fila que forman ahora las entradas, o `null` si alguna no es ni 0 ni 1. */
  readonly actual: number | null;
}

export const hayTabla = ({ tablero }: Estado): boolean => tablero.entradas.length <= ENTRADAS_CON_TABLA;

export function Tabla({ estado, pieza, actual }: Props) {
  const { entradas, salidas } = estado.tablero;
  return (
    <div className="puertas__tabla" {...pieza('tabla')}>
      <div className="puertas__cabecera" aria-hidden="true">
        {entradas.map((nombre) => (
          <span key={nombre}>{nombre}</span>
        ))}
        {salidas.map((nombre) => (
          <span key={nombre} data-sale="">
            {nombre}
          </span>
        ))}
      </div>
      {Array.from({ length: filasDe(entradas.length) }, (_, numero) => {
        const apuntada = estado.tabla.find(({ fila }) => fila === numero);
        const bits = entradasDeFila(entradas, numero);
        return (
          <div
            key={numero}
            className="puertas__fila"
            data-actual={actual === numero ? '' : undefined}
            {...pieza(`tabla/fila-${numero}`)}
          >
            {entradas.map((nombre) => (
              <span key={nombre}>{bits[nombre]}</span>
            ))}
            {salidas.map((nombre, lugar) => {
              const leido = apuntada?.salidas[lugar];
              return (
                <b
                  key={nombre}
                  data-sale=""
                  data-floja={leido?.firme === false ? '' : undefined}
                  data-valor={lugar === 0 ? '' : undefined}
                >
                  {leido === undefined ? '\u00a0' : cifra(leido.bit)}
                </b>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
