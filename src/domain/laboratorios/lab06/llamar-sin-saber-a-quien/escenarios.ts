/** Las escenas de la mesa. Las respuestas y las cifras de las explicaciones salen de lo que hace el motor. */
import type { Escenario } from '../../nucleo/motor.ts';
import { escribirNumero } from '../comun/bytes.ts';
import { tiposDe } from '../comun/figuras.ts';
import type { Figura } from '../comun/figuras.ts';
import { contar, enumerar } from '../comun/frases.ts';
import { trozoDeMalloc } from '../comun/monton.ts';
import { copiasDelBucle, memoriaDeLosDatos, memoriaDeLosTipos, tamanoDelObjeto } from './cuentas.ts';
import type { Estado } from './estado.ts';
import type { Franja } from './maquina.ts';
import type { Accion } from './sucesos.ts';
import type { Configuracion, Modo } from './tipos.ts';

export type EscenarioDeLlamadas = Escenario<Configuracion, Estado, Accion>;

const circulo = (r: number): Figura => ({ tipo: 'circulo', medidas: [r] });
const rectangulo = (ancho: number, alto: number): Figura => ({ tipo: 'rectangulo', medidas: [ancho, alto] });
const triangulo = (base: number, altura: number): Figura => ({ tipo: 'triangulo', medidas: [base, altura] });

const SIN_SABER: readonly [Modo, ...Modo[]] = [
  { lenguaje: 'c', llamada: 'tabla' },
  { lenguaje: 'cpp', llamada: 'virtual' },
  { lenguaje: 'java', llamada: 'virtual' },
  { lenguaje: 'rust', llamada: 'dyn' },
];

const SABIENDO: readonly [Modo, ...Modo[]] = [
  { lenguaje: 'c', llamada: 'directa' },
  { lenguaje: 'cpp', llamada: 'final' },
  { lenguaje: 'java', llamada: 'final' },
  { lenguaje: 'rust', llamada: 'generico' },
];

const DE_SERIE: Configuracion = {
  franjas: SIN_SABER,
  figuras: [circulo(1), rectangulo(2, 3), circulo(2)],
  operaciones: 1,
  familia: 'forma',
  ajuste: true,
};

const cadena = ({ llamada }: Franja): number => llamada.cadena;
const deTodas = ({ franjas }: Estado, medida: (franja: Franja) => number): readonly number[] =>
  franjas.map(medida);

/** Los nombres de las franjas en las que una cuenta cambia de una historia a otra. */
const cambian = (una: Estado, otra: Estado, medida: (franja: Franja) => number): readonly Franja[] =>
  una.franjas.filter((franja, posicion) => {
    const pareja = otra.franjas[posicion];
    return pareja !== undefined && medida(franja) !== medida(pareja);
  });

/** «C++ pasa de 5 pasos a 6 y Java, de 6 a 8». */
function contarCambios(
  una: Estado,
  otra: Estado,
  medida: (franja: Franja) => number,
  unidad: string,
): string {
  const frases = cambian(una, otra, medida).map((franja, posicion) => {
    const despues = otra.franjas.find(({ id }) => id === franja.id);
    const hasta = despues === undefined ? 0 : medida(despues);
    return posicion === 0
      ? `${franja.nombre} pasa de ${medida(franja)} ${unidad} a ${hasta}`
      : `${franja.nombre}, de ${medida(franja)} a ${hasta}`;
  });
  return enumerar(frases);
}

const unaLlamadaCuatroCaminos: EscenarioDeLlamadas = {
  id: 'una-llamada-cuatro-caminos',
  titulo: 'Una llamada, cuatro caminos',
  invitacion:
    'La misma lista de figuras y la misma línea, `figura.area()`, en cuatro lenguajes. Cada paso es una lectura que ha tenido que esperar a la anterior, o un salto. Mira dónde está cada uno cuando el primero llega a la función.',
  configuracion: DE_SERIE,
  horizonte: 24,
  fotogramas: [0, 1, 2, 3, 7],
  prediccion: {
    pregunta: '¿Quién llega antes a la función?',
    opciones: ['C', 'C++', 'Java', 'Rust', 'Llegan todos a la vez'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const cadenas = deTodas(estado, cadena);
      const menor = Math.min(...cadenas);
      return cadenas.filter((una) => una === menor).length === 1 ? cadenas.indexOf(menor) : 4;
    },
    explicacion: ([{ estado }]) => {
      const [c = 0, cpp = 0, java = 0, rust = 0] = deTodas(estado, cadena);
      const deC = c === cpp ? `C y C++, ${c}` : `C, ${c}; C++, ${cpp}`;
      const [enC = 0, , , enRust = 0] = estado.franjas.map(({ mundo }) => mundo.bytesPorElemento ?? 0);
      return `Rust necesita ${rust} lecturas seguidas; ${deC}; Java, ${java}. En Rust la dirección de la tabla va en la lista, al lado de la del objeto, y las dos se leen a la vez. A cambio, cada elemento de la lista ocupa ${enRust} bytes, y en C son ${enC}. Java da un rodeo más porque su tabla lleva a la ficha del método, y es la ficha la que sabe dónde está el código compilado: así la JVM puede volver a compilarlo sin tocar ninguna tabla. Además, el bucle no busca él: salta antes a un trozo de código que reparte las llamadas.`;
    },
  },
};

const dondeGuardaCadaUnoLaTabla: EscenarioDeLlamadas = {
  id: 'donde-guarda-cada-uno-la-tabla',
  titulo: 'Quién paga por cada función nueva',
  invitacion:
    'Las figuras tenían una función, `area`, y ahora tienen cuatro. En C, esta vez, cada figura lleva dentro las direcciones de las suyas. Compara el tamaño de los objetos con el de las tablas.',
  configuracion: {
    ...DE_SERIE,
    franjas: [
      { lenguaje: 'c', llamada: 'funcion-en-el-objeto' },
      { lenguaje: 'cpp', llamada: 'virtual' },
      { lenguaje: 'java', llamada: 'virtual' },
      { lenguaje: 'rust', llamada: 'dyn' },
    ],
  },
  comparar: {
    rotulos: ['Una función', 'Cuatro funciones'],
    configuracion: {
      ...DE_SERIE,
      operaciones: 4,
      franjas: [
        { lenguaje: 'c', llamada: 'funcion-en-el-objeto' },
        { lenguaje: 'cpp', llamada: 'virtual' },
        { lenguaje: 'java', llamada: 'virtual' },
        { lenguaje: 'rust', llamada: 'dyn' },
      ],
    },
  },
  horizonte: 24,
  fotogramas: [0, 3],
  prediccion: {
    pregunta: '¿Qué objetos crecen al pasar de una función a cuatro?',
    opciones: ['Solo los de C', 'Los de C y los de C++', 'Los de los cuatro', 'Ninguno'],
    segun: 'las-dos-historias',
    correcta: ([{ estado: una }, { estado: cuatro }]) => {
      const crecen = cambian(una, cuatro, (franja) => tamanoDelObjeto(franja, 1)).map(({ id }) => id);
      return ['c', 'c,cpp', 'c,cpp,java,rust', ''].indexOf(crecen.join(','));
    },
    explicacion: ([{ estado: una }, { estado: cuatro }]) => {
      const [antes] = una.franjas;
      const [despues] = cuatro.franjas;
      const [, cpp = 0, java = 0, rust = 0] = cuatro.franjas.map(
        (franja, posicion) => memoriaDeLosTipos(franja) - memoriaDeLosTipos(una.franjas[posicion] ?? franja),
      );
      const [medida = 0, medidaDespues = 0] = [antes, despues].map((franja) =>
        franja === undefined ? 0 : tamanoDelObjeto(franja, 1),
      );
      const crece = medidaDespues - medida;
      const creceElTrozo = trozoDeMalloc(medidaDespues) - trozoDeMalloc(medida);
      return `El círculo de C pasa de ${medida} a ${medidaDespues} bytes, y lo mismo cada figura que se cree. Los otros tres guardan las direcciones una sola vez por tipo: entre las dos clases, las tablas crecen ${cpp} bytes en C++, ${rust} en Rust y al menos ${java} en Java, donde cada método nuevo trae además su ficha y su bytecode, que aquí no se cuenta. En C, con mil círculos son ${escribirNumero(1000 * crece)} bytes de direcciones repetidas. El montón crece algo menos, ${escribirNumero(1000 * creceElTrozo)}, porque una parte cae en el sitio que \`malloc\` dejaba sin usar. Lo que gana C es leer una palabra menos en cada llamada.`;
    },
  },
};

const despachoEnC: EscenarioDeLlamadas = {
  id: 'despacho-en-c',
  titulo: 'La tabla virtual, escrita a mano',
  invitacion:
    'Un programa en C con su `struct` de operaciones y el mismo en C++ con `virtual`. Sigue las dos franjas a la vez y busca en qué se distinguen las instrucciones.',
  configuracion: {
    ...DE_SERIE,
    operaciones: 3,
    franjas: [
      { lenguaje: 'c', llamada: 'tabla' },
      { lenguaje: 'cpp', llamada: 'virtual' },
    ],
  },
  horizonte: 18,
  fotogramas: [0, 2, 3],
  prediccion: {
    pregunta: '¿Cuántas lecturas se ahorra en cada llamada quien escribe la tabla a mano?',
    opciones: ['Ninguna: leen lo mismo', 'Una', 'Dos', 'Al revés: a mano se lee más'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const [aMano = 0, conVirtual = 0] = deTodas(estado, ({ llamada }) => llamada.lecturas);
      return conVirtual < aMano ? 3 : conVirtual - aMano;
    },
    explicacion: ([{ estado }]) => {
      const [enC = 0, enCpp = 0] = deTodas(estado, ({ llamada }) => llamada.lecturas);
      const [tablasDeC = 0, tablasDeCpp = 0] = deTodas(estado, memoriaDeLosTipos);
      return `${enC === enCpp ? `Las dos leen ${enC} palabras` : `C lee ${enC} palabras y C++, ${enCpp}`}: el elemento de la lista, la tabla y la función. El puntero escondido de C++ ocupa el mismo sitio que el puntero a la tabla de C. Las instrucciones se distinguen en un número: C termina en \`call [rax]\` y C++, en \`call [rax+0x10]\`, porque delante de \`area\` van los dos destructores. Con ellos, la distancia al principio del objeto y la descripción del tipo, las tablas de C++ ocupan ${tablasDeCpp} bytes entre las dos clases; las de C, ${tablasDeC}. La diferencia grande está en quién se equivoca: en C hay que acordarse de poner la tabla en cada figura, y nada avisa si es la de otra.`;
    },
  },
};

const dosBases: EscenarioDeLlamadas = {
  id: 'dos-bases',
  titulo: 'Una figura que es dos cosas',
  invitacion:
    'Cada figura es ahora un `Nombrado`, con su `id`, y después una `Forma`. En la lista siguen siendo formas. Fíjate en a qué byte del objeto apunta cada lenguaje y qué hace falta para volver al principio.',
  configuracion: { ...DE_SERIE, familia: 'nombrado-y-forma' },
  comparar: {
    rotulos: ['`Nombrado` y `Forma`', 'Solo `Forma`'],
    configuracion: DE_SERIE,
  },
  horizonte: 30,
  fotogramas: [0, 3, 5],
  prediccion: {
    pregunta: '¿En qué lenguajes hacen falta ahora más pasos para llegar a los datos de la figura?',
    opciones: ['En ninguno', 'Solo en C++', 'En C++ y en Java', 'En los cuatro'],
    segun: 'las-dos-historias',
    correcta: ([{ estado: dos }, { estado: una }]) => {
      const masLentos = cambian(una, dos, ({ pasos }) => pasos).map(({ id }) => id);
      return ['', 'cpp', 'cpp,java', 'c,cpp,java,rust'].indexOf(masLentos.join(','));
    },
    explicacion: ([{ estado: dos }, { estado: una }]) =>
      `${contarCambios(una, dos, ({ pasos }) => pasos, 'pasos')}. En C++ la lista apunta al centro del objeto, donde empieza la parte \`Forma\`, y su tabla lleva a un trozo de código que resta 16 a la dirección antes de seguir. En Java solo se hereda de una clase, así que \`Forma\` pasa a ser una interfaz: su sitio en la clase cambia de una clase a otra y hay que buscarlo cada vez. C hace la misma resta que C++, pero la escribe el programador dentro de cada función y se junta con la lectura del campo. Rust tiene una tabla para cada rasgo y no nota nada.`,
  },
};

const ajusteDeThis: EscenarioDeLlamadas = {
  id: 'ajuste-de-this',
  titulo: 'El trozo de código que corrige `this`',
  invitacion:
    'La misma lista de formas con dos bases, solo en C++. En la otra historia, la tabla lleva derecha a `area` sin corregir la dirección. Sigue el registro `rdi` hasta que la función lee el radio.',
  configuracion: {
    ...DE_SERIE,
    franjas: [{ lenguaje: 'cpp', llamada: 'virtual' }],
    familia: 'nombrado-y-forma',
  },
  comparar: {
    rotulos: ['Con el ajuste', 'Sin el ajuste'],
    configuracion: {
      ...DE_SERIE,
      franjas: [{ lenguaje: 'cpp', llamada: 'virtual' }],
      familia: 'nombrado-y-forma',
      ajuste: false,
    },
  },
  horizonte: 18,
  fotogramas: [0, 4, 5, 6],
  prediccion: {
    pregunta: '¿Qué pasa si la tabla lleva derecha a la función?',
    opciones: [
      'La suma sale igual: son los mismos objetos',
      'Da otra suma y no avisa nadie',
      'Se llama a la función de otra figura',
    ],
    segun: 'las-dos-historias',
    correcta: ([{ estado: con }, { estado: sin }]) => (sin.franjas[0]?.suma === con.franjas[0]?.suma ? 0 : 1),
    explicacion: ([{ estado: con }, { estado: sin }]) =>
      `La suma da ${escribirNumero(sin.franjas[0]?.suma ?? 0)} en vez de ${escribirNumero(con.franjas[0]?.suma ?? 0)}. La función es la correcta, pero cree que el objeto empieza 16 bytes más allá, y donde espera el radio encuentra el tamaño del trozo siguiente de \`malloc\`. Leído como un \`double\`, ese entero es un número tan pequeño que el área se queda en cero. Ningún compilador deja la tabla así. Quien se salta la corrección es el programador: con un \`reinterpret_cast<Forma*>\`, o si guarda la figura en un \`void*\` y la recupera como \`Forma*\`. Entonces se mira la primera tabla en vez de la segunda y la llamada acaba en \`codigo\`, que ocupa ese hueco.`,
  },
};

const cuandoElCompiladorYaLoSabe: EscenarioDeLlamadas = {
  id: 'cuando-el-compilador-ya-lo-sabe',
  titulo: 'Cuando el compilador ya lo sabe',
  invitacion:
    'Ahora hay una lista para los círculos y otra para los rectángulos, y nadie puede heredar de ellos. Compara con la historia en la que el tipo solo se sabe al llegar a cada figura.',
  configuracion: { ...DE_SERIE, franjas: SABIENDO },
  comparar: { rotulos: ['El tipo se sabe', 'El tipo se pregunta'], configuracion: DE_SERIE },
  horizonte: 24,
  fotogramas: [0, 1, 2],
  prediccion: {
    pregunta: '¿Qué queda de la llamada cuando se sabe el tipo?',
    opciones: [
      'Un salto directo a la función, sin leer la tabla',
      'Nada: el cuerpo de `area` está copiado en el bucle',
      'Las mismas lecturas, porque el objeto no ha cambiado',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      if (deTodas(estado, ({ total }) => total.saltos).every((saltos) => saltos === 0)) return 1;
      return deTodas(estado, ({ total }) => total.cadena).some((una) => una > estado.franjas.length) ? 2 : 0;
    },
    explicacion: ([{ estado }]) => {
      const [c = 0, cpp = 0, java = 0, rust = 0] = deTodas(estado, (franja) => tamanoDelObjeto(franja, 1));
      return `No hay ni un salto en ninguna franja: el compilador ha puesto el producto dentro del bucle. Lo que no desaparece es lo que ya estaba en la memoria. Un círculo sigue ocupando ${c} bytes en C, ${cpp} bytes en C++ y ${java} en Java, con su puntero a la tabla o su cabecera, aunque nadie los lea. En Rust son ${rust}, los del radio, porque el objeto nunca supo de qué tipo era.`;
    },
  },
};

const virtualOPlantilla: EscenarioDeLlamadas = {
  id: 'virtual-o-plantilla',
  titulo: '`virtual` o una plantilla',
  invitacion:
    'Dos programas en C++ con las mismas cuatro figuras. Uno tiene una lista de `Forma*` y un bucle; el otro, una plantilla con una lista y un bucle por tipo. Mira la memoria que pide cada uno y dónde caen las figuras.',
  configuracion: {
    ...DE_SERIE,
    figuras: [circulo(1), rectangulo(2, 3), circulo(2), rectangulo(4, 1)],
    franjas: [
      { lenguaje: 'cpp', llamada: 'virtual' },
      { lenguaje: 'cpp', llamada: 'plantilla' },
    ],
  },
  horizonte: 24,
  fotogramas: [0, 1, 5],
  prediccion: {
    pregunta: '¿Qué versión pide menos memoria para las listas y las figuras?',
    opciones: ['La de `virtual`', 'La de la plantilla', 'Las dos lo mismo'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const [conVirtual = 0, conPlantilla = 0] = deTodas(estado, memoriaDeLosDatos);
      if (conVirtual === conPlantilla) return 2;
      return conVirtual < conPlantilla ? 0 : 1;
    },
    explicacion: ([{ estado }]) => {
      const [conVirtual = 0, conPlantilla = 0] = deTodas(estado, memoriaDeLosDatos);
      const [, bucles = 0] = deTodas(estado, copiasDelBucle);
      return `La de \`virtual\` pide ${conVirtual} bytes y la de la plantilla, ${conPlantilla}. Con \`virtual\`, cada figura es un trozo aparte de \`malloc\` y lleva su puntero a la tabla; con la plantilla van seguidas en su lista. Lo que se paga es código y libertad: hay ${contar(bucles, 'bucle compilado', 'bucles compilados')}, uno por tipo, y ya no se puede guardar un círculo al lado de un rectángulo ni recorrerlos en el orden en que llegaron.`;
    },
  },
};

const rustMonomorfizacionYDyn: EscenarioDeLlamadas = {
  id: 'rust-monomorfizacion-y-dyn',
  titulo: 'Una copia por tipo o una tabla',
  invitacion:
    'La misma función `sumar` escrita con `&[Box<dyn Forma>]` y con `&[F]`, donde `F: Forma`. En la segunda historia llega además un triángulo. Cuenta cuántas funciones `sumar` hay en cada franja.',
  configuracion: {
    ...DE_SERIE,
    figuras: [circulo(1), rectangulo(2, 3)],
    franjas: [
      { lenguaje: 'rust', llamada: 'dyn' },
      { lenguaje: 'rust', llamada: 'generico' },
    ],
  },
  comparar: {
    rotulos: ['Dos tipos', 'Tres tipos'],
    configuracion: {
      ...DE_SERIE,
      figuras: [circulo(1), rectangulo(2, 3), triangulo(4, 2)],
      franjas: [
        { lenguaje: 'rust', llamada: 'dyn' },
        { lenguaje: 'rust', llamada: 'generico' },
      ],
    },
  },
  horizonte: 18,
  fotogramas: [0, 2, 4],
  prediccion: {
    pregunta: '¿Cuántas copias de la función `sumar` genérica habrá con tres tipos?',
    opciones: ['Una', 'Dos', 'Tres'],
    segun: 'las-dos-historias',
    correcta: ([, { estado }]) =>
      estado.franjas[1] === undefined ? 0 : copiasDelBucle(estado.franjas[1]) - 1,
    explicacion: ([, { estado }]) => {
      const [conDyn = 0, generico = 0] = deTodas(estado, copiasDelBucle);
      const [bytesConDyn = 0, bytesGenerico = 0] = deTodas(estado, memoriaDeLosDatos);
      return `Hay ${contar(generico, 'copia', 'copias')}, una por tipo, y \`dyn\` sigue con ${conDyn === 1 ? 'una' : String(conDyn)}: un solo bucle que pregunta a la tabla en cada vuelta. Cada tipo nuevo cuesta un bucle más con el genérico y una tabla de 32 bytes con \`dyn\`. En el montón, las figuras del genérico ocupan ${bytesGenerico} bytes y las de \`dyn\`, ${bytesConDyn}. Las dos se escriben igual de fácil, y puedes cambiar de una a otra sin tocar \`Circulo\`.`;
    },
  },
};

const BORRANDO: Configuracion = {
  ...DE_SERIE,
  franjas: [
    { lenguaje: 'cpp', llamada: 'function' },
    { lenguaje: 'rust', llamada: 'dyn' },
  ],
};

/** Los tipos de figura que no caben dentro de su elemento y están sueltos en el montón. */
const deFuera = ({ franjas: [primera] }: Estado): string =>
  tiposDe(
    (primera?.mundo.visitas ?? [])
      .filter(({ objeto }) =>
        primera?.mundo.bloques.some(({ id, padre }) => id === objeto && padre === primera.id),
      )
      .map(({ figura }) => figura),
  ).join(',');

const borrarElTipoAMano: EscenarioDeLlamadas = {
  id: 'borrar-el-tipo-a-mano',
  titulo: 'Borrar el tipo a mano',
  invitacion:
    'Una `std::function<double()>` guarda cualquier cosa que se pueda llamar sin argumentos y devuelva un `double`. Aquí hay una lista de ellas al lado de la de `Box<dyn Forma>`, y ninguna figura hereda de nada. En la segunda historia cada una lleva además un `id` de ocho bytes. Mira dónde cae.',
  configuracion: BORRANDO,
  comparar: {
    rotulos: ['Solo las medidas', 'Con un `id`'],
    configuracion: { ...BORRANDO, familia: 'nombrado-y-forma' },
  },
  horizonte: 18,
  fotogramas: [0, 1, 4],
  prediccion: {
    pregunta: '¿Qué figuras dejan de caber dentro de su `std::function` al ponerles el `id`?',
    opciones: ['Ninguna', 'El rectángulo', 'Los círculos', 'Todas'],
    segun: 'las-dos-historias',
    correcta: ([, { estado }]) =>
      ['', 'rectangulo', 'circulo', 'circulo,rectangulo'].indexOf(deFuera(estado)),
    explicacion: ([{ estado: sin }, { estado: con }]) => {
      const [antes] = sin.franjas;
      const [despues, enRust] = con.franjas;
      if (antes === undefined || despues === undefined || enRust === undefined) return '';
      return `Dentro hay 16 bytes. El círculo pasa de ${tamanoDelObjeto(antes, 1)} bytes a ${tamanoDelObjeto(despues, 1)} y sigue cabiendo; el rectángulo, de ${tamanoDelObjeto(antes, 2)} a ${tamanoDelObjeto(despues, 2)}, y se va a su propio trozo de \`malloc\`. Nadie avisa de eso: se nota en la llamada, que lee una palabra más. El estándar recomienda que lo pequeño vaya dentro y no dice cuánto es pequeño: los 16 bytes son de la biblioteca de GCC, que además solo guarda dentro lo que se puede copiar byte a byte. A cambio de ${despues.mundo.bytesPorElemento ?? 0} bytes por elemento, el doble que en Rust, la dirección de la función está en la propia lista y se llega a ella con una lectura en vez de ${enRust.llamada.cadena}.`;
    },
  },
};

const libre: EscenarioDeLlamadas = {
  id: 'libre',
  titulo: 'Mesa libre',
  invitacion:
    'Pon las figuras que quieras, elige cómo llama cada lenguaje y cuántas funciones tiene una `Forma`. Toca la palabra que leerías tú si fueras el procesador.',
  configuracion: {
    ...DE_SERIE,
    figuras: [circulo(1), rectangulo(2, 3), triangulo(4, 2), circulo(2)],
    operaciones: 2,
  },
  horizonte: 40,
  fotogramas: [0, 3],
};

export const escenarios: readonly [EscenarioDeLlamadas, ...EscenarioDeLlamadas[]] = [
  unaLlamadaCuatroCaminos,
  dondeGuardaCadaUnoLaTabla,
  despachoEnC,
  dosBases,
  ajusteDeThis,
  cuandoElCompiladorYaLoSabe,
  virtualOPlantilla,
  rustMonomorfizacionYDyn,
  borrarElTipoAMano,
  libre,
];
