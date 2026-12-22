/**
 * Los programas del instrumento. Ya están renombrados: cada instrucción dice de qué otras necesita el
 * resultado, y los registros solo aparecen en el texto que se lee.
 */
export type Clase = 'suma' | 'multiplicacion' | 'lectura';

export interface Instruccion {
  /** Como se escribe en ensamblador, con la sintaxis de Intel. */
  readonly texto: string;
  readonly clase: Clase;
  /** Lugares, en el programa, de las instrucciones de las que usa el resultado. */
  readonly usa: readonly number[];
  /** Ciclos desde que empieza hasta que su resultado se puede usar. */
  readonly tarda: number;
}

const ACUMULADORES = ['rax', 'rcx', 'rdx', 'r8', 'r9', 'r10', 'r11', 'rbx'] as const;

/** Tantas sumas repartidas por turno entre varias cadenas. Cada una usa el resultado de la anterior de la suya. */
export const cadenasDeSumas = (cadenas: number, sumas: number): readonly Instruccion[] =>
  Array.from({ length: sumas }, (_, i) => ({
    texto: `add ${ACUMULADORES[i % cadenas] ?? 'rax'}, rsi`,
    clase: 'suma',
    usa: i < cadenas ? [] : [i - cadenas],
    tarda: 1,
  }));

const lecturaLenta = (registro: string, tarda: number): Instruccion => ({
  texto: `mov ${registro}, [${registro}]`,
  clase: 'lectura',
  usa: [],
  tarda,
});

/** Dos lecturas lentas que no se deben nada, con sumas sueltas en medio. */
export const dosLecturas = (entreMedias: number, tarda: number): readonly Instruccion[] => [
  lecturaLenta('rdi', tarda),
  ...Array.from({ length: entreMedias }, (): Instruccion => ({
    texto: 'lea r8, [r9 + 1]',
    clase: 'suma',
    usa: [],
    tarda: 1,
  })),
  lecturaLenta('rsi', tarda),
];
