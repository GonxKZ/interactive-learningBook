/** Los datos de la mesa `prediccion`: la tira de saltos, el predictor que apuesta y sus memorias. */
import type { ErrorDeEnsamblado } from '../comun/riscv/ensamblador.ts';
import type { ValorInicial } from '../comun/riscv/maquina.ts';

export const PREDICTORES = [
  'no-se-toma',
  'se-toma',
  'hacia-atras',
  'un-bit',
  'dos-bits',
  'gshare',
  'tage',
] as const;
export type TipoDePredictor = (typeof PREDICTORES)[number];

export interface ConfiguracionDelPredictor {
  readonly tipo: TipoDePredictor;
  /** Cuántos contadores tiene la tabla. Se redondea hacia abajo a una potencia de dos. */
  readonly contadores: number;
  /** Los resultados que recuerda gshare, de 0 a 32. */
  readonly bitsDeHistoria: number;
  /** Las tablas con etiqueta de TAGE: cuántos resultados mira cada una, de menos a más. */
  readonly historias: readonly number[];
  readonly entradasPorTabla: number;
  readonly bitsDeEtiqueta: number;
  /** Direcciones que caben en la pila de vuelta. Con 0 no hay pila. */
  readonly pila: number;
  /** Lo que vale cada contador al empezar: 1 si no se dice. */
  readonly empiezanEn?: number;
}

/** De dónde salen los saltos. */
export type Tira =
  | {
      readonly tipo: 'programa';
      readonly programa: string;
      readonly datos?: readonly number[];
      readonly registros?: readonly ValorInicial[];
    }
  /** Una fila por salto, con una S cada vez que se toma y una N cada vez que no. Se turnan. */
  | { readonly tipo: 'escrita'; readonly filas: string; readonly repeticiones: number }
  /** Los decide quien mira, de uno en uno. */
  | { readonly tipo: 'lector' };

export interface ConfiguracionDePrediccion {
  readonly tira: Tira;
  readonly predictor: ConfiguracionDelPredictor;
  /** Lo que cuesta equivocarse. */
  readonly ciclosPorFallo: number;
  /** Cada paso es un salto entero. Si no se dice, un paso es la apuesta y el siguiente, el resultado. */
  readonly deSaltoEnSalto?: boolean;
}

/**
 * `condicional` puede tomarse o no. Los demás se toman siempre. `llamada` y `llamada-indirecta` guardan la
 * dirección de vuelta. El destino de `llamada` va escrito en el programa, y el de `llamada-indirecta`, `vuelta`
 * e `indirecto` está en un registro.
 */
export type ClaseDeSalto = 'condicional' | 'llamada' | 'llamada-indirecta' | 'vuelta' | 'indirecto';

/** Una instrucción de salto del programa. */
export interface Sitio {
  readonly pc: number;
  readonly clase: ClaseDeSalto;
  readonly texto: string;
}

/** Una de las veces que se ejecuta un salto. */
export interface Salto {
  /** Su lugar en la lista de sitios. */
  readonly sitio: number;
  readonly tomado: boolean;
  /** Adónde va si se toma. */
  readonly destino: number;
}

export interface EntradaConEtiqueta {
  readonly etiqueta: number;
  /** De 0 a 7: desde 4 dice que se toma. */
  readonly contador: number;
  /** De 0 a 3: cuánto ha servido hasta ahora. */
  readonly utilidad: number;
}

/** Todo lo que recuerda el predictor. */
export interface Recuerdos {
  /** Los contadores en páginas de 64, para cambiar uno sin copiarlos todos. */
  readonly contadores: readonly (readonly number[])[];
  /** Los últimos 32 resultados: el bit 0 es el más reciente. */
  readonly historia: number;
  readonly tablas: readonly (readonly (EntradaConEtiqueta | null)[])[];
  /** La dirección de arriba es la última de la lista. */
  readonly pila: readonly number[];
  /** Adónde fue la última vez cada salto cuyo destino está en un registro. */
  readonly destinos: readonly { readonly pc: number; readonly destino: number }[];
}

/** Lo que ha dicho una tabla cuando se le ha preguntado. La tabla 0 es la de contadores sin etiqueta. */
export interface Lectura {
  readonly tabla: number;
  readonly entrada: number;
  /** La etiqueta que se busca; `null` en la tabla 0, que no lleva. */
  readonly etiqueta: number | null;
  /** `null` si la entrada es de otro salto o está vacía. */
  readonly contador: number | null;
}

export interface Apuesta {
  readonly tomado: boolean;
  /** `null` si nadie sabe adónde irá. */
  readonly destino: number | null;
  readonly quien: 'regla' | 'tabla' | 'pila' | 'ultimo-destino' | 'nadie';
  readonly lecturas: readonly Lectura[];
  /** La lectura que decide y la que habría decidido sin ella. */
  readonly decide: Lectura | null;
  readonly suplente: Lectura | null;
}

export interface Cambio {
  readonly tabla: number;
  readonly entrada: number;
  readonly antes: number;
  readonly despues: number;
}

/** Lo que aprende el predictor cuando sabe el resultado. */
export interface Aprendizaje {
  readonly contador: Cambio | null;
  readonly utilidad: Cambio | null;
  /** La entrada que TAGE estrena después de un fallo. */
  readonly estrena: (Lectura & { readonly habia: boolean }) | null;
  /** Las tablas donde no había sitio y cuya entrada pierde un punto de utilidad. */
  readonly sinSitio: readonly number[];
}

/** Lo que se sabe de un salto que ya ha pasado. */
export interface Resuelto {
  readonly apostado: boolean;
  readonly acierto: boolean;
  /** La tabla que decidió, o `null` si no fue una tabla. */
  readonly tabla: number | null;
}

export interface CuentaDeSitio {
  readonly veces: number;
  readonly tomadas: number;
  readonly fallos: number;
}

export interface EstadoDePrediccion {
  readonly configuracion: ConfiguracionDePrediccion;
  /** La configuración del predictor con los tamaños que se pueden construir. */
  readonly predictor: ConfiguracionDelPredictor;
  readonly errores: readonly ErrorDeEnsamblado[];
  /** El programa seguía saltando cuando se ha dejado de grabar. */
  readonly cortada: boolean;
  readonly sitios: readonly Sitio[];
  readonly tira: readonly Salto[];
  readonly recuerdos: Recuerdos;
  readonly apuesta: Apuesta | null;
  readonly aprendido: Aprendizaje | null;
  /** Uno por cada salto de la tira que ya ha pasado; `null` en las llamadas, que no se apuestan. */
  readonly resueltos: readonly (Resuelto | null)[];
  readonly cuentas: readonly CuentaDeSitio[];
}

export type AccionDePrediccion =
  | { readonly tipo: 'apostar' }
  | { readonly tipo: 'resolver' }
  | { readonly tipo: 'salto' }
  | { readonly tipo: 'varios'; readonly cuantos: number }
  /** El lector decide el siguiente resultado de su salto, haya visto la apuesta o no. */
  | { readonly tipo: 'decidir'; readonly tomado: boolean };

interface ConPiezas {
  readonly piezas: readonly string[];
}

export type SucesoDePrediccion = ConPiezas &
  (
    | {
        readonly tipo: 'apuesta';
        readonly sitio: Sitio;
        readonly apuesta: Apuesta;
        readonly predictor: ConfiguracionDelPredictor;
        readonly historia: number;
      }
    | {
        readonly tipo: 'resultado';
        readonly sitio: Sitio;
        readonly salto: Salto;
        readonly apuesta: Apuesta;
        readonly acierto: boolean;
        readonly ciclos: number;
        readonly aprendido: Aprendizaje;
      }
    | {
        readonly tipo: 'estrena';
        readonly entrada: Lectura;
        readonly habia: boolean;
        readonly historia: number;
      }
    | { readonly tipo: 'sin-sitio'; readonly tablas: readonly number[] }
    | {
        readonly tipo: 'llamada';
        readonly sitio: Sitio;
        readonly vuelta: number;
        readonly pila: number;
        /** La dirección que se ha perdido porque la pila estaba llena. */
        readonly perdida: number | null;
      }
    | { readonly tipo: 'lote'; readonly saltos: number; readonly fallos: number }
    | { readonly tipo: 'fin'; readonly apostados: number; readonly fallos: number; readonly cortada: boolean }
    | { readonly tipo: 'ya-termino' }
    | { readonly tipo: 'no-decides' }
    | { readonly tipo: 'decides-tu' }
    | { readonly tipo: 'ya-esta-la-apuesta' }
    | { readonly tipo: 'con-errores'; readonly linea: number; readonly mensaje: string }
  );
