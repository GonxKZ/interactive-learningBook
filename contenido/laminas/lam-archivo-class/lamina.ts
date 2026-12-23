import type { Lamina } from '#dominio/anatomia/lamina.ts';

const JVMS = '09-2026-jvms27';
const FORMATO = { recurso: JVMS, lugar: '§4.1, pp. 76 y 77' };
const CONSTANTES = { recurso: JVMS, lugar: '§4.4' };
const CODIGO = { recurso: JVMS, lugar: '§4.7.3' };
const NOTAS = { recurso: JVMS, lugar: '§4.7.4, pp. 120 y 121' };

const lamina: Lamina = {
  id: 'lam-archivo-class',
  titulo: 'Los 498 bytes de Suma.class',
  pregunta: '¿Qué hay en el archivo, y cómo encuentra una instrucción el método que nombra?',
  omite: [
    'Es el archivo de `Suma`, compilado con `javac` 21. Otro compilador puede ordenar la tabla de otra manera y añadir o quitar atributos.',
    'De las 31 constantes se dibujan enteras las seis que hacen falta para llegar de la llamada al nombre `suma`. Las demás están, sin abrir.',
    'Los métodos `<init>` y `main` tienen por dentro lo mismo que `suma`, menos la nota para el verificador, que no necesitan porque no saltan.',
  ],
  fuentes: [FORMATO, CONSTANTES, CODIGO, NOTAS],
  piezas: [
    {
      id: 'cabecera',
      padre: null,
      nombre: 'Los ocho primeros bytes',
      categoria: 'norma',
      queEs: 'La firma del formato y su versión.',
      porQue: 'Con ellos se sabe si el resto se puede leer.',
      cita: FORMATO,
    },
    {
      id: 'cabecera/magia',
      padre: 'cabecera',
      nombre: 'CAFEBABE',
      ingles: 'magic',
      categoria: 'norma',
      queEs: 'Cuatro bytes fijos, `ca fe ba be`.',
      porQue: 'Un archivo que no empiece así no es de estos, se llame como se llame.',
      sinElla:
        'La máquina se pondría a leer como tabla de constantes una foto que alguien hubiera renombrado.',
    },
    {
      id: 'cabecera/version',
      padre: 'cabecera',
      nombre: 'La versión, 65.0',
      categoria: 'norma',
      queEs:
        'Dos números de dos bytes. En el archivo va delante el pequeño, `00 00 00 41`, y 41 en hexadecimal es 65.',
      porQue: 'Dice qué reglas sigue el archivo. La 65 es la de Java 21.',
      sinElla: 'Una máquina antigua se encontraría a mitad de lectura con algo que no conoce.',
    },
    {
      id: 'constantes',
      padre: null,
      nombre: 'La tabla de constantes',
      ingles: 'constant pool',
      categoria: 'norma',
      queEs: 'Treinta y una entradas en 294 bytes, del 10 al 303. Más de la mitad del archivo.',
      porQue: 'Los nombres se escriben una vez, y lo demás los señala con un número de dos bytes.',
      sinElla: 'Cada instrucción tendría que llevar escrito el nombre completo de lo que usa.',
      cita: CONSTANTES,
    },
    {
      id: 'constantes/metodo',
      padre: 'constantes',
      nombre: 'La 13, `Methodref`',
      categoria: 'norma',
      queEs: 'Un método de una clase. Son cinco bytes, uno para decir qué es y dos números, el 14 y el 15.',
      porQue: 'Es a lo que apunta la llamada de `main`.',
      sinElla: 'La llamada no sabría a quién llama.',
    },
    {
      id: 'constantes/clase',
      padre: 'constantes',
      nombre: 'La 14, `Class`',
      categoria: 'norma',
      queEs: 'Una clase. Solo lleva un número, el 16, donde está su nombre.',
      porQue: 'Cuando se use por primera vez, la máquina buscará la clase que se llama así.',
      sinElla: 'Habría un nombre de método, y ningún sitio en el que buscarlo.',
    },
    {
      id: 'constantes/nombre-y-tipo',
      padre: 'constantes',
      nombre: 'La 15, `NameAndType`',
      categoria: 'norma',
      queEs: 'Un nombre junto con un tipo. Lleva el 17 y el 18.',
      porQue: 'Puede haber varios métodos con el mismo nombre, y el tipo los distingue.',
      sinElla: 'No se sabría cuál de los métodos que se llaman igual es.',
    },
    {
      id: 'constantes/textos',
      padre: 'constantes',
      nombre: 'Las letras, `Utf8`',
      categoria: 'norma',
      queEs:
        'Aquí acaba el camino. La 16 dice `Suma`, la 17, `suma`, y la 18, `(II)I`. Cada una lleva delante cuánto mide.',
      porQue: 'Es lo único de la tabla que no señala a otra entrada, sin contar los números.',
      sinElla: 'Solo quedarían números que apuntan a números.',
    },
    {
      id: 'identidad',
      padre: null,
      nombre: 'Quién es la clase',
      categoria: 'norma',
      queEs:
        'Ocho bytes con sus permisos, su nombre, el de su padre y cuántas interfaces tiene. Todos menos el primero y el último son números de la tabla.',
      porQue:
        'Con el nombre se comprueba que es la que se pidió, y con el padre se sabe qué más hay que cargar.',
      cita: FORMATO,
    },
    {
      id: 'campos',
      padre: null,
      nombre: 'Los campos',
      categoria: 'norma',
      queEs: 'Dos bytes, y son un cero. `Suma` no tiene campos.',
      porQue:
        'Si los tuviera, estarían aquí con su nombre y su tipo. Lo que vale cada uno está en los objetos.',
      cita: FORMATO,
    },
    {
      id: 'metodos',
      padre: null,
      nombre: 'Los métodos',
      categoria: 'norma',
      queEs:
        'Tres, que ocupan del byte 314 al 487. Uno es `<init>`, el constructor, que ha puesto el compilador porque en el programa no hay ninguno.',
      porQue: 'Cada uno lleva sus permisos, su nombre, su tipo y sus atributos.',
      cita: { recurso: JVMS, lugar: '§4.6' },
    },
    {
      id: 'metodos/suma',
      padre: 'metodos',
      nombre: '`suma`',
      categoria: 'norma',
      queEs: 'Setenta y tres bytes, y quince de ellos son instrucciones.',
      porQue: 'El resto explica qué son esos quince.',
    },
    {
      id: 'metodos/suma/codigo',
      padre: 'metodos/suma',
      nombre: '`Code`',
      categoria: 'norma',
      queEs:
        'El atributo con las instrucciones. Delante de ellas van la altura de la pila y el número de variables, y detrás, la tabla de excepciones, que aquí está vacía.',
      porQue: 'Un método `abstract` no lo lleva, y así se nota que no hay nada que ejecutar.',
      sinElla: 'De `suma` se sabría cómo se llama y no qué hace.',
      termino: 'bytecode',
      cita: CODIGO,
    },
    {
      id: 'metodos/suma/codigo/notas',
      padre: 'metodos/suma/codigo',
      nombre: '`StackMapTable`',
      categoria: 'norma',
      queEs:
        'Un atributo dentro de otro. Tiene una nota, la del byte 13, con los tipos que tiene que haber allí.',
      porQue: 'Permite comprobar el método en una sola pasada.',
      sinElla: 'La máquina rechazaría la clase, porque `suma` salta a un sitio del que no se dice nada.',
      termino: 'verificador-de-bytecode',
      cita: NOTAS,
    },
    {
      id: 'metodos/suma/codigo/lineas',
      padre: 'metodos/suma/codigo',
      nombre: '`LineNumberTable`',
      categoria: 'norma',
      queEs: 'Qué línea de `Suma.java` corresponde a cada grupo de instrucciones.',
      porQue: 'Sale en los mensajes de error. La máquina no la necesita para nada más.',
    },
    {
      id: 'metodos/main',
      padre: 'metodos',
      nombre: '`main`',
      categoria: 'norma',
      queEs:
        'Está por dentro como `suma`. Entre sus instrucciones hay tres bytes, `b8 00 0d`, que son la llamada.',
      porQue: '`b8` es `invokestatic`, y `00 0d`, el 13. Desde ahí se llega al nombre `suma`.',
    },
    {
      id: 'atributos',
      padre: null,
      nombre: 'Los atributos de la clase',
      categoria: 'norma',
      queEs:
        'Diez bytes al final. Hay uno, `SourceFile`, que dice que esto salió de `Suma.java`. Si hubiera lambdas estaría aquí `BootstrapMethods`, con los métodos que preparan cada `invokedynamic`.',
      porQue: 'Cada uno lleva su nombre y su largo. Quien no conozca uno se lo salta.',
      cita: { recurso: JVMS, lugar: '§4.7' },
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'cabecera/version',
      hacia: 'metodos/suma/codigo/notas',
      explicacion: 'A partir de la 50 las notas hacen falta. En un archivo de 2004 no las habría.',
    },
    {
      tipo: 'precede',
      desde: 'cabecera/magia',
      hacia: 'cabecera/version',
      explicacion: 'Primero se mira si es un archivo de estos, y después, de cuáles.',
    },
    {
      tipo: 'apunta',
      desde: 'metodos/main',
      hacia: 'constantes/metodo',
      explicacion: 'Los dos últimos bytes de la llamada son el 13.',
    },
    {
      tipo: 'apunta',
      desde: 'constantes/metodo',
      hacia: 'constantes/clase',
      explicacion: 'En qué clase hay que buscar. La 14.',
    },
    {
      tipo: 'apunta',
      desde: 'constantes/metodo',
      hacia: 'constantes/nombre-y-tipo',
      explicacion: 'Qué hay que buscar en ella. La 15.',
    },
    {
      tipo: 'apunta',
      desde: 'constantes/clase',
      hacia: 'constantes/textos',
      explicacion: 'Su nombre está en la 16.',
    },
    {
      tipo: 'apunta',
      desde: 'constantes/nombre-y-tipo',
      hacia: 'constantes/textos',
      explicacion: 'El nombre está en la 17 y el tipo, en la 18.',
    },
    {
      tipo: 'apunta',
      desde: 'identidad',
      hacia: 'constantes/clase',
      explicacion: 'La clase que está en el archivo y la que nombra la llamada son la misma entrada, la 14.',
    },
    {
      tipo: 'apunta',
      desde: 'metodos/suma',
      hacia: 'constantes/textos',
      explicacion: 'Su nombre y su tipo son la 17 y la 18, las mismas letras que usa quien lo llama.',
    },
    {
      tipo: 'posee',
      desde: 'metodos/suma',
      hacia: 'metodos/suma/codigo',
      explicacion: 'Las instrucciones son de este método y de ningún otro.',
    },
    {
      tipo: 'describe',
      desde: 'metodos/suma/codigo/notas',
      hacia: 'metodos/suma/codigo',
      explicacion: 'Dice qué tipos hay al llegar a la instrucción del byte 13.',
    },
    {
      tipo: 'describe',
      desde: 'metodos/suma/codigo/lineas',
      hacia: 'metodos/suma/codigo',
      explicacion: 'Dice de qué línea ha salido cada instrucción.',
    },
    {
      tipo: 'precede',
      desde: 'campos',
      hacia: 'metodos',
      explicacion:
        'Nada dice en qué byte empieza cada parte. Para llegar a los métodos hay que leer lo de antes.',
    },
    {
      tipo: 'apunta',
      desde: 'atributos',
      hacia: 'constantes',
      explicacion: 'El nombre del atributo es la 30, y el del archivo, la 31.',
    },
  ],
  recorridos: [
    {
      id: 'de-la-llamada-al-metodo',
      titulo: 'De la llamada al método',
      pasos: [
        { pieza: 'metodos/main', texto: '`main` llama a `suma` con tres bytes. Dos de ellos son un 13.' },
        {
          pieza: 'constantes/metodo',
          texto: 'La 13 es un método. Para saber cuál hay que ir a la 14 y a la 15.',
        },
        { pieza: 'constantes/clase', texto: 'La 14 es una clase, y su nombre está en la 16.' },
        {
          pieza: 'constantes/nombre-y-tipo',
          texto: 'La 15 junta un nombre, el de la 17, con un tipo, el de la 18.',
        },
        { pieza: 'constantes/textos', texto: '`Suma`, `suma` y `(II)I`. Ya son letras.' },
        {
          pieza: 'metodos/suma',
          texto:
            'Con ellas se busca. Este método tiene por nombre la 17 y por tipo la 18, y es el que se pedía.',
        },
        { pieza: 'metodos/suma/codigo', texto: 'Estas son las instrucciones que se van a ejecutar.' },
      ],
    },
    {
      id: 'de-principio-a-fin',
      titulo: 'El archivo, de principio a fin',
      pasos: [
        { pieza: 'cabecera', texto: 'Los bytes del 0 al 7. Dicen que es un archivo class de Java 21.' },
        { pieza: 'constantes', texto: 'Del 8 al 303, contando los dos que dicen cuántas hay.' },
        { pieza: 'identidad', texto: 'Del 304 al 311. Es `Suma`, y hereda de `Object`.' },
        { pieza: 'campos', texto: 'El 312 y el 313. No hay ninguno.' },
        { pieza: 'metodos', texto: 'Del 314 al 487, con el constructor, `suma` y `main`.' },
        { pieza: 'atributos', texto: 'Del 488 al 497, y se acabó.' },
      ],
    },
  ],
};

export default lamina;
