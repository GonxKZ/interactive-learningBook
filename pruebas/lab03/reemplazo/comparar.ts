/**
 * Una comparación entre la referencia y el motor: qué se le pide a la mesa y qué tiene que salir.
 * La escribe `referencia.py`, una por línea y con los campos separados por «|».
 */
import { z } from 'zod';
import {
  configurar,
  motorDeReemplazo,
  POLITICAS,
  type ConfiguracionDeReemplazo,
  type Pagina,
} from '#dominio/laboratorios/lab03/reemplazo/motor.ts';

const entero = z.string().regex(/^\d+$/u).transform(Number);

const linea = z.tuple([
  z.enum(POLITICAS),
  entero,
  entero,
  entero,
  entero,
  z.string(),
  z.string(),
  z.string(),
  entero,
  z.string(),
  z.enum(['', 'empeora']),
]);

interface Comparacion {
  readonly configuracion: ConfiguracionDeReemplazo;
  /** Resultados, páginas expulsadas, escrituras en el disco y páginas que quedan en memoria. */
  readonly esperado: string;
  readonly empeora: boolean;
}

function leer(texto: string): Comparacion {
  const [
    politica,
    marcos,
    ventana,
    turno,
    admitidos,
    programas,
    resultados,
    expulsadas,
    escrituras,
    memoria,
    empeora,
  ] = linea.parse(texto.split('|'));
  return {
    configuracion: configurar({
      politica,
      marcos,
      ventana,
      turno,
      admitidos,
      detalle: 'peticiones',
      programas: programas.split(';').map((programa) => {
        const [proceso = '', peticiones = ''] = programa.split(':');
        return {
          proceso,
          peticiones: peticiones
            .split(',')
            .map((una) => ({ pagina: Number.parseInt(una, 10), escritura: una.endsWith('w') })),
        };
      }),
    }),
    esperado: [resultados, expulsadas, escrituras, memoria].join('|'),
    empeora: empeora === 'empeora',
  };
}

const nombres = (paginas: readonly Pagina[]): string =>
  paginas.map(({ proceso, pagina }) => `${proceso}${pagina}`).join(',');

function correr(configuracion: ConfiguracionDeReemplazo): string {
  const { iniciar, siguiente, reducir } = motorDeReemplazo;
  let estado = iniciar(configuracion);
  for (let accion = siguiente(estado); accion !== null; accion = siguiente(estado)) {
    estado = reducir(estado, accion).estado;
  }
  const enMemoria = estado.marcos
    .flatMap((marco) => (marco === null ? [] : [marco]))
    .sort((una, otra) => una.proceso.localeCompare(otra.proceso) || una.pagina - otra.pagina);
  return [
    estado.atendidas.map(({ resultado }) => (resultado === 'fallo' ? 'F' : 'A')).join(''),
    nombres(estado.atendidas.flatMap(({ expulsada }) => (expulsada === null ? [] : [expulsada]))),
    estado.cuentas.escriturasEnDisco,
    nombres(enMemoria),
  ].join('|');
}

/** Lo que dice la referencia y lo que hace el motor con lo mismo. */
export function comparar(texto: string): {
  readonly esperado: string;
  readonly obtenido: string;
  readonly empeora: boolean;
} {
  const { configuracion, esperado, empeora } = leer(texto);
  return { esperado, obtenido: correr(configuracion), empeora };
}
