/** Las escenas de la mesa `lab02/orden`, en el orden en que se recorren. */
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import type { Escenario, Finales } from '#dominio/laboratorios/nucleo/motor.ts';
import { finalDe, finalesAlcanzables, finalesImaginables, mismoFinal } from './modelo.ts';
import type { Accion, Configuracion, Estado, Instruccion, Movimiento, Valores } from './tipos.ts';

export type Escena = Escenario<Configuracion, Estado, Accion>;

const [X, Y] = [0, 1];
const escribir = (variable: number, valor = 1): Instruccion => ({ tipo: 'escribir', variable, valor });
const leer = (registro: string, variable: number): Instruccion => ({ tipo: 'leer', variable, registro });
const intercambiar = (variable: number, valor = 1): Instruccion => ({
  tipo: 'intercambiar',
  variable,
  valor,
  registro: null,
});
const BARRERA: Instruccion = { tipo: 'barrera' };

const avanza = (nucleo: number): Movimiento => ({ tipo: 'ejecutar', nucleo });
const sale = (nucleo: number): Movimiento => ({ tipo: 'vaciar', nucleo });

const EN_X86 = {
  modelo: 'tso',
  variables: ['x', 'y'],
  alFinal: [],
  conCaches: false,
} as const satisfies Partial<Configuracion>;

/** Los finales distintos en los que acaban unas historias. */
function distintos(finales: Finales<Estado>): readonly Valores[] {
  const vistos = new Map<string, Valores>();
  for (const { estado } of finales) {
    const valores = finalDe(estado.configuracion, estado.maquina);
    if (valores !== null) vistos.set(valores.join(), valores);
  }
  return [...vistos.values()];
}

/** Si se puede acabar así, mirando todas las historias. */
const seLlegaA = (finales: Finales<Estado>, buscado: Valores): boolean =>
  distintos(finales).some((valores) => mismoFinal(valores, buscado));

/** Los de una configuración que no es la de la escena, que hay que buscar aparte. */
const cuantosSalenEn = (configuracion: Configuracion): string =>
  numeroEscrito(finalesAlcanzables(configuracion).length);
const cuantos = (finales: Finales<Estado>): string => numeroEscrito(distintos(finales).length);

/** «el único final que solo sale con búferes», o «uno de los tres», contando los que sin ellos no salen. */
function deLosQueSoloSalenConBuferes(finales: Finales<Estado>, configuracion: Configuracion): string {
  const sin = finalesAlcanzables({ ...configuracion, modelo: 'sc' });
  const solo = distintos(finales).filter((uno) => !sin.some((otro) => mismoFinal(uno, otro)));
  return `${solo.length === 1 ? 'el único final que solo sale' : `uno de los ${numeroEscrito(solo.length)} finales que solo salen`} con búferes`;
}

/**
 * Cuántas veces ha salido cada cosa al ejecutar estos programas en un Ryzen 9 8945HS. Las cuentas están en
 * `pruebas/lab02/orden/maquina/resultados.json`, y una prueba comprueba que son estas.
 */
export const VISTO = {
  rondas: 20_000_000,
  dosCeros: 290_751,
  conUnXchg: 3_554,
  loSuyoAntes: 232_065,
} as const;
const EN_LA_MAQUINA = `En ${numeroEscrito(VISTO.rondas / 1_000_000)} millones de rondas en un Ryzen 9 8945HS`;

// ---------------------------------------------------------------------------------------------------
// Las dos banderas

/** Cada núcleo levanta su bandera, con lo que se ponga entre medias, y mira la del otro. */
const dosBanderas = (
  suya: readonly [readonly Instruccion[], readonly Instruccion[]],
): Configuracion['programas'] => [
  [...suya[0], leer('r1', Y)],
  [...suya[1], leer('r2', X)],
];

const SIN_BARRERAS = dosBanderas([[escribir(X)], [escribir(Y)]]);
const DOS_CEROS: Valores = [0, 0];

/** Primero hace todo lo suyo el núcleo 0 y después el 1: lo que cualquiera imagina. */
const UNO_DETRAS_DE_OTRO: readonly Movimiento[] = [
  avanza(0),
  sale(0),
  avanza(0),
  avanza(1),
  sale(1),
  avanza(1),
];
/** Los dos leen antes de que salga nada de los búferes. */
const LEEN_ANTES: readonly Movimiento[] = [avanza(0), avanza(1), avanza(0), avanza(1), sale(0), sale(1)];

const CON_BUFERES: Configuracion = { ...EN_X86, programas: SIN_BARRERAS, guion: UNO_DETRAS_DE_OTRO };
const SIN_BUFERES: Configuracion = { ...CON_BUFERES, modelo: 'sc' };

const losDosVenCero: Escena = {
  id: 'los-dos-ven-cero',
  titulo: 'Dos banderas',
  invitacion:
    'Cada núcleo levanta su bandera y mira la del otro. Decide tú quién avanza y cuándo sale cada escritura de su búfer. Al acabar, empieza otra ronda y busca un final distinto.',
  configuracion: CON_BUFERES,
  comparar: { rotulos: ['Con búferes, como un x86', 'Sin búferes'], configuracion: SIN_BUFERES },
  horizonte: 60,
  fotogramas: [0, 1, 3, 6],
  prediccion: {
    pregunta: '¿Pueden leer un 0 los dos?',
    opciones: ['Sí', 'No: cuando el segundo mira, la bandera del primero ya está arriba'],
    segun: 'todas-las-historias',
    correcta: (finales) => (seLlegaA(finales, DOS_CEROS) ? 0 : 1),
    explicacion: (finales) =>
      `Sí. Basta con que los dos lean antes de que salga nada de los búferes: cada bandera está levantada y solo la ve quien la ha levantado. ${EN_LA_MAQUINA} ha pasado ${numeroEscrito(VISTO.dosCeros)} veces. Con búferes se llega a ${cuantos(finales)} finales. Sin ellos, a ${cuantosSalenEn(SIN_BUFERES)}, porque quien escribe el segundo lee cuando las dos banderas ya están en la memoria.`,
  },
};

const DOS_BARRERAS: Configuracion = {
  ...EN_X86,
  programas: dosBanderas([
    [escribir(X), BARRERA],
    [escribir(Y), BARRERA],
  ]),
  guion: [avanza(0), avanza(1), sale(0), sale(1), avanza(0), avanza(0), avanza(1), avanza(1)],
};

const conUnaBarrera: Escena = {
  id: 'con-una-barrera',
  titulo: 'Las mismas banderas, con una barrera en cada núcleo',
  invitacion:
    'Entre la escritura y la lectura hay ahora un `mfence`. Intenta que un núcleo lea con su escritura todavía en el búfer.',
  configuracion: DOS_BARRERAS,
  comparar: {
    rotulos: ['Con barreras', 'Sin barreras'],
    configuracion: { ...CON_BUFERES, guion: LEEN_ANTES },
  },
  horizonte: 60,
  fotogramas: [0, 2, 4, 8],
  prediccion: {
    pregunta: '¿Qué final deja de salir al poner las barreras?',
    opciones: ['El de los dos unos', 'El de los dos ceros', 'Ninguno: salen los mismos, pero tardan más'],
    segun: 'todas-las-historias',
    correcta: (finales) => {
      if (!seLlegaA(finales, [1, 1])) return 0;
      return seLlegaA(finales, DOS_CEROS) ? 2 : 1;
    },
    explicacion: (finales) =>
      `El de los dos ceros. \`mfence\` no deja pasar a la lectura hasta que el búfer está vacío, así que cuando un núcleo mira, su propia bandera ya la ven todos. Quedan ${cuantos(finales)} finales, los mismos que sin búferes.`,
  },
};

const UN_XCHG: Configuracion = {
  ...EN_X86,
  programas: dosBanderas([[intercambiar(X)], [escribir(Y)]]),
  guion: [avanza(0), avanza(0), avanza(1), sale(1), avanza(1)],
};
const DOS_XCHG: Configuracion = {
  ...UN_XCHG,
  programas: dosBanderas([[intercambiar(X)], [intercambiar(Y)]]),
};

const sbConValla: Escena = {
  id: 'sb-con-valla',
  titulo: 'Proteger solo a uno',
  invitacion:
    '`xchg` escribe y a la vez hace de barrera. Espera a que el búfer esté vacío y va directa a la memoria. Aquí solo la usa el núcleo 0. Busca los dos ceros.',
  configuracion: UN_XCHG,
  comparar: { rotulos: ['`xchg` en uno', '`xchg` en los dos'], configuracion: DOS_XCHG },
  horizonte: 60,
  fotogramas: [0, 1, 2, 5],
  prediccion: {
    pregunta: '¿Pueden leer un 0 los dos, si uno de ellos levanta su bandera con `xchg`?',
    opciones: ['Sí', 'No'],
    segun: 'todas-las-historias',
    correcta: (finales) => (seLlegaA(finales, DOS_CEROS) ? 0 : 1),
    explicacion: (finales) =>
      `Sí. El núcleo 1 deja su escritura en el búfer y lee \`x\` antes que nadie. Después el 0 hace su \`xchg\`, lee \`y\` y encuentra un 0, porque esa escritura sigue en el búfer del otro. ${EN_LA_MAQUINA} ha pasado ${numeroEscrito(VISTO.conUnXchg)} veces. Con \`xchg\` en uno solo se llega a ${cuantos(finales)} finales. Con \`xchg\` en los dos, a ${cuantosSalenEn(DOS_XCHG)}, y los dos ceros no están.`,
  },
};

// ---------------------------------------------------------------------------------------------------
// El aviso y los que miran

const EL_AVISO: Configuracion = {
  ...EN_X86,
  programas: [
    [escribir(X), escribir(Y)],
    [leer('r1', Y), leer('r2', X)],
  ],
  guion: [avanza(0), avanza(0), sale(0), avanza(1), avanza(1), sale(0)],
};

const avisarConUnaBandera: Escena = {
  id: 'avisar-con-una-bandera',
  titulo: 'El dato y el aviso',
  invitacion:
    'El núcleo 0 deja un dato en `x` y avisa en `y`. El 1 mira primero el aviso y después el dato. Vacía el búfer en el peor momento que se te ocurra.',
  configuracion: EL_AVISO,
  horizonte: 60,
  fotogramas: [0, 2, 3, 6],
  prediccion: {
    pregunta: '¿Puede el núcleo 1 ver el aviso y no ver el dato?',
    opciones: ['Sí', 'No'],
    segun: 'todas-las-historias',
    correcta: (finales) => (seLlegaA(finales, [1, 0]) ? 0 : 1),
    explicacion: (finales) =>
      `No, en un x86. El búfer se vacía por orden, y el dato entró antes que el aviso. Cuando el aviso llega a la memoria, el dato ya está. De los ${numeroEscrito(finalesImaginables(EL_AVISO).length)} finales que se pueden imaginar salen ${cuantos(finales)}. En un Arm o en un RISC-V están permitidos los cuatro, porque ahí se pueden cruzar las dos escrituras y también las dos lecturas.`,
  },
};

const DOS_QUE_MIRAN: Configuracion = {
  ...EN_X86,
  programas: [[escribir(X)], [escribir(Y)], [leer('r1', X), leer('r2', Y)], [leer('r3', Y), leer('r4', X)]],
  guion: [avanza(0), avanza(1), sale(0), avanza(2), avanza(2), sale(1), avanza(3), avanza(3)],
};

const cuatro: Escena = {
  id: 'cuatro-que-no-se-ponen-de-acuerdo',
  titulo: 'Dos que escriben y dos que miran',
  invitacion:
    'El núcleo 2 mira `x` y luego `y`. El 3, al revés. Busca que uno vea solo la escritura de `x` y el otro solo la de `y`.',
  configuracion: DOS_QUE_MIRAN,
  horizonte: 60,
  fotogramas: [0, 3, 5, 8],
  prediccion: {
    pregunta: '¿Pueden acabar en desacuerdo sobre cuál de las dos escrituras llegó primero?',
    opciones: ['Sí', 'No'],
    segun: 'todas-las-historias',
    correcta: (finales) => (seLlegaA(finales, [1, 0, 1, 0]) ? 0 : 1),
    explicacion: (finales) =>
      `No, en un x86. Cuando una escritura sale de su búfer la ven a la vez todos los demás, y cada núcleo lee por orden. Si el 2 ve \`x\` y todavía no ve \`y\`, es que \`x\` llegó antes. Para que el 3 viera lo contrario tendría que haber llegado antes \`y\`. De los ${numeroEscrito(finalesImaginables(DOS_QUE_MIRAN).length)} finales que se pueden imaginar, ese es el que falta: salen ${cuantos(finales)}. ${EN_LA_MAQUINA} han aparecido los mismos, y ese no. En un Arm o en un RISC-V está permitido, porque cada uno de los que miran puede cruzar sus dos lecturas.`,
  },
};

// ---------------------------------------------------------------------------------------------------
// Con las cachés a la vista

const A_LA_VISTA: Configuracion = { ...CON_BUFERES, conCaches: true, guion: LEEN_ANTES };

const coherenteYAunAsi: Escena = {
  id: 'coherente-y-aun-asi',
  titulo: 'Las banderas, con las cachés a la vista',
  invitacion:
    'Es el mismo programa, y ahora se ve qué línea tiene cada caché y en qué estado. Busca un momento en el que dos cachés den valores distintos de la misma variable.',
  configuracion: A_LA_VISTA,
  horizonte: 60,
  fotogramas: [0, 2, 4, 6],
  prediccion: {
    pregunta: '¿Pueden leer un 0 los dos, si las cachés son coherentes?',
    opciones: ['Sí', 'No: en cuanto un núcleo escribe, los demás dejan de ver el valor viejo'],
    segun: 'todas-las-historias',
    correcta: (finales) => (seLlegaA(finales, DOS_CEROS) ? 0 : 1),
    explicacion: (finales) =>
      `Sí. Mientras un 1 está en el búfer no ha llegado a ninguna caché, y ninguna sabe que existe. Las copias que hay de esa línea dicen todas 0, y en eso están de acuerdo. La coherencia se ocupa de una escritura cuando sale del búfer. Con las cachés delante se llega a los mismos ${cuantos(finales)} finales que sin ellas.`,
  },
};

// ---------------------------------------------------------------------------------------------------
// La libre

const LO_SUYO_ANTES: Configuracion = {
  ...EN_X86,
  programas: [
    [escribir(X, 1), leer('r1', X), leer('r2', Y)],
    [escribir(Y, 2), escribir(X, 2)],
  ],
  alFinal: [X],
  guion: [avanza(0), sale(0), avanza(0), avanza(0), avanza(1), avanza(1), sale(1), sale(1)],
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Doce huecos en el tablero',
  invitacion:
    'El tablero tiene doce huecos. Consigue todos los que puedas. Después cambia los programas, pon barreras o quita los búferes.',
  configuracion: LO_SUYO_ANTES,
  horizonte: 80,
  fotogramas: [0, 3, 5, 8],
  prediccion: {
    pregunta:
      '¿Puede acabar con `r1 = 1`, `r2 = 0` y `x = 1`, aunque el núcleo 1 escriba en `x` después de escribir en `y`?',
    opciones: ['Sí', 'No'],
    segun: 'todas-las-historias',
    correcta: (finales) => (seLlegaA(finales, [1, 0, 1]) ? 0 : 1),
    explicacion: (finales) =>
      `Sí. El núcleo 0 lee su propio 1 en el búfer y encuentra \`y\` a 0. Luego salen las dos escrituras del otro, y la suya la última. Es ${deLosQueSoloSalenConBuferes(finales, LO_SUYO_ANTES)}. En 2008 Paul Loewenstein dio con este caso, que sale en un Core 2 Duo y que las reglas publicadas por Intel el año anterior no permitían. En la revisión 29 de su manual ya cabe. ${EN_LA_MAQUINA} ha salido ${numeroEscrito(VISTO.loSuyoAntes)} veces.`,
  },
};

export const escenariosDeOrden: readonly [Escena, ...Escena[]] = [
  losDosVenCero,
  conUnaBarrera,
  sbConValla,
  avisarConUnaBandera,
  cuatro,
  coherenteYAunAsi,
  libre,
];
