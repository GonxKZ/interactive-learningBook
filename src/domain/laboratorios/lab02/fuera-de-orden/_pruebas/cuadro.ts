/** Ayudas de las pruebas de la mesa `fuera-de-orden`: correr un programa y escribir su cuadro. */
import { NUCLEO_PEQUENO } from '../configuraciones.ts';
import { motorDeNucleo } from '../motor.ts';
import type { ConfiguracionDeNucleo, EstadoDeNucleo } from '../tipos.ts';

export function configurar(
  programa: string | readonly string[],
  cambios: Partial<ConfiguracionDeNucleo> = {},
): ConfiguracionDeNucleo {
  return {
    ...NUCLEO_PEQUENO,
    programa: typeof programa === 'string' ? programa : programa.join('\n'),
    ...cambios,
  };
}

export function avanzar(configuracion: ConfiguracionDeNucleo, ciclos: number): EstadoDeNucleo {
  let estado = motorDeNucleo.iniciar(configuracion);
  for (let ciclo = 0; ciclo < ciclos && motorDeNucleo.siguiente(estado) !== null; ciclo += 1)
    estado = motorDeNucleo.reducir(estado, { tipo: 'ciclo' }).estado;
  return estado;
}

export const correr = (
  programa: string | readonly string[],
  cambios: Partial<ConfiguracionDeNucleo> = {},
): EstadoDeNucleo => avanzar(configurar(programa, cambios), 5000);

/**
 * Una fila por instrucción que ha salido, con un hueco de margen por cada ciclo que tardó en entrar: `F`,
 * `D` al renombrarse, `-` mientras espera, `E` al ejecutarse, `R` al dejar su resultado en el búfer, `-` si
 * espera su turno y `W` al retirarse; `x` si se tiró. Es la forma en que lo dibuja Mutlu.
 */
export function cuadro({ salidas }: Pick<EstadoDeNucleo, 'salidas'>): readonly string[] {
  return salidas
    .toSorted((a, b) => a.id - b.id)
    .map(({ buscada, renombrada, empieza, acaba, sale, como }) =>
      Array.from({ length: sale }, (_, posicion) => {
        const ciclo = posicion + 1;
        if (ciclo < buscada) return '.';
        if (ciclo === sale) return como.startsWith('tirada') ? 'x' : 'W';
        if (ciclo === buscada) return 'F';
        if (ciclo === renombrada) return 'D';
        if (empieza !== null && acaba !== null && ciclo >= empieza && ciclo <= acaba) return 'E';
        return acaba !== null && ciclo === acaba + 1 ? 'R' : '-';
      }).join(' '),
    );
}
