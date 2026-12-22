/** Las escenas de la mesa `fuera-de-orden`, en el orden en que se descubren. */
import type { Escenario } from '../../nucleo/motor.ts';
import { contar } from '../comun/textos.ts';
import { CACHE_PEQUENA, NUCLEO_PEQUENO, NUCLEO_ZEN4 } from './configuraciones.ts';
import { valoresRetirados } from './nucleo.ts';
import type { AccionDeNucleo, ConfiguracionDeNucleo, EstadoDeNucleo, Salida } from './tipos.ts';

export type EscenaDeNucleo = Escenario<ConfiguracionDeNucleo, EstadoDeNucleo, AccionDeNucleo>;

const lineas = (...instrucciones: readonly string[]): string => instrucciones.join('\n');
const ciclos = (cuantos: number): string => contar(cuantos, 'ciclo', 'ciclos');
const enteroEn = (estado: EstadoDeNucleo, numero: number): number =>
  valoresRetirados(estado, 'x')[numero] ?? 0;
const T0 = 5;
const T1 = 6;
const T2 = 7;
const S0 = 8;
const S1 = 9;
const A0 = 10;
const A1 = 11;
const S2 = 18;

/** Las que acabaron de ejecutarse antes que la primera del programa. */
const antesQueLaPrimera = ({ salidas }: EstadoDeNucleo): readonly Salida[] => {
  const primera = salidas.find(({ id }) => id === 1);
  return salidas.filter(({ acaba }) => (acaba ?? 0) < (primera?.acaba ?? 0));
};

const DIVIDIR_Y_SEGUIR = lineas(
  'div t0, a0, a1',
  'add t1, t0, a1',
  'addi t2, a0, 1',
  'mul t3, a0, a1',
  'add t4, t2, t3',
);
const SESENTA_Y_DOS = [
  { banco: 'x', numero: A0, valor: 60 },
  { banco: 'x', numero: A1, valor: 2 },
] as const;

export const laQueSeAdelanta: EscenaDeNucleo = {
  id: 'la-que-se-adelanta',
  titulo: 'La que se adelanta',
  invitacion:
    'La división va la primera y tarda 12 ciclos. A un lado, cada instrucción empieza en cuanto tiene sus datos. Al otro, solo cuando ha empezado la anterior. Mira qué hacen las demás mientras tanto.',
  configuracion: { ...NUCLEO_PEQUENO, programa: DIVIDIR_Y_SEGUIR, registros: SESENTA_Y_DOS },
  comparar: {
    rotulos: ['Fuera de orden', 'En orden'],
    configuracion: {
      ...NUCLEO_PEQUENO,
      programa: DIVIDIR_Y_SEGUIR,
      registros: SESENTA_Y_DOS,
      enOrden: true,
    },
  },
  prediccion: {
    pregunta: '¿Cuántas instrucciones acaban antes que la división, si la división entra la primera?',
    opciones: ['Ninguna', '1', '3'],
    segun: 'las-dos-historias',
    correcta: ([{ estado }]) => [0, 1, 3].indexOf(antesQueLaPrimera(estado).length),
    explicacion: ([{ estado: suelto }, { estado: enFila }]) =>
      `Acaban ${String(antesQueLaPrimera(suelto).length)}, las que no necesitan nada de ella. En orden no acaba ${antesQueLaPrimera(enFila).length === 0 ? 'ninguna' : String(antesQueLaPrimera(enFila).length)}, porque la suma de \`t1\` está esperando y tapa el paso a las demás. El programa tarda ${ciclos(suelto.ciclo)} en vez de ${String(enFila.ciclo)}, y las cinco se retiran en su orden de siempre.`,
  },
  horizonte: 20,
  fotogramas: [3, 6, 11],
};

const DOS_VECES_T0 = lineas(
  'div t0, a0, a1',
  'add t1, t0, t0',
  'li t0, 5',
  'mul t2, t0, a1',
  'mul t3, t2, a1',
  'mul t4, t3, a1',
);

export const elMismoNombreDosVeces: EscenaDeNucleo = {
  id: 'el-mismo-nombre-dos-veces',
  titulo: 'El mismo nombre dos veces',
  invitacion:
    'El programa usa `t0` para dos cosas que no tienen nada que ver. Mira qué registro físico recibe cada una. Al lado, un núcleo que no cambia los nombres.',
  configuracion: { ...NUCLEO_PEQUENO, programa: DOS_VECES_T0, registros: SESENTA_Y_DOS },
  comparar: {
    rotulos: ['Con renombrado', 'Sin renombrado'],
    configuracion: {
      ...NUCLEO_PEQUENO,
      programa: DOS_VECES_T0,
      registros: SESENTA_Y_DOS,
      renombrado: false,
    },
  },
  prediccion: {
    pregunta: '¿Qué queda en `t1`, si `li t0, 5` termina antes de que `add t1, t0, t0` lea `t0`?',
    opciones: ['10, porque `t0` ya vale 5', '60, porque suma el resultado de la división'],
    segun: 'las-dos-historias',
    correcta: ([{ estado }]) => [10, 60].indexOf(enteroEn(estado, T1)),
    explicacion: ([{ estado: con }, { estado: sin }]) =>
      `Queda ${String(enteroEn(con, T1))}. Al renombrarse, la suma apuntó el registro físico en el que iba a escribir la división, y eso no cambia aunque el nombre \`t0\` pase a otro. Sin renombrado sale lo mismo, pero \`li t0, 5\` tiene que esperar a que nadie necesite el valor viejo: ${ciclos(sin.ciclo)} en vez de ${String(con.ciclo)}. Entre esas dos instrucciones no viaja ningún dato; solo comparten el nombre.`,
  },
  horizonte: 20,
  fotogramas: [3, 5, 13],
};

const VUELTAS = 6;
const SUMANDOS = [
  { banco: 'f', numero: 0, valor: 0x3f800000 },
  { banco: 'f', numero: 1, valor: 0x40000000 },
  { banco: 'f', numero: 2, valor: 0x40400000 },
] as const;
const bucleDeSumas = (vueltas: number, sumas: readonly string[], final: readonly string[]): string =>
  lineas(`li t0, ${String(vueltas)}`, 'bucle:', ...sumas, 'addi t0, t0, -1', 'bnez t0, bucle', ...final);
const EN_CADENA = bucleDeSumas(
  VUELTAS,
  ['fadd.s fa0, fa0, ft0', 'fadd.s fa0, fa0, ft1', 'fadd.s fa0, fa0, ft2'],
  [],
);
const EN_ABANICO = bucleDeSumas(
  VUELTAS,
  ['fadd.s fa0, fa0, ft0', 'fadd.s fa1, fa1, ft1', 'fadd.s fa2, fa2, ft2'],
  ['fadd.s fa0, fa0, fa1', 'fadd.s fa0, fa0, fa2'],
);

export const cadenaOAbanico: EscenaDeNucleo = {
  id: 'cadena-o-abanico',
  titulo: 'Una cadena o un abanico',
  invitacion:
    'Los dos bucles suman los mismos números. Uno lo lleva todo en `fa0`; el otro reparte la cuenta en tres registros y los junta al final. Mira cuántas sumas hay en marcha a la vez en el puerto de coma flotante.',
  configuracion: { ...NUCLEO_PEQUENO, programa: EN_CADENA, registros: SUMANDOS },
  comparar: {
    rotulos: ['Una cuenta', 'Tres cuentas'],
    configuracion: { ...NUCLEO_PEQUENO, programa: EN_ABANICO, registros: SUMANDOS },
  },
  prediccion: {
    pregunta: '¿Cuánto más tarda el bucle que lo suma todo en `fa0`, si el otro hace dos sumas más?',
    opciones: ['Nada, y hasta tarda un poco menos', 'Una mitad más', 'Más del doble'],
    segun: 'las-dos-historias',
    correcta: ([{ estado: cadena }, { estado: abanico }]) => {
      const veces = cadena.ciclo / abanico.ciclo;
      return veces <= 1 ? 0 : veces < 2 ? 1 : 2;
    },
    explicacion: ([{ estado: cadena }, { estado: abanico }]) =>
      `Tarda ${ciclos(cadena.ciclo)} frente a ${String(abanico.ciclo)}. Una suma tarda 3 ciclos en dar su resultado, y en la cadena cada una espera a la anterior. En el abanico hay tres cadenas que no se necesitan entre sí, y por el puerto entra una suma nueva en cada ciclo. El tiempo de una suma no ha cambiado, y salen tres veces más por ciclo. El compilador no hace este cambio con números de coma flotante si no se lo permites, porque sumar en otro orden puede cambiar el redondeo.`,
  },
  horizonte: 60,
  fotogramas: [6, 14, 52],
};

const FALLA_LA_DE_EN_MEDIO = lineas('div t0, a0, a1', 'lw t1, 0(zero)', 'li t2, 7', 'add t3, t2, t2');

export const seRetiraEnOrden: EscenaDeNucleo = {
  id: 'se-retira-en-orden',
  titulo: 'Terminar pronto no es salir pronto',
  invitacion:
    '`lw` lee en la dirección 0, donde no hay memoria, y el núcleo se entera en el ciclo 3. Mira cuánto tarda en hacer algo al respecto y qué ha sido de `li t2, 7`, que ya había terminado.',
  configuracion: { ...NUCLEO_PEQUENO, programa: FALLA_LA_DE_EN_MEDIO, registros: SESENTA_Y_DOS },
  prediccion: {
    pregunta: '¿Qué queda en `t2`, si `li t2, 7` termina mucho antes de que se atienda el fallo de la carga?',
    opciones: ['7, porque ya se había calculado', '0, como si no se hubiera ejecutado'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => [7, 0].indexOf(enteroEn(estado, T2)),
    explicacion: ([{ estado }]) =>
      `Queda ${String(enteroEn(estado, T2))}, y en \`t0\` queda ${String(enteroEn(estado, T0))}. El 7 llegó a estar en un registro físico, pero \`li\` nunca se retiró. El fallo tampoco se atiende al verlo. Espera a que la carga sea la más vieja, en el ciclo ${String(estado.ciclo)}, porque hasta entonces no se sabe si el programa habría llegado a ella. Así lo de delante está hecho entero y lo de detrás no se nota.`,
  },
  horizonte: 15,
  fotogramas: [4, 6, 8],
};

const DE_RELLENO = Array.from(
  { length: 14 },
  (_, orden) => `addi s${String(4 + (orden % 6))}, zero, ${String(orden)}`,
);
const DOS_CARGAS_LEJANAS = lineas(
  'lw t0, 0(s0)',
  'add t1, t0, t0',
  ...DE_RELLENO,
  'lw t2, 256(s0)',
  'add t3, t2, t1',
);
const CON_CACHE = {
  ...NUCLEO_PEQUENO,
  cache: CACHE_PEQUENA,
  esperas: [2, 40],
} as const;
const DESDE_LOS_DATOS = [{ banco: 'x', numero: S0, valor: 0x2000 }] as const;
const DATOS_LEJANOS = [21, ...Array.from({ length: 63 }, () => 0), 30];

export const unFalloLargoEnMedio: EscenaDeNucleo = {
  id: 'un-fallo-largo-en-medio',
  titulo: 'Un fallo largo en medio',
  invitacion:
    'Las dos cargas van a la memoria y cada una tarda 40 ciclos. Entre ellas hay catorce instrucciones que no las necesitan. Mira cuándo se llena el búfer de reordenación y si la segunda carga llega a entrar.',
  configuracion: {
    ...CON_CACHE,
    programa: DOS_CARGAS_LEJANAS,
    datos: DATOS_LEJANOS,
    registros: DESDE_LOS_DATOS,
  },
  comparar: {
    rotulos: ['Caben 12', 'Caben 32'],
    configuracion: {
      ...CON_CACHE,
      programa: DOS_CARGAS_LEJANAS,
      datos: DATOS_LEJANOS,
      registros: DESDE_LOS_DATOS,
      bufer: 32,
      fisicos: { x: 64, f: 40 },
    },
  },
  prediccion: {
    pregunta: '¿Cuánto tarda el programa en el núcleo con sitio para 32 instrucciones?',
    opciones: ['Unos 50 ciclos', 'Unos 90, porque son dos cargas de 40', 'Lo mismo que con sitio para 12'],
    segun: 'las-dos-historias',
    correcta: ([{ estado: corto }, { estado: largo }]) =>
      corto.ciclo === largo.ciclo ? 2 : largo.ciclo < 60 ? 0 : 1,
    explicacion: ([{ estado: corto }, { estado: largo }]) =>
      `Tarda ${ciclos(largo.ciclo)}, y el otro ${String(corto.ciclo)}. La primera carga no se retira hasta que llega su dato, y detrás de ella no se retira nadie. Con 12 sitios el búfer se llena antes de llegar a la segunda carga, y el núcleo se queda parado aunque le quede trabajo que no depende de nada. Con 32 la segunda sale enseguida y las dos esperas se solapan. Por eso los núcleos rápidos tienen búferes tan grandes. El de Zen 4 tiene 320 sitios.`,
  },
  horizonte: 30,
  fotogramas: [4, 9, 22],
};

const GUARDAR_Y_LEER = lineas('div t0, a0, a1', 'sw a0, 0(s0)', 'lw t1, 0(s0)', 'addi t2, t1, 1');

export const antesDeLlegarALaMemoria: EscenaDeNucleo = {
  id: 'antes-de-llegar-a-la-memoria',
  titulo: 'Leer lo que aún no se ha escrito',
  invitacion:
    '`sw` no puede escribir en la memoria hasta retirarse, y tiene delante una división. `lw` quiere leer esa misma dirección mucho antes. Mira de dónde saca el dato.',
  configuracion: {
    ...NUCLEO_PEQUENO,
    programa: GUARDAR_Y_LEER,
    datos: [21],
    registros: [...SESENTA_Y_DOS, ...DESDE_LOS_DATOS],
  },
  prediccion: {
    pregunta: '¿Qué lee `lw`, si cuando se ejecuta en la memoria todavía pone 21?',
    opciones: ['21, porque es lo que hay en la memoria', '60, el valor que `sw` va a escribir'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => [21, 60].indexOf(enteroEn(estado, T1)),
    explicacion: ([{ estado }]) =>
      `Lee ${String(enteroEn(estado, T1))}. Antes de ir a la memoria, la carga mira la cola, donde \`sw\` ya ha dejado su dirección y su valor. Si leyera 21, el resultado dependería de lo que tarde una división que no tiene nada que ver.`,
  },
  horizonte: 15,
  fotogramas: [4, 5, 9],
};

const LEER_SI_CABE = lineas(
  'lw t5, 0(s1)',
  'lw t0, 0(s0)',
  'lw t0, 0(t0)',
  'bgeu a0, t0, fuera',
  'add t1, s1, a0',
  'lbu t2, 0(t1)',
  'slli t2, t2, 6',
  'add t3, s2, t2',
  'lbu t4, 0(t3)',
  'fuera:',
  'li a1, 1',
);
const PALABRAS_POR_LINEA = 16;
const enLinea = (...palabras: readonly number[]): readonly number[] =>
  Array.from({ length: PALABRAS_POR_LINEA }, (_, orden) => palabras[orden] ?? 0);
/** En 0x2000, dónde está el límite; en 0x2040, la tabla de ocho bytes y detrás el secreto; en 0x2080, el límite. */
const conSecreto = (secreto: number): readonly number[] => [
  ...enLinea(0x2080),
  ...enLinea(0x04030201, 0x08070605, secreto),
  ...enLinea(8),
];
const INDICE_TRAMPOSO = [
  { banco: 'x', numero: S0, valor: 0x2000 },
  { banco: 'x', numero: S1, valor: 0x2040 },
  { banco: 'x', numero: S2, valor: 0x2100 },
  { banco: 'x', numero: A0, valor: 8 },
] as const;
const TIRAR = {
  ...CON_CACHE,
  programa: LEER_SI_CABE,
  registros: INDICE_TRAMPOSO,
  prevision: 'no-se-toma',
  cargas: 6,
} as const;

export const loQueSeTira: EscenaDeNucleo = {
  id: 'lo-que-se-tira',
  titulo: 'Lo que se tira y lo que se queda',
  invitacion:
    'El programa comprueba que el índice cabe en una tabla de 8 bytes antes de leerla. Aquí el índice es 8 y no cabe, pero el núcleo apuesta por que sí y sigue. Detrás de la tabla hay un número secreto: a un lado es 3 y al otro, 5.',
  configuracion: { ...TIRAR, datos: conSecreto(3) },
  comparar: {
    rotulos: ['El secreto es 3', 'El secreto es 5'],
    configuracion: { ...TIRAR, datos: conSecreto(5) },
  },
  prediccion: {
    pregunta: '¿Queda algún rastro del secreto cuando el núcleo descubre su error y tira esas instrucciones?',
    opciones: [
      'No, los registros vuelven a estar como antes',
      'Sí: cuál es la línea que se ha quedado en la caché',
    ],
    segun: 'las-dos-historias',
    correcta: ([{ estado: tres }, { estado: cinco }]) =>
      JSON.stringify(tres.huellas) === JSON.stringify(cinco.huellas) ? 0 : 1,
    explicacion: ([{ estado: tres }, { estado: cinco }]) =>
      `En los registros no queda nada. \`t2\` vale ${String(enteroEn(tres, T2))} en los dos lados. En la caché hay una línea de más, y no es la misma. Es la que empieza en ${lugarDe(tres)} si el secreto es 3 y en ${lugarDe(cinco)} si es 5. Quien mida luego cuánto se tarda en leer cada una sabrá cuál es el secreto sin haberlo leído. Es la idea del ataque Spectre, publicado en 2018.`,
  },
  horizonte: 25,
  fotogramas: [8, 11, 13, 17],
};

function lugarDe({ huellas }: EstadoDeNucleo): string {
  const [linea = 0] = huellas;
  return `0x${(64 * linea).toString(16)}`;
}

const SUMAS_DE_ZEN4 = 6;
const sumasEnZen4 = (cuentas: number): string =>
  bucleDeSumas(
    8,
    Array.from({ length: SUMAS_DE_ZEN4 }, (_, orden) => {
      const cuenta = `fa${String(orden % cuentas)}`;
      return `fadd.s ${cuenta}, ${cuenta}, ft0`;
    }),
    [],
  );

/** Estas sumas no tocan la memoria, y los tres niveles harían pesar dos megas a cada estado. */
const ZEN4_SIN_CACHE = { ...NUCLEO_ZEN4, cache: null };

export const enUnZen4: EscenaDeNucleo = {
  id: 'en-un-zen-4',
  titulo: 'Las mismas sumas en un Zen 4',
  invitacion:
    'Un núcleo con las cifras publicadas de Zen 4. Renombra seis por ciclo y tiene dos sumadores de coma flotante. Cada vuelta hace seis sumas. A un lado, en una sola cuenta; al otro, en seis. Mira cuánto se llena el búfer en cada uno.',
  configuracion: { ...ZEN4_SIN_CACHE, programa: sumasEnZen4(1), registros: SUMANDOS },
  comparar: {
    rotulos: ['Una cuenta', 'Seis cuentas'],
    configuracion: { ...ZEN4_SIN_CACHE, programa: sumasEnZen4(SUMAS_DE_ZEN4), registros: SUMANDOS },
  },
  prediccion: {
    pregunta: '¿Cuántas cuentas separadas hacen falta para que no descansen dos sumadores de 3 ciclos?',
    opciones: ['2, una por sumador', '3, una por ciclo', '6'],
    segun: 'las-dos-historias',
    correcta: ([, { estado }]) => [2, 3, 6].indexOf(sumasALaVez(estado.configuracion)),
    explicacion: ([{ estado: una }, { estado: seis }]) =>
      `Hacen falta ${String(sumasALaVez(seis.configuracion))}, dos sumas nuevas por ciclo durante los 3 que tarda la primera en dar su resultado. Con seis cuentas el programa acaba en ${ciclos(seis.ciclo)} y con una en ${String(una.ciclo)}. Antes de la primera suma hay 13 ciclos que se van en llenar la entrada, y en un bucle de verdad, con miles de vueltas, no se notan.`,
  },
  horizonte: 120,
  fotogramas: [10, 24, 111],
};

/** Las sumas que caben en marcha: tantas como sumadores por los ciclos que tarda cada una. */
function sumasALaVez({ puertos, latencias }: ConfiguracionDeNucleo): number {
  const sumadores = puertos.filter(({ clases }) => clases.includes('flotante-suma')).length;
  return sumadores * latencias['flotante-suma'];
}

const PRODUCTO_ESCALAR = lineas(
  'li s0, 0x2000',
  'li t0, 4',
  'li a0, 0',
  'bucle:',
  'lw t1, 0(s0)',
  'lw t2, 16(s0)',
  'mul t3, t1, t2',
  'add a0, a0, t3',
  'addi s0, s0, 4',
  'addi t0, t0, -1',
  'bnez t0, bucle',
  'sw a0, 16(s0)',
);

export const libre: EscenaDeNucleo = {
  id: 'libre',
  titulo: 'Tu programa y tu núcleo',
  invitacion:
    'Este bucle multiplica dos listas de cuatro números y suma los productos. Cambia el programa, quita sitio en el búfer, añade un puerto o alarga una latencia, y busca qué es lo que frena.',
  configuracion: {
    ...NUCLEO_PEQUENO,
    programa: PRODUCTO_ESCALAR,
    datos: [3, 5, 8, 13, 2, 4, 6, 8, 0],
    prevision: 'dos-bits',
    cache: CACHE_PEQUENA,
  },
  horizonte: 60,
  fotogramas: [5, 12, 30, 35],
};

export const escenas = [
  laQueSeAdelanta,
  elMismoNombreDosVeces,
  cadenaOAbanico,
  seRetiraEnOrden,
  unFalloLargoEnMedio,
  antesDeLlegarALaMemoria,
  loQueSeTira,
  enUnZen4,
  libre,
] as const;
