/** Lo que se puede hacer en la mesa y lo que ocurre al hacerlo. */
import type { IdPieza } from '../../../compartido/identificadores.ts';
import type { Queja } from './reglas.ts';
import type { Configuracion, Lenguaje, NombreDeTipo, Peticion } from './tipos.ts';

export type Accion =
  /** Un lenguaje pasa al momento siguiente. */
  | { readonly tipo: 'paso' }
  /** Todos los que puedan acaban el momento que toca. */
  | { readonly tipo: 'momento' }
  /** El lector cambia lo que pide la función: hay que compilarla otra vez. */
  | { readonly tipo: 'pedir'; readonly pide: Peticion }
  /** El lector la usa con otra cosa: lo que se compiló sin usarla sigue valiendo. */
  | { readonly tipo: 'usar'; readonly con: NombreDeTipo; readonly empatan: boolean };

interface EnUnaFranja {
  readonly lenguaje: Lenguaje;
  readonly configuracion: Configuracion;
  /** Si ya se había quejado antes y ha seguido adelante. */
  readonly yaSeQuejo: boolean;
  readonly piezas: readonly IdPieza[];
}

export type Suceso =
  | { readonly tipo: 'escribe'; readonly pide: Peticion; readonly piezas: readonly IdPieza[] }
  | (EnUnaFranja & { readonly tipo: 'compila' | 'usa' })
  | (EnUnaFranja & { readonly tipo: 'ejecuta'; readonly salida: readonly number[] })
  | (EnUnaFranja & { readonly tipo: 'se-queja'; readonly queja: Queja })
  | { readonly tipo: 'pide'; readonly pide: Peticion; readonly piezas: readonly IdPieza[] }
  | {
      readonly tipo: 'cambia-el-uso';
      readonly con: NombreDeTipo;
      readonly empatan: boolean;
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'igual' }
  | { readonly tipo: 'acabado' };
