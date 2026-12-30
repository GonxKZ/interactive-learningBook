/**
 * Lo que comparten las dos maneras de ejecutar L que se pueden parar en cualquier punto, y cómo se usan para
 * ejecutar un programa de una vez.
 */
import {
  CONDICIONES,
  cargar,
  type Caja,
  type Cuenta,
  type Devuelto,
  type Implementacion,
  type Limites,
} from './anfitrion.ts';
import type { SentenciaLigadura } from './ast.ts';
import { sitioDe, type FalloSituado, type Sitio } from './fallos.ts';
import { simboloDe } from './memoria.ts';
import { prepararComprobado, type ProgramaPreparado } from './preparar.ts';
import type { Valor, ValorClausura } from './valores.ts';

/** El estado de una ejecución: datos planos que cada paso cambia. */
export interface EstadoDeNucleo extends Cuenta {
  readonly globales: Valor[];
  readonly fallo: FalloSituado | null;
}

export interface Contexto {
  readonly preparado: ProgramaPreparado;
  readonly limites: Limites;
}

export interface Nucleo<Estado extends EstadoDeNucleo> {
  readonly nuevo: (caja: Caja) => Estado;
  /** Otro igual que ya no cambia con el primero. */
  readonly copiar: (estado: Estado) => Estado;
  /** Uno listo para otra llamada, con lo que había al terminar de cargar el programa. */
  readonly reponer: (alCargar: Estado) => Estado;
  /** Deja listo el cálculo del valor de una declaración. No cuesta presupuesto. */
  readonly calcular: (estado: Estado, declaracion: SentenciaLigadura) => void;
  /** Deja lista una llamada a una función del programa. Lo que falle aquí se sitúa en su nombre. */
  readonly llamar: (
    estado: Estado,
    contexto: Contexto,
    funcion: ValorClausura,
    argumentos: readonly Valor[],
    sitio: Sitio,
  ) => void;
  /** Si queda algo por hacer. */
  readonly sigue: (estado: Estado) => boolean;
  /** Lo más pequeño que se puede hacer de una vez. Si falla, lo apunta y la ejecución ya no sigue. */
  readonly paso: (estado: Estado, contexto: Contexto) => void;
  /** Lo que ha salido, cuando ya no queda nada por hacer. */
  readonly resultado: (estado: Estado) => Valor;
}

/** Una función del nivel superior como valor. No captura nada: las variables globales no hace falta llevarlas. */
export const funcionGlobal = ({
  id,
  nombre,
}: {
  readonly id: number;
  readonly nombre: string;
}): ValorClausura => ({
  clase: 'clausura',
  funcion: id,
  nombre,
  celdas: [],
});

/** Ejecuta programas enteros dando un paso detrás de otro. */
export const implementacionDe =
  <Estado extends EstadoDeNucleo>(nucleo: Nucleo<Estado>): Implementacion =>
  (comprobado, { caja, limites } = CONDICIONES) => {
    const contexto = { preparado: prepararComprobado(comprobado), limites };
    let alCargar = nucleo.nuevo(caja);
    const acabar = (estado: Estado): Devuelto => {
      while (nucleo.sigue(estado)) nucleo.paso(estado, contexto);
      const { salida, fallo, gastado } = estado;
      return { valor: fallo === null ? nucleo.resultado(estado) : null, salida, fallo, gastado };
    };
    return cargar(comprobado, {
      declarar: (declaracion) => {
        const estado = nucleo.reponer(alCargar);
        const { ranura } = simboloDe(comprobado, declaracion.id);
        if (declaracion.clase !== 'ligadura') {
          estado.globales[ranura] = funcionGlobal(declaracion);
          return { salida: [], fallo: null, gastado: 0 };
        }
        nucleo.calcular(estado, declaracion);
        const { valor, ...resultado } = acabar(estado);
        estado.globales[ranura] = valor;
        alCargar = estado;
        return resultado;
      },
      llamar: (funcion, argumentos) => {
        const estado = nucleo.reponer(alCargar);
        const sitio = sitioDe(funcion.tramoNombre.inicio);
        nucleo.llamar(estado, contexto, funcionGlobal(funcion), argumentos, sitio);
        return acabar(estado);
      },
    });
  };
