/** Las escenas de la mesa `mapa`. Las respuestas salen siempre del motor. */
import type { Escenario, Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { cantidad, numero } from '../comun/textos.ts';
import { FUERA } from './codigo.ts';
import type { Archivo, Objeto } from './codigo.ts';
import { SECCIONES, SEGMENTOS, marcoDe, seccionDe } from './colocar.ts';
import type { Compilador } from './colocar.ts';
import type { AccionDeMapa, ConfiguracionDeMapa, EstadoDeMapa, Paso } from './motor.ts';
import { enBytes, enElMarco, sitioDe } from './narrar.ts';
import { bytesEnElArchivo } from './piezas.ts';

type Escena = Escenario<ConfiguracionDeMapa, EstadoDeMapa, AccionDeMapa>;
type UnFinal = Final<EstadoDeMapa>;
type Detalles = Omit<Objeto, 'nombre' | 'donde' | 'tipo' | 'valor'>;

const con =
  (valor: Objeto['valor']) =>
  (donde: string, tipo: Objeto['tipo'], nombre: string, detalles: Detalles = {}): Objeto => ({
    nombre,
    donde,
    tipo,
    valor,
    ...detalles,
  });
const conValor = con('otro');
const sinValor = con('ninguno');
const recibe = (donde: string, tipo: Objeto['tipo'], nombre: string): Objeto =>
  sinValor(donde, tipo, nombre, { parametro: true });

const coloca = (nombre: string): Paso => ({ tipo: 'colocar', nombre });
const llama = (funcion: string): Paso => ({ tipo: 'llamar', funcion });
const VUELVE: Paso = { tipo: 'volver' };
const crea = (nombre: string): Paso => ({ tipo: 'hilo', nombre });
const PROYECTA: readonly Paso[] = SEGMENTOS.map(({ id }) => ({ tipo: 'proyectar', segmento: id }));
/** Buscar sitio a todo lo del archivo, en el orden en que está escrito. */
const colocaTodo = ({ objetos, funciones }: Archivo): readonly Paso[] => [
  ...objetos.filter(({ donde }) => donde === FUERA).map(({ nombre }) => coloca(nombre)),
  ...funciones.flatMap(({ nombre: funcion }) => [
    coloca(funcion),
    ...objetos
      .filter(({ donde, almacen }) => donde === funcion && almacen !== undefined)
      .map(({ nombre }) => coloca(nombre)),
  ]),
];

/** `{ iva: [], main: ['iva'] }`: cada función y a cuáles llama. */
const archivo = (
  funciones: Readonly<Record<string, readonly string[]>>,
  ...objetos: readonly Objeto[]
): Archivo => ({
  funciones: Object.entries(funciones).map(([nombre, llaman]) => ({ nombre, llama: llaman })),
  objetos,
});
const compilar = (
  suyo: Archivo,
  guion: readonly Paso[],
  compilador: Compilador = 'gcc',
): ConfiguracionDeMapa => ({ archivo: suyo, compilador, guion });

const objetoDe = ({ estado }: UnFinal, nombre: string): Objeto | undefined =>
  estado.archivo.objetos.find((uno) => uno.nombre === nombre);
const sitioFinal = (final: UnFinal, nombre: string): string => {
  const objeto = objetoDe(final, nombre);
  return objeto === undefined ? '' : sitioDe(objeto, final.estado.compilador);
};
/** La dirección de una local de la última llamada, contada desde el primer marco. */
const direccionEnLaPila = ({ estado }: UnFinal, nombre: string): number => {
  const marco = estado.marcos.at(-1);
  const desde = marco?.objetos.find((uno) => uno.nombre === nombre)?.desde ?? 0;
  return (marco?.base ?? 0) + desde;
};

/** Dónde quedaría una local si a su función se llegara por ese camino, contado desde el primer marco. */
const direccionPorElCamino = (
  { estado: { archivo: suyo, compilador } }: UnFinal,
  camino: readonly string[],
  [funcion, nombre]: readonly [string, string],
): number => {
  const base = camino.reduce((altura, una) => altura - marcoDe(suyo, una, compilador).reserva - 16, 0);
  const desde = marcoDe(suyo, funcion, compilador).objetos.find((uno) => uno.nombre === nombre)?.desde ?? 0;
  return base + desde;
};

const DE_TODO = archivo(
  { main: [] },
  sinValor(FUERA, 'int', 'pedidos'),
  conValor(FUERA, 'int', 'limite'),
  conValor(FUERA, 'int', 'maximo', { constante: true }),
  conValor(FUERA, 'texto', 'saludo'),
  conValor('main', 'int', 'veces', { almacen: 'static' }),
  conValor('main', 'int', 'total'),
  conValor('main', 'int', 'fijo', { constante: true }),
  conValor('main', 'puntero', 'copia'),
);

const conTabla = (valor: Objeto['valor']): ConfiguracionDeMapa => {
  const suyo = archivo({ main: [] }, con(valor)(FUERA, 'char', 'tabla', { cuantos: 2 ** 20 }));
  return compilar(suyo, [...colocaTodo(suyo), ...PROYECTA]);
};

const TRES_LLAMADAS = archivo(
  { iva: [], precio: ['iva'], main: ['precio', 'iva'] },
  recibe('iva', 'long', 'base'),
  conValor('iva', 'int', 'tasa'),
  recibe('precio', 'int', 'unidades'),
  recibe('precio', 'long', 'centimos'),
  conValor('precio', 'long', 'parcial'),
  conValor('main', 'int', 'cesta'),
);

const VARIADO = archivo(
  { main: [] },
  conValor(FUERA, 'int', 'limite'),
  sinValor(FUERA, 'long', 'pedidos'),
  conValor(FUERA, 'double', 'precio', { constante: true }),
  conValor(FUERA, 'texto', 'nombre', { constante: true }),
  conValor(FUERA, 'int', 'intentos', { almacen: 'hilo' }),
  sinValor(FUERA, 'int', 'fallos', { almacen: 'hilo' }),
);

const conHilos = (almacen: 'hilo' | 'static'): ConfiguracionDeMapa => {
  const suyo = archivo(
    { main: [] },
    conValor(FUERA, 'int', 'intentos', { almacen }),
    sinValor(FUERA, 'int', 'total'),
  );
  return compilar(suyo, [...colocaTodo(suyo), ...PROYECTA, llama('main'), crea('a'), crea('b')]);
};

const LIBRE = archivo(
  { contar: [], main: ['contar'] },
  conValor(FUERA, 'int', 'limite'),
  sinValor(FUERA, 'long', 'suma'),
  conValor(FUERA, 'texto', 'saludo'),
  recibe('contar', 'int', 'paso'),
  conValor('contar', 'int', 'veces', { almacen: 'static' }),
  conValor('contar', 'puntero', 'copia'),
  sinValor('main', 'char', 'linea', { cuantos: 40 }),
  conValor('main', 'int', 'total'),
);

const CONSTANTES = archivo(
  { main: [] },
  conValor(FUERA, 'int', 'maximo', { constante: true }),
  conValor(FUERA, 'texto', 'saludo', { constante: true }),
  conValor('main', 'int', 'fijo', { constante: true }),
);

const direccionEnElMarco = ({ estado }: UnFinal, nombre: string): number =>
  estado.marcos.at(-1)?.objetos.find((uno) => uno.nombre === nombre)?.desde ?? 0;

const copiasDe = ({ estado }: UnFinal, nombre: string): number => {
  const objeto = estado.archivo.objetos.find((uno) => uno.nombre === nombre);
  return objeto?.almacen === 'hilo' ? 1 + estado.hilos.length : 1;
};
const conAlgo = ({ estado }: UnFinal): number =>
  SECCIONES.filter(
    (seccion) =>
      seccion === 'text' ||
      estado.archivo.objetos.some((uno) => seccionDe(uno, estado.compilador) === seccion),
  ).length;

export const escenariosDeMapa: readonly [Escena, ...Escena[]] = [
  {
    id: 'donde-cae-cada-una',
    titulo: 'Dónde cae cada una',
    invitacion:
      'Ocho declaraciones y ocho sitios que no se nombran en ninguna parte del código. Antes de cada paso, señala dónde crees que va a caer.',
    configuracion: compilar(DE_TODO, [...colocaTodo(DE_TODO), llama('main')]),
    horizonte: 7,
    fotogramas: [2, 4, 7],
    prediccion: {
      pregunta: '¿Dónde acaba `fijo`, que es `const` y está declarada dentro de `main`?',
      opciones: ['En `.rodata`, con las demás constantes', 'En la pila, con las demás de `main`'],
      segun: 'esta-historia',
      correcta: ([final]) => (sitioFinal(final, 'fijo') === 'la pila' ? 1 : 0),
      explicacion: ([final]) =>
        `Va a ${sitioFinal(final, 'fijo')}. \`const\` dice que tú no vas a cambiarla. El sitio lo decide cuánto vive, y \`fijo\` vive lo que dura la llamada. \`maximo\` también es \`const\`, pero vive tanto como el programa, y está en ${sitioFinal(final, 'maximo')}.`,
    },
  },
  {
    id: 'los-ceros-no-ocupan',
    titulo: 'Los ceros no ocupan',
    invitacion:
      'Dos programas con el mismo array de un mebibyte. En el segundo, el primer elemento vale 1. Compara lo que ocupa cada ejecutable en el disco.',
    configuracion: conTabla('ninguno'),
    comparar: { rotulos: ['Sin valor inicial', 'Con un 1 al principio'], configuracion: conTabla('otro') },
    horizonte: 6,
    fotogramas: [1, 6],
    prediccion: {
      pregunta: '¿Cuánto crecen los datos del archivo por poner un 1 en el primer elemento?',
      opciones: ['1 byte', '4096 bytes, una página', '1 MiB, el array entero'],
      segun: 'las-dos-historias',
      correcta: ([sin, conUno]) =>
        [1, 4096, 2 ** 20].indexOf(bytesEnElArchivo(conUno.estado) - bytesEnElArchivo(sin.estado)),
      explicacion: ([sin, conUno]) =>
        `Sin valor inicial, el array va a ${sitioFinal(sin, 'tabla')} y el archivo solo apunta cuánto mide: ocupa ${enBytes(bytesEnElArchivo(sin.estado))}. Con un solo elemento distinto de cero va entero a ${sitioFinal(conUno, 'tabla')}, con todos sus ceros escritos: ${enBytes(bytesEnElArchivo(conUno.estado))}. En la memoria, los dos miden lo mismo.`,
    },
  },
  {
    id: 'tres-llamadas-en-la-pila',
    titulo: 'Tres llamadas en la pila',
    invitacion:
      '`main` llama a `precio`, `precio` llama a `iva`, y después `main` llama a `iva` directamente. Mira qué hay debajo de cada marco y qué queda al volver.',
    configuracion: compilar(TRES_LLAMADAS, [
      llama('main'),
      llama('precio'),
      llama('iva'),
      VUELVE,
      VUELVE,
      llama('iva'),
    ]),
    horizonte: 6,
    fotogramas: [1, 3, 6],
    prediccion: {
      pregunta: '¿Dónde está `tasa` la segunda vez que se llama a `iva`?',
      opciones: ['En la misma dirección que la primera', 'En una más baja', 'En una más alta'],
      segun: 'esta-historia',
      correcta: ([final]) => {
        const segunda = direccionEnLaPila(final, 'tasa');
        const primera = direccionPorElCamino(final, ['main', 'precio'], ['iva', 'tasa']);
        return segunda === primera ? 0 : segunda < primera ? 1 : 2;
      },
      explicacion: ([final]) =>
        `La primera vez estaba ${numero(-direccionPorElCamino(final, ['main', 'precio'], ['iva', 'tasa']))} bytes por debajo del primer marco, y la segunda, ${numero(-direccionEnLaPila(final, 'tasa'))}. Una variable local no tiene una dirección propia: su sitio se cuenta desde el marco, y el marco depende de quién haya llamado antes. Esta vez no está \`precio\` en medio.`,
    },
  },
  {
    id: 'secciones-y-segmentos',
    titulo: 'Secciones en el disco, segmentos en la memoria',
    invitacion:
      'Primero se reparte todo en secciones, que es lo que mira el enlazador. Después el cargador lo lleva a la memoria sin mirar ninguna: solo conoce segmentos.',
    configuracion: compilar(VARIADO, [...colocaTodo(VARIADO), ...PROYECTA]),
    horizonte: 11,
    fotogramas: [7, 9, 11],
    prediccion: {
      pregunta: '¿En cuántos segmentos llegan a la memoria las secciones de este programa?',
      opciones: [
        'En uno por sección',
        'En menos: van juntas las que tienen los mismos permisos',
        'En uno solo',
      ],
      segun: 'esta-historia',
      correcta: ([final]) => {
        const proyectados = final.estado.proyectados.length;
        return proyectados === 1 ? 2 : proyectados < conAlgo(final) ? 1 : 0;
      },
      explicacion: ([final]) =>
        `Hay ${numero(conAlgo(final))} secciones con algo de este programa y ${numero(final.estado.proyectados.length)} segmentos, contando el de las cabeceras. Los permisos se ponen por páginas enteras, así que lo que pide los mismos permisos va junto. Entre los datos va también \`.data.rel.ro\`, porque alguien tiene que escribir en ella una vez. \`.tbss\` no llega en ninguno: sus ceros van en la copia de cada hilo.`,
    },
  },
  {
    id: 'cada-hilo-la-suya',
    titulo: 'Cada hilo, la suya',
    invitacion:
      'El programa crea dos hilos. Compara `intentos` cuando es de cada hilo y cuando es `static`, y fíjate en que `total` no cambia.',
    configuracion: conHilos('hilo'),
    comparar: { rotulos: ['`_Thread_local`', '`static`'], configuracion: conHilos('static') },
    horizonte: 10,
    fotogramas: [1, 8, 10],
    prediccion: {
      pregunta: '¿Cuántas copias de `intentos` hay en la memoria cuando están los dos hilos en marcha?',
      opciones: ['Una', 'Dos', 'Tres'],
      segun: 'esta-historia',
      correcta: ([final]) => copiasDe(final, 'intentos') - 1,
      explicacion: ([final]) =>
        `Hay ${cantidad(copiasDe(final, 'intentos'), 'copia', 'copias')}: el hilo principal también tiene la suya. En \`.tdata\` está además el molde del que salen todas, que no usa nadie. Con \`static\` habría una sola, y los tres hilos escribirían en el mismo sitio.`,
    },
  },
  {
    id: 'una-constante-que-se-escribe',
    titulo: 'Una constante que alguien tiene que escribir',
    invitacion:
      'Las tres son `const` y las tres acaban en sitios distintos. En una de ellas escribe el enlazador dinámico antes de que empiece `main`.',
    configuracion: compilar(CONSTANTES, [...colocaTodo(CONSTANTES), ...PROYECTA, llama('main')]),
    horizonte: 8,
    fotogramas: [1, 2, 8],
    prediccion: {
      pregunta: '¿Por qué no puede estar `saludo` en `.rodata`, si es constante?',
      opciones: [
        'Porque ocupa más que `maximo`',
        'Porque la dirección que guarda no se sabe hasta que se carga el programa',
        'Porque un puntero no puede ser constante',
      ],
      segun: 'esta-historia',
      correcta: ([final]) => (sitioFinal(final, 'saludo') === '`.data.rel.ro`' ? 1 : 0),
      explicacion: ([final]) =>
        `El ejecutable se puede cargar en cualquier dirección, y cambia de una ejecución a otra. El texto sí está en ${sitioFinal(final, 'maximo')}, pero su dirección hay que calcularla y escribirla al cargar. Por eso \`saludo\` va a ${sitioFinal(final, 'saludo')}, que pasa a ser de solo lectura cuando se ha terminado de escribir.`,
    },
  },
  {
    id: 'cada-compilador-a-su-manera',
    titulo: 'Cada compilador, a su manera',
    invitacion:
      'La misma función compilada con GCC y con Clang, sin optimizar. Compara el sitio de cada nombre.',
    configuracion: compilar(TRES_LLAMADAS, [llama('main'), llama('precio')], 'gcc'),
    comparar: {
      rotulos: ['GCC', 'Clang'],
      configuracion: compilar(TRES_LLAMADAS, [llama('main'), llama('precio')], 'clang'),
    },
    horizonte: 2,
    fotogramas: [1, 2],
    prediccion: {
      pregunta: '¿Está `parcial` a la misma distancia de `%rbp` con los dos?',
      opciones: ['Sí, la fija el ABI', 'No, cada uno la pone donde quiere'],
      segun: 'las-dos-historias',
      correcta: ([gcc, clang]) =>
        direccionEnElMarco(gcc, 'parcial') === direccionEnElMarco(clang, 'parcial') ? 0 : 1,
      explicacion: ([gcc, clang]) =>
        `GCC la pone en \`${enElMarco(direccionEnElMarco(gcc, 'parcial'))}\` y Clang en \`${enElMarco(direccionEnElMarco(clang, 'parcial'))}\`, porque uno empieza por las locales y el otro por los parámetros. El ABI fija lo que tienen que compartir dos funciones que no se conocen, que es la dirección de retorno, los registros y la alineación de la pila. Lo de dentro del marco es asunto de cada uno.`,
    },
  },
  {
    id: 'libre',
    titulo: 'Libre',
    invitacion:
      'Pulsa una declaración y cámbiale el `static`, el `const`, el valor inicial o el sitio donde está escrita. Todo se rehace al momento.',
    configuracion: compilar(LIBRE, [
      ...colocaTodo(LIBRE),
      ...PROYECTA,
      llama('main'),
      llama('contar'),
      crea('a'),
      VUELVE,
    ]),
    horizonte: 40,
    fotogramas: [4, 10, 13],
  },
];
