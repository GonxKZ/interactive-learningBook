/**
 * Lo que se puede ver ocurrir en la lámina.
 *
 * `contar` hace la cuenta con dos números cualesquiera y va apuntando lo que se dice y cómo queda todo: la hoja de
 * papel, la burbuja y los sitios de la memoria. De ella salen la cuenta con los números que ponga quien lee y los casos
 * en los que solo cambian los números. En los demás lo que cambia es el programa, y van escritos estado a estado.
 */
import type { Contado, Contar, PasoContado } from '#dominio/montaje/contrato.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';

/** Una fila de la hoja de cuentas. Mientras no se ha dividido, tiene solo los dos números. */
export interface Fila {
  readonly primero: number;
  readonly segundo: number;
  readonly division?: Division | 'no se puede';
}

interface Division {
  readonly cabe: number;
  readonly sobra: number;
}

/** Un número guardado en un sitio de la memoria, y la ficha que lo lleva: así se la ve pasar de un sitio a otro. */
export interface Guardado {
  readonly vale: number;
  readonly ficha: string;
}

export interface Memoria {
  readonly a?: Guardado;
  readonly b?: Guardado;
  /** Solo hay sitio para él mientras se está dentro del bucle. Con `null`, el sitio está y aún no se ha escrito nada. */
  readonly resto?: Guardado | null;
}

export type Pareja = readonly [a: number, b: number];

export interface Estado {
  /** La pieza de la que se habla, o `null` si no se ha tocado ninguna. */
  readonly pieza: string | null;
  /** Las que se encienden. Si no se dice, `pieza` y las que hacen lo mismo que ella en las otras hojas. */
  readonly encendidas?: readonly string[];
  readonly filas: readonly Fila[];
  /** Lo que valen `a` y `b` en la burbuja. */
  readonly pareja: Pareja;
  /** Si esos dos los ha dejado una vuelta y no son los del principio. */
  readonly vueltaDada?: boolean;
  readonly memoria: Memoria;
  /** Lo que contestan la hoja y el dibujo cuando se ha acabado. */
  readonly respuesta?: number;
  /** Lo que devuelve el programa. Si está roto, no es lo mismo que contestan los otros dos. */
  readonly devuelve?: number;
  /** Lo que sale al mirar la condición del bucle, desde que se mira hasta que se entra: si se da otra vuelta. */
  readonly otraVuelta?: boolean;
  /** Los números que dividen a los dos de la burbuja. */
  readonly comparten?: readonly number[];
  /** La orden que se le ha quitado al programa. */
  readonly quitada?: string;
  /** Las piezas en las que pone otra cosa, renglón a renglón. */
  readonly escrito?: Readonly<Record<string, readonly string[]>>;
}

type Paso = PasoContado<Estado>;

/** Dónde están los números en cada hoja. Lo que hace una pieza se ve ahí, y primero en la suya. */
const [HOJA, BURBUJA, SITIOS] = ['palabras/cuenta', 'dibujo/burbuja', 'programa/sitios'] as const;
const DE_CADA_HOJA: Readonly<Record<string, readonly string[]>> = {
  palabras: [HOJA, BURBUJA, SITIOS],
  dibujo: [BURBUJA, HOJA, SITIOS],
  programa: [SITIOS, BURBUJA, HOJA],
};

const paso = (pieza: string, texto: string, estado: Omit<Estado, 'pieza'>): Paso => ({
  pieza,
  texto,
  aLaVista: (DE_CADA_HOJA[pieza.split('/')[0] ?? ''] ?? []).filter((otra) => otra !== pieza),
  estado: { pieza, ...estado },
});

const n = numeroEscrito;

/** Lo que hace C al dividir dos enteros: quita los decimales, y el resto se queda con el signo del primero. */
export function dividir(a: number, b: number): Division {
  // Sumar 0 quita el «menos cero», que en C no existe.
  return { cabe: Math.trunc(a / b) + 0, sobra: (a % b) + 0 };
}

/** Los números por los que pasa la cuenta: los dos del principio y, detrás, cada resto. */
export function restosDe(a: number, b: number): readonly number[] {
  const todos = [a, b];
  for (let [primero, segundo] = [a, b]; segundo !== 0;) {
    const { sobra } = dividir(primero, segundo);
    todos.push(sobra);
    [primero, segundo] = [segundo, sobra];
  }
  return todos;
}

const ORDINALES = [
  'Primera',
  'Segunda',
  'Tercera',
  'Cuarta',
  'Quinta',
  'Sexta',
  'Séptima',
  'Octava',
  'Novena',
  'Décima',
  'Undécima',
  'Duodécima',
  'Decimotercera',
  'Decimocuarta',
  'Decimoquinta',
  'Decimosexta',
  'Decimoséptima',
  'Decimoctava',
  'Decimonovena',
];
/** Con palabras: detrás viene un número, y «Vuelta 13. 21 cabe…» se leería 13,21. Con cuatro cifras no se pasa de 19. */
const laVuelta = (cual: number): string => `${ORDINALES[cual - 1] ?? 'Otra'} vuelta`;

const EN_LETRA = ['dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'];
const veces = (cuantas: number): string =>
  cuantas === 1 ? 'una vez' : `${EN_LETRA[cuantas - 2] ?? n(cuantas)} veces`;

/** «462 cabe dos veces en 1071 y sobran 147». Con números negativos no hay nada que quepa: se dice la división. */
function laDivision(a: number, b: number): string {
  const { cabe, sobra } = dividir(a, b);
  if (a < 0 || b < 0)
    return `${n(a)} entre ${n(b)} da ${n(cabe)} y ${sobra === 0 ? 'no sobra nada' : `el resto es ${n(sobra)}`}`;
  return `${n(b)} ${cabe === 0 ? 'no cabe ninguna vez' : `cabe ${veces(cabe)}`} en ${n(a)} y ${sobra === 0 ? 'no sobra nada' : sobra === 1 ? 'sobra 1' : `sobran ${n(sobra)}`}`;
}

/** Qué pareja queda después de la primera vuelta, y qué se ha ganado con ella. */
function loQuePasa(a: number, b: number): string {
  const { sobra } = dividir(a, b);
  const quedan = `El ${n(b)} pasa a ser el primero y el ${n(sobra)}, el segundo.`;
  if (a === b) return quedan;
  return sobra === a
    ? `${quedan} La vuelta solo los ha cambiado de sitio.`
    : `${quedan} El ${n(a)} ya no hace falta.`;
}

/** Lo que se contesta con un 0 de segundo. Las palabras mandan dividir entre él, y de ahí no pasan. */
function sinDividir(a: number): string {
  const contestan = `El dibujo y el programa contestan ${n(a)}.`;
  if (a === 0) return `${contestan} A 0 lo divide cualquier número, así que no hay ninguno que sea el mayor.`;
  if (a < 0) return `${contestan} El máximo común divisor es ${n(-a)}, y se han quedado con el signo menos.`;
  return `${contestan} Con palabras sigue faltando el resto, y no hay ninguna frase que diga qué hacer.`;
}

/** Lo que se contesta y si es de verdad el mayor número que divide a los dos. */
function laRespuesta([a, b]: Pareja, sale: number): string {
  if (b === 0) return sinDividir(a);
  if (sale < 0)
    return `Contesta ${n(sale)}. El máximo común divisor es ${n(-sale)}, y se ha quedado con el signo menos.`;
  const respuesta = `La respuesta es ${n(sale)}`;
  if (sale === 1) return `${respuesta}. Ningún número mayor divide a los dos.`;
  if (a === b) return `${respuesta}. Los dos son el mismo número, y ninguno mayor que él puede dividirlo.`;
  if (a === 0)
    return `${respuesta}. A 0 lo divide cualquier número, y el mayor de los que dividen a ${n(b)} es el propio ${n(b)}.`;
  const [enA, enB] = [dividir(a, sale), dividir(b, sale)];
  return a < 0 || b < 0
    ? `${respuesta}, que divide a los dos sin que sobre nada: ${n(a)} entre ${n(sale)} da ${n(enA.cabe)}, y ${n(b)} entre ${n(sale)} da ${n(enB.cabe)}.`
    : `${respuesta}, que cabe ${veces(enA.cabe)} en ${n(a)} y ${veces(enB.cabe)} en ${n(b)} sin que sobre nada.`;
}

/** La cuenta entera con dos números, con lo que se dice en cada paso y lo que hay en cada sitio. */
export function contar({ a, b }: { readonly a: number; readonly b: number }): Contado<Estado> {
  const restos = restosDe(a, b);
  const resto = (cual: number): number => restos[cual] ?? 0;
  const vueltas = restos.length - 2;
  const guardado = (cual: number): Guardado => ({ vale: resto(cual), ficha: `ficha-${String(cual)}` });
  /** Las filas de la hoja cuando ya se han hecho tantas divisiones. Si no sobra nada, no hay otra fila que escribir. */
  const filasTras = (hechas: number): readonly Fila[] =>
    Array.from({ length: Math.min(hechas + 1, Math.max(1, vueltas)) }, (_, i): Fila => {
      const [primero, segundo] = [resto(i), resto(i + 1)];
      return { primero, segundo, ...(i < hechas && { division: dividir(primero, segundo) }) };
    });
  /** Cómo queda todo después de dar tantas vueltas. */
  const tras = (dadas: number) => ({
    filas: filasTras(dadas),
    pareja: [resto(dadas), resto(dadas + 1)] as const,
    vueltaDada: dadas > 0,
    memoria: { a: guardado(dadas), b: guardado(dadas + 1) },
  });
  const inicio = paso(
    'dibujo/inicio',
    `Se empieza con ${n(a)} y ${n(b)}. En la hoja, en la burbuja y en la memoria están los mismos dos números.`,
    tras(0),
  );
  const final = paso('dibujo/final', laRespuesta([a, b], resto(vueltas)), {
    ...tras(vueltas),
    otraVuelta: false,
    respuesta: resto(vueltas),
    devuelve: resto(vueltas),
  });
  const titulo = `De ${n(a)} y ${n(b)} a ${n(resto(vueltas))}`;
  if (b === 0) {
    const atascada = { ...tras(0), filas: [{ primero: a, segundo: 0, division: 'no se puede' }] } as const;
    return {
      titulo,
      pasos: [
        inicio,
        paso('palabras/divide', `Con palabras habría que dividir ${n(a)} entre 0, y eso no se puede hacer.`, {
          ...atascada,
          encendidas: ['palabras/divide'],
        }),
        paso('dibujo/salida', '`b` vale 0 desde el principio, así que no se da ni una vuelta.', {
          ...atascada,
          otraVuelta: false,
          encendidas: ['dibujo/salida'],
        }),
        {
          ...final,
          estado: { ...final.estado, ...atascada, encendidas: ['dibujo/final', 'programa/devolver'] },
        },
      ],
    };
  }

  const primerResto = resto(2);
  return {
    titulo,
    pasos: [
      inicio,
      paso('dibujo/vuelta/guarda', `\`b\` vale ${n(b)}, que no es 0. Se puede dar la vuelta.`, {
        ...tras(0),
        otraVuelta: true,
      }),
      paso(
        'palabras/divide',
        `${laDivision(a, b)}. El programa guarda ${primerResto === 0 ? 'un 0' : `ese ${n(primerResto)}`} en \`resto\`.`,
        {
          ...tras(0),
          filas: filasTras(1).slice(0, 1),
          memoria: { a: guardado(0), b: guardado(1), resto: guardado(2) },
        },
      ),
      paso('programa/pasar', loQuePasa(a, b), {
        ...tras(1),
        // Con palabras, si no sobra nada ya se ha acabado: no hay pareja que pasar a otra fila.
        ...(primerResto === 0 && { encendidas: ['dibujo/vuelta/accion', 'programa/pasar'] }),
      }),
      ...Array.from({ length: vueltas - 1 }, (_, i): Paso => {
        const dada = i + 2;
        const [primero, segundo] = [resto(dada - 1), resto(dada)];
        return paso(
          'dibujo/vuelta',
          `${laVuelta(dada)}. ${laDivision(primero, segundo)}. Quedan ${n(segundo)} y ${n(resto(dada + 1))}.`,
          { ...tras(dada), encendidas: ['dibujo/vuelta'] },
        );
      }),
      paso(
        'dibujo/salida',
        '`b` vale 0 y no hay más vueltas. Con palabras se había visto ya, al no sobrar nada.',
        { ...tras(vueltas), otraVuelta: false },
      ),
      final,
    ],
  };
}

/** Los recorridos en los que quien lee pone los números. */
export const CONTAR = { 'la-cuenta': contar } satisfies Contar<Estado>;

/** Los dos números del capítulo, los de la baldosa. */
export const BALDOSA = { a: 1071, b: 462 } as const;

const vale = (numero: number, ficha: string): Guardado => ({ vale: numero, ficha });

/** Las tres hojas antes de empezar, con los números de la baldosa. */
const AL_PRINCIPIO = {
  filas: [{ primero: 1071, segundo: 462 }],
  pareja: [1071, 462],
  memoria: { a: vale(1071, 'ficha-0'), b: vale(462, 'ficha-1') },
} as const satisfies Omit<Estado, 'pieza'>;

/** Como está la lámina en el papel. */
export const EN_EL_PAPEL: Estado = { pieza: null, ...AL_PRINCIPIO };

/** Lo mismo que hace una vuelta del bucle, orden a orden, y luego en el dibujo y en la hoja. */
const DESPACIO: Contado<Estado> = (() => {
  const [a, b] = [AL_PRINCIPIO.memoria.b, vale(147, 'ficha-2')];
  const dada = { ...AL_PRINCIPIO, memoria: { a, b } };
  return {
    titulo: 'La primera vuelta, orden a orden',
    pasos: [
      paso(
        'programa/mientras',
        'Antes de entrar en el bucle se mira `b`. Vale 462, que no es 0, así que se entra.',
        { ...AL_PRINCIPIO, otraVuelta: true },
      ),
      paso(
        'programa/resto',
        'Divide 1071 entre 462. Sobran 147, y los apunta en un sitio nuevo que se llama `resto`.',
        { ...AL_PRINCIPIO, memoria: { ...AL_PRINCIPIO.memoria, resto: b } },
      ),
      paso(
        'programa/pasar',
        '`a = b;` escribe 462 encima del 1071. Durante un momento hay un 462 en cada sitio.',
        { ...AL_PRINCIPIO, memoria: { a, b: vale(462, 'copia-de-b'), resto: b } },
      ),
      paso('programa/pasar', '`b = resto;` escribe 147 encima del otro 462.', {
        ...AL_PRINCIPIO,
        memoria: { a, b, resto: vale(147, 'copia-de-resto') },
      }),
      paso(
        'programa/mientras',
        'En la llave que cierra, el sitio de `resto` desaparece. Se vuelve arriba y se mira `b`, que ahora vale 147.',
        { ...dada, otraVuelta: true, encendidas: ['programa/mientras'] },
      ),
      paso(
        'dibujo/vuelta/accion',
        'En el dibujo los dos valores cambian a la vez. No hace falta guardar nada.',
        { ...dada, pareja: [462, 147], vueltaDada: true },
      ),
      paso(
        'palabras/repite',
        'En la hoja tampoco. La pareja nueva va en otra fila, y la de antes sigue escrita.',
        {
          ...dada,
          pareja: [462, 147],
          vueltaDada: true,
          filas: [
            { primero: 1071, segundo: 462, division: dividir(1071, 462) },
            { primero: 462, segundo: 147 },
          ],
        },
      ),
    ],
  };
})();

/** Los números que dividen a los dos en cada vuelta, que son siempre los mismos. */
const LO_QUE_NO_CAMBIA: Contado<Estado> = (() => {
  const { pasos } = contar(BALDOSA);
  const comparten = [1, 3, 7, 21];
  const tras = (vueltas: number): Omit<Estado, 'pieza' | 'encendidas'> => {
    const { filas, pareja, memoria } = (pasos[vueltas === 0 ? 0 : vueltas + 2] ?? pasos[0]).estado;
    return { filas, pareja, vueltaDada: vueltas > 0, memoria, comparten };
  };
  const vuelta = (cual: number, texto: string): Paso =>
    paso('dibujo/vuelta', texto, { ...tras(cual), encendidas: ['dibujo/burbuja', 'dibujo/vuelta'] });
  return {
    titulo: 'Lo que no cambia de una vuelta a otra',
    pasos: [
      paso('dibujo/burbuja', 'Los números que dividen a 1071 y también a 462 son 1, 3, 7 y 21.', tras(0)),
      vuelta(1, 'Una vuelta después hay 462 y 147. Los que dividen a los dos siguen siendo 1, 3, 7 y 21.'),
      vuelta(2, 'Con 147 y 21 salen otra vez los mismos.'),
      vuelta(
        3,
        'A 0 lo divide cualquiera, así que con 21 y 0 quedan los que dividen a 21. Son los mismos cuatro.',
      ),
      paso(
        'dibujo/final',
        'El mayor de los que dividen a 21 es el propio 21. También es el mayor de los que dividen a 1071 y a 462.',
        { ...tras(3), otraVuelta: false, respuesta: 21, devuelve: 21 },
      ),
    ],
  };
})();

/** Con el programa cambiado, las otras dos versiones siguen enteras: solo se enciende lo suyo. */
const enElPrograma = (pieza: string, texto: string, estado: Omit<Estado, 'pieza'>): Paso =>
  paso(pieza, texto, { ...estado, encendidas: [pieza] });

/** El programa sin su primera orden: la división se hace cuando el primer número ya se ha perdido. */
const SIN_GUARDAR: Contado<Estado> = (() => {
  const roto = {
    ...AL_PRINCIPIO,
    quitada: 'programa/resto',
    escrito: { 'programa/pasar': ['a = b;', 'b = a % b;'] },
  };
  const a = AL_PRINCIPIO.memoria.b;
  const acabado = { ...roto, memoria: { a, b: vale(0, 'cero') } };
  return {
    titulo: 'Sin guardar el resto',
    pasos: [
      enElPrograma(
        'programa/resto',
        'Se quita la orden que guarda el resto, y la división se hace en la última.',
        roto,
      ),
      enElPrograma(
        'programa/pasar',
        '`a = b;` escribe 462 encima del 1071. El 1071 ya no está en ningún sitio.',
        { ...roto, memoria: { a, b: vale(462, 'copia-de-b') } },
      ),
      enElPrograma(
        'programa/pasar',
        '`b = a % b;` divide 462 entre 462. No sobra nada, y en `b` queda 0.',
        acabado,
      ),
      enElPrograma('programa/mientras', '`b` vale 0 y el bucle se acaba en la primera vuelta.', {
        ...acabado,
        otraVuelta: false,
      }),
      enElPrograma('programa/devolver', 'Contesta 462, que no divide a 1071. La respuesta era 21.', {
        ...acabado,
        otraVuelta: false,
        devuelve: 462,
      }),
    ],
  };
})();

/** Las dos últimas órdenes, cambiadas de sitio: el segundo número se pierde antes de haberlo copiado. */
const CAMBIADAS: Contado<Estado> = (() => {
  const roto = { ...AL_PRINCIPIO, escrito: { 'programa/pasar': ['b = resto;', 'a = b;'] } };
  const { a, b } = AL_PRINCIPIO.memoria;
  const [resto, copia] = [vale(147, 'ficha-2'), vale(147, 'copia-de-resto')];
  const ceros = { ...roto, memoria: { a: vale(0, 'cero'), b: vale(0, 'otro-cero') } };
  return {
    titulo: 'Con las dos últimas órdenes cambiadas',
    pasos: [
      enElPrograma('programa/resto', 'La división sale como siempre, y en `resto` queda 147.', {
        ...roto,
        memoria: { a, b, resto },
      }),
      enElPrograma('programa/pasar', 'Ahora va delante `b = resto;`, que escribe 147 encima del 462.', {
        ...roto,
        memoria: { a, b: resto, resto: copia },
      }),
      enElPrograma(
        'programa/pasar',
        '`a = b;` copia ese 147 en `a`. El 462 ya no está en ningún sitio y quedan dos números iguales.',
        { ...roto, memoria: { a: resto, b: vale(147, 'copia-de-b'), resto: copia } },
      ),
      enElPrograma(
        'programa/pasar',
        'En la vuelta siguiente, 147 entre 147 no deja resto. Ese 0 acaba en los dos sitios.',
        ceros,
      ),
      enElPrograma(
        'programa/devolver',
        'Contesta 0, y contestaría 0 con cualquier otra pareja que llegue a dar una vuelta.',
        { ...ceros, otraVuelta: false, devuelve: 0 },
      ),
    ],
  };
})();

/** El programa sin su condición: acaba dividiendo entre 0. */
const SIN_LA_GUARDA: Contado<Estado> = (() => {
  const dadas = contar(BALDOSA).pasos.at(-1)?.estado ?? EN_EL_PAPEL;
  const roto = {
    filas: dadas.filas,
    pareja: dadas.pareja,
    escrito: { 'programa/mientras': ['while (true) {'] },
  };
  const [veintiuno, cero] = [vale(21, 'ficha-3'), vale(0, 'ficha-4')];
  return {
    titulo: 'Sin mirar si `b` es 0',
    pasos: [
      paso(
        'programa/mientras',
        'Con `while (true)` nadie mira `b`. Las tres primeras vueltas salen como siempre y dejan 21 y 0.',
        { ...roto, otraVuelta: true, memoria: { a: veintiuno, b: cero }, encendidas: ['programa/mientras'] },
      ),
      paso(
        'programa/resto',
        'La cuarta tiene que dividir 21 entre 0. La norma de C no dice qué pasa entonces.',
        {
          ...roto,
          memoria: { a: veintiuno, b: cero, resto: null },
          encendidas: ['programa/resto'],
        },
      ),
      paso(
        'programa/sitios',
        'Un procesador de Intel no admite esa división. El programa se acaba ahí, sin contestar.',
        { ...roto, memoria: {}, encendidas: ['programa/sitios'] },
      ),
      paso(
        'programa/pasar',
        'En los de otra familia, la RISC-V, el resto de dividir entre 0 es el propio 21. Quedan 0 y 21.',
        { ...roto, memoria: { a: cero, b: veintiuno }, encendidas: ['programa/pasar'] },
      ),
      paso(
        'programa/mientras',
        'La vuelta siguiente divide 0 entre 21 y deja otra vez 21 y 0. Las dos parejas se turnan y el programa no acaba nunca.',
        { ...roto, otraVuelta: true, memoria: { a: veintiuno, b: cero }, encendidas: ['programa/mientras'] },
      ),
    ],
  };
})();

/** La receta con sus dos números cambiados de sitio: la pareja se repite, y con ella la cuenta. */
const AL_APUNTARLOS_AL_REVES: Contado<Estado> = (() => {
  const primera = { primero: 1071, segundo: 462, division: dividir(1071, 462) };
  const otraVez = { primero: 147, segundo: 462 };
  const con = (...filas: readonly Fila[]): Omit<Estado, 'pieza'> => ({
    ...AL_PRINCIPIO,
    filas: [primera, ...filas],
    escrito: { 'palabras/repite': ['Si no, repite con', 'el resto y el segundo.'] },
  });
  const enLaHoja = (pieza: string, texto: string, estado: Omit<Estado, 'pieza'>): Paso =>
    paso(pieza, texto, { ...estado, encendidas: [pieza, HOJA] });
  return {
    titulo: 'Si se apuntan al revés',
    pasos: [
      enLaHoja(
        'palabras/repite',
        'De la primera división sobran 147. En vez de 462 y 147, se apuntan 147 y 462.',
        con(otraVez),
      ),
      enLaHoja(
        'palabras/divide',
        '462 no cabe ninguna vez en 147, así que el resto es el propio 147.',
        con({ ...otraVez, division: dividir(147, 462) }),
      ),
      enLaHoja(
        'palabras/repite',
        'La pareja que toca apuntar es otra vez 147 y 462. De la misma pareja sale siempre lo mismo, y la cuenta no acaba nunca.',
        con({ ...otraVez, division: dividir(147, 462) }, otraVez),
      ),
    ],
  };
})();

/** Un signo igual en vez de `!=`. La condición, en lugar de preguntar, guarda. */
const CON_UN_SOLO_IGUAL: Contado<Estado> = (() => {
  const roto = { ...AL_PRINCIPIO, escrito: { 'programa/mientras': ['while (b = 0) {'] } };
  const borrado = { ...roto, memoria: { a: AL_PRINCIPIO.memoria.a, b: vale(0, 'cero') } };
  return {
    titulo: 'Con un solo signo igual',
    pasos: [
      enElPrograma('programa/parametros', 'Recibe 1071 y 462, como siempre.', roto),
      enElPrograma(
        'programa/mientras',
        'En C, `b = 0` no pregunta si `b` es 0. Guarda un 0 en `b`, encima del 462.',
        borrado,
      ),
      enElPrograma(
        'programa/devolver',
        'Lo que se ha guardado es un 0, y para `while` un 0 es que no. Se salta las tres órdenes y contesta 1071.',
        { ...borrado, otraVuelta: false, devuelve: 1071 },
      ),
    ],
  };
})();

/** Un número que no cabe en los 4 bytes de un `int`. GCC hace que se le quite 2³² las veces que haga falta, y aquí queda un 5. */
const NO_CABEN: Contado<Estado> = (() => {
  const [caben, tres] = [2 ** 32, 3];
  const grande = caben + 5;
  const [queda, , ...restos] = restosDe(grande - caben, tres);
  const [dos = 0, uno = 0, cero = 0] = restos;
  const enLaHoja = { filas: [{ primero: grande, segundo: tres }], pareja: [grande, tres] } as const;
  const resuelto = {
    filas: [{ primero: grande, segundo: tres, division: dividir(grande, tres) }],
    pareja: [tres, 0],
    respuesta: tres,
  } as const;
  const llega = { a: vale(queda ?? 0, 'recortado'), b: vale(tres, 'ficha-1') };
  const acaba = { a: vale(uno, 'ficha-3'), b: vale(cero, 'ficha-4') };
  return {
    titulo: 'Con un número que no cabe en un `int`',
    pasos: [
      paso(HOJA, `En una hoja cabe cualquier número. Aquí, ${n(grande)} y ${n(tres)}.`, {
        ...enLaHoja,
        memoria: {},
        encendidas: [HOJA],
      }),
      paso(
        'programa/parametros',
        `Con los 32 ceros y unos de un \`int\` se escriben ${n(caben)} números distintos, y este se pasa. Al guardarlo en \`a\` se le quita esa cantidad y queda un ${n(queda ?? 0)}.`,
        { ...enLaHoja, memoria: llega, encendidas: ['programa/parametros'] },
      ),
      paso(
        'palabras/divide',
        `En la hoja, ${n(tres)} cabe ${n(dividir(grande, tres).cabe)} veces y no sobra nada. La respuesta es ${n(tres)}.`,
        { ...resuelto, memoria: llega, encendidas: ['palabras/divide', 'palabras/respuesta'] },
      ),
      paso('programa/resto', `El programa divide el número que tiene. ${laDivision(queda ?? 0, tres)}.`, {
        ...resuelto,
        memoria: { ...llega, resto: vale(dos, 'ficha-2') },
        encendidas: ['programa/resto'],
      }),
      paso(
        'programa/pasar',
        `Quedan ${n(tres)} y ${n(dos)}. Una vuelta después, ${n(dos)} y ${n(uno)}, y en la última, ${n(uno)} y ${n(cero)}.`,
        { ...resuelto, memoria: acaba, encendidas: ['programa/pasar'] },
      ),
      paso('programa/devolver', `Contesta ${n(uno)}. Ha hecho bien la cuenta, pero con otro número.`, {
        ...resuelto,
        memoria: acaba,
        otraVuelta: false,
        devuelve: uno,
        encendidas: ['programa/devolver'],
      }),
    ],
  };
})();

export const CASOS = {
  'la-cuenta': contar(BALDOSA),
  'una-vuelta-despacio': DESPACIO,
  'lo-que-no-cambia': LO_QUE_NO_CAMBIA,
  'el-pequeno-delante': { ...contar({ a: 462, b: 1071 }), titulo: 'Con el número pequeño delante' },
  'b-es-cero': { ...contar({ a: 1071, b: 0 }), titulo: 'Con un 0 de segundo número' },
  'uno-negativo': { ...contar({ a: 12, b: -18 }), titulo: 'Con un número negativo' },
  'el-mas-lento': { ...contar({ a: 21, b: 13 }), titulo: 'Una pareja pequeña que da seis vueltas' },
  'al-reves': AL_APUNTARLOS_AL_REVES,
  'sin-guardar-el-resto': SIN_GUARDAR,
  'cambiadas-de-orden': CAMBIADAS,
  'sin-la-guarda': SIN_LA_GUARDA,
  'con-un-solo-igual': CON_UN_SOLO_IGUAL,
  'no-caben': NO_CABEN,
} as const satisfies Readonly<Record<string, Contado<Estado>>>;
