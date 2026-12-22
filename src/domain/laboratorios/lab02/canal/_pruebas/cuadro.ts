/** Ayudas de las pruebas de la mesa `canal`: correr un programa y escribir su cuadro como en los libros. */
import { motorDeCanal } from '../motor.ts';
import { CAUCE_CLASICO } from '../tipos.ts';
import type { ConfiguracionDeCanal, EstadoDeCanal } from '../tipos.ts';

export function configurar(
  programa: string | readonly string[],
  cambios: Partial<ConfiguracionDeCanal> = {},
): ConfiguracionDeCanal {
  return {
    ...CAUCE_CLASICO,
    programa: typeof programa === 'string' ? programa : programa.join('\n'),
    ...cambios,
  };
}

export function avanzar(configuracion: ConfiguracionDeCanal, ciclos: number): EstadoDeCanal {
  let estado = motorDeCanal.iniciar(configuracion);
  for (let ciclo = 0; ciclo < ciclos && motorDeCanal.siguiente(estado) !== null; ciclo += 1)
    estado = motorDeCanal.reducir(estado, { tipo: 'ciclo' }).estado;
  return estado;
}

export const correr = (
  programa: string | readonly string[],
  cambios: Partial<ConfiguracionDeCanal> = {},
): EstadoDeCanal => avanzar(configurar(programa, cambios), 2000);

/**
 * Una fila por instrucción que entró, con dos caracteres de margen por cada ciclo que tardó en entrar:
 * `F D X M W`, y `x` donde se anuló. Es la forma en que los libros dibujan el cuadro.
 */
export function cuadro({ filas }: Pick<EstadoDeCanal, 'filas'>): readonly string[] {
  const letras = { if: 'F', id: 'D', ex: 'X', mem: 'M', wb: 'W' } as const;
  return filas.map(({ entro, etapas, salida }) =>
    [
      ...Array.from({ length: entro - 1 }, () => '.'),
      ...etapas.map((etapa) => letras[etapa]),
      ...(salida === 'anulada-por-salto' || salida === 'anulada-por-fallo' ? ['x'] : []),
    ].join(' '),
  );
}
