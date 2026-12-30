/** Lo que se puede hacer en la mesa y lo que ocurre al hacerlo. */
import type { IdPieza } from '../../../compartido/identificadores.ts';
import type { Linea } from './tipos.ts';

export type Accion =
  | { readonly tipo: 'paso' }
  /** Acaba de compilar las clases o termina la línea en marcha. */
  | { readonly tipo: 'seguido' }
  /** El lector escribe otra línea debajo de las que hay. */
  | { readonly tipo: 'escribir'; readonly linea: Linea };

interface ConPiezas {
  readonly piezas: readonly IdPieza[];
}

export type Suceso =
  | (ConPiezas & {
      readonly tipo: 'borra';
      readonly clase: string;
      readonly antes: string;
      readonly despues: string;
      /** Nulo si no tenía nada que borrar. */
      readonly porque: string | null;
    })
  | (ConPiezas & {
      readonly tipo: 'puente';
      readonly clase: string;
      readonly por: string;
      readonly pedido: string;
      readonly escrito: string;
      readonly conversiones: readonly string[];
    })
  | (ConPiezas & {
      readonly tipo: 'compila';
      /** La variable con su tipo: de él depende lo que escribe `javac`. */
      readonly variable: string;
      readonly escrita: string;
      readonly instruccion: string;
      readonly alVolver: string | null;
      readonly sinComprobar: boolean;
    })
  | (ConPiezas & {
      readonly tipo: 'no-compila';
      readonly variable: string;
      readonly escrita: string;
      readonly error: string;
    })
  | (ConPiezas & {
      readonly tipo: 'encuentra';
      /** La clase del objeto. */
      readonly objeto: string;
      readonly metodo: string;
      /** Dónde estaba. */
      readonly clase: string;
      readonly esPuente: boolean;
    })
  | (ConPiezas & { readonly tipo: 'no-encuentra'; readonly objeto: string; readonly metodo: string })
  | (ConPiezas & {
      readonly tipo: 'convierte';
      readonly espera: string;
      readonly llega: string;
      readonly sirve: boolean;
      readonly metodo: string;
    })
  | (ConPiezas & {
      readonly tipo: 'guarda';
      readonly clase: string;
      readonly metodo: string;
      readonly valor: string;
      /** La cuenta que lleva la clase hija, y si este método la ha movido. */
      readonly cuenta: { readonly nombre: string; readonly vale: number; readonly sube: boolean } | null;
      /** Lo que prometía el tipo, si se ha guardado otra cosa. */
      readonly prometia: string | null;
    })
  | (ConPiezas & {
      readonly tipo: 'devuelve';
      /** Si ha comparado las dos cajas. */
      readonly compara: boolean;
      readonly metodo: string;
      readonly valor: string;
      /** Si queda por comprobar de qué clase es. */
      readonly queda: boolean;
    })
  | (ConPiezas & {
      readonly tipo: 'comprueba';
      readonly espera: string;
      /** Nulo si ha vuelto un `null`. */
      readonly llega: string | null;
      readonly valor: string;
      readonly sirve: boolean;
    })
  | (ConPiezas & { readonly tipo: 'escribe'; readonly escrita: string })
  | { readonly tipo: 'sin-variable' }
  | { readonly tipo: 'lleno'; readonly maximo: number }
  | { readonly tipo: 'acabado' };
