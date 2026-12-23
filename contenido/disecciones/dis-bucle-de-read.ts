import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';
const DUARTE = '03-guia_curso-2009-duarte-pagecache';
const TLPI = '03-libro-2010-tlpi-04';

const texto = `char buf[4096];
ssize_t n;

while ((n = read(fd, buf, sizeof buf)) > 0) {
    total += n;
}
`;

const diseccion: Diseccion = {
  id: 'dis-bucle-de-read',
  titulo: 'El bucle que lee un archivo entero',
  pregunta: '¿Qué hace cada trozo de este `while`, y por qué lleva tantos paréntesis?',
  gramatica: 'c',
  texto,
  seLee:
    'Mientras `read` traiga algo, guarda en `n` cuántos bytes ha traído y súmalos al total. Cuando traiga cero, el archivo se ha acabado.',
  tramos: {
    bufer: [
      { linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 15 },
      { linea: 4, columna: 22, lineaFinal: 4, columnaFinal: 25 },
    ],
    'bufer/tamano': [{ linea: 1, columna: 10, lineaFinal: 1, columnaFinal: 14 }],
    condicion: [{ linea: 4, columna: 8, lineaFinal: 4, columnaFinal: 43 }],
    'condicion/llamada': [{ linea: 4, columna: 13, lineaFinal: 4, columnaFinal: 38 }],
    'condicion/llamada/descriptor': [{ linea: 4, columna: 18, lineaFinal: 4, columnaFinal: 20 }],
    'condicion/llamada/tope': [{ linea: 4, columna: 27, lineaFinal: 4, columnaFinal: 37 }],
    'condicion/parentesis': [{ linea: 4, columna: 8, lineaFinal: 4, columnaFinal: 39 }],
    'condicion/mayor': [{ linea: 4, columna: 40, lineaFinal: 4, columnaFinal: 43 }],
    cuantos: [
      { linea: 2, columna: 9, lineaFinal: 2, columnaFinal: 10 },
      { linea: 4, columna: 9, lineaFinal: 4, columnaFinal: 10 },
      { linea: 5, columna: 14, lineaFinal: 5, columnaFinal: 15 },
    ],
  },
  piezas: [
    {
      id: 'bufer',
      padre: null,
      nombre: '`buf`, el búfer',
      categoria: 'norma',
      queEs: 'Un array de 4096 bytes seguidos donde `read` deja lo que copia.',
      porQue:
        'El archivo puede ser mucho mayor que la memoria del programa. Con un sitio fijo por el que van pasando los trozos se puede leer uno de cualquier tamaño.',
      detalle: [
        'Cada vuelta escribe encima de la anterior. Si el programa necesita los datos después, los tiene que copiar a otro lado antes de volver a llamar.',
        'Al pasarlo a `read` llega la dirección de su primer byte, y por ella escribe el sistema operativo.',
      ],
      cita: { recurso: TLPI, lugar: '§4.4' },
    },
    {
      id: 'bufer/tamano',
      padre: 'bufer',
      nombre: 'El tamaño del trozo',
      categoria: 'ilustracion',
      queEs: '4096 bytes, lo que ocupa una página.',
      porQue:
        'Con un trozo de un byte habría una llamada al sistema por byte. Con trozos mayores, como 128 KiB, hay menos llamadas y el bucle va más deprisa.',
    },
    {
      id: 'condicion',
      padre: null,
      nombre: 'La condición',
      categoria: 'norma',
      queEs: 'Lee un trozo, apunta cuánto ha llegado y decide si seguir, todo antes de entrar en las llaves.',
      porQue:
        'Así la llamada está escrita una sola vez. Con `n = read(…)` fuera del `while` habría que repetirla al final de cada vuelta.',
    },
    {
      id: 'condicion/llamada',
      padre: 'condicion',
      nombre: 'La llamada a `read`',
      categoria: 'implementacion',
      queEs:
        'Pide al sistema operativo que copie en `buf` los bytes siguientes del archivo. Devuelve cuántos ha copiado.',
      porQue:
        'El programa no puede hablar con el disco. El sistema operativo busca la página en la [[cache-de-paginas|caché de páginas]], la trae si no está y copia desde ahí.',
      detalle: [
        'Puede devolver menos de lo que se le pide. Cerca del final del archivo es lo normal, y en una tubería o en un terminal pasa en cualquier momento.',
        'El sistema recuerda por dónde va cada descriptor, y por eso la vuelta siguiente continúa donde acabó esta.',
      ],
      cita: { recurso: DUARTE, lugar: 'el recorrido de `render`' },
    },
    {
      id: 'condicion/llamada/descriptor',
      padre: 'condicion/llamada',
      nombre: '`fd`',
      categoria: 'implementacion',
      queEs: 'El [[descriptor-de-archivo|descriptor]], el número que devolvió `open`.',
      porQue: 'Dice qué archivo abierto se lee, porque el programa puede tener muchos.',
      termino: 'descriptor-de-archivo',
    },
    {
      id: 'condicion/llamada/tope',
      padre: 'condicion/llamada',
      nombre: '`sizeof buf`',
      categoria: 'norma',
      queEs: 'El tamaño del array en bytes, 4096. Es lo máximo que `read` puede copiar.',
      porQue:
        'El sistema operativo no sabe cuánto mide `buf`. Si se le dice un número mayor, escribe más allá del final.',
      detalle: [
        'Solo funciona donde `buf` es un array. Si es un puntero, da lo que mide el puntero.',
        'Escrito así, cambiar el 4096 de arriba basta para que las dos líneas sigan de acuerdo.',
      ],
      sinElla:
        'Con un 4096 escrito a mano, el día que alguien achique `buf` el programa pisará memoria ajena.',
      capitulo: 'punteros-y-arrays',
      cita: { recurso: C23, lugar: '§6.5.4.4, párr. 2' },
    },
    {
      id: 'condicion/parentesis',
      padre: 'condicion',
      nombre: 'Los paréntesis de la asignación',
      categoria: 'norma',
      queEs: 'Hacen que primero se asigne `n` y luego se compare. Una asignación vale lo que ha asignado.',
      porQue: 'En C, `>` se agrupa antes que `=`. Sin ellos se leería `n = (read(…) > 0)`.',
      sinElla:
        '`n` valdría 1 en cada vuelta, y el programa diría que el archivo mide 32 768 bytes en vez de 128 MiB. Con `-Wall`, los compiladores avisan.',
      cita: { recurso: C23, lugar: '§6.5.17.1, párr. 3' },
    },
    {
      id: 'condicion/mayor',
      padre: 'condicion',
      nombre: '`> 0`',
      categoria: 'implementacion',
      queEs: 'Sigue solo si ha llegado algo.',
      porQue: '`read` devuelve 0 al llegar al final y −1 si algo ha ido mal. Las dos cosas paran el bucle.',
      detalle: [
        'Con `!= 0` en su lugar, un error dejaría el programa dando vueltas y restando uno al total.',
        'Después del bucle, un programa cuidado mira si `n` es −1 para saber si terminó bien.',
      ],
      cita: { recurso: TLPI, lugar: '§4.4' },
    },
    {
      id: 'cuantos',
      padre: null,
      nombre: '`n`',
      categoria: 'implementacion',
      queEs: 'Cuántos bytes ha traído esta vuelta. Los demás bytes de `buf` son restos de la anterior.',
      porQue:
        'El último trozo casi nunca llena el búfer. Quien use los 4096 bytes en vez de los `n` primeros procesa basura al final.',
      detalle: ['`ssize_t` es un entero con signo, porque tiene que caber el −1 del error.'],
      cita: { recurso: TLPI, lugar: '§4.4' },
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'bufer/tamano',
      hacia: 'condicion/llamada/tope',
      explicacion: 'Es el número que dará `sizeof buf`, y por tanto lo máximo que copia cada llamada.',
    },
    {
      tipo: 'alimenta',
      desde: 'condicion/llamada/descriptor',
      hacia: 'condicion/llamada',
      explicacion: 'Le dice de qué archivo leer y por dónde iba.',
    },
    {
      tipo: 'precede',
      desde: 'condicion/parentesis',
      hacia: 'condicion/mayor',
      explicacion: 'Obligan a guardar `n` antes de compararlo.',
    },
    {
      tipo: 'alimenta',
      desde: 'condicion/llamada',
      hacia: 'bufer',
      explicacion: 'Escribe en él los bytes que copia de la caché de páginas.',
    },
    {
      tipo: 'describe',
      desde: 'condicion/llamada/tope',
      hacia: 'bufer',
      explicacion: 'Dice cuánto cabe, para que nadie escriba de más.',
    },
    {
      tipo: 'alimenta',
      desde: 'condicion/llamada',
      hacia: 'cuantos',
      explicacion: 'Devuelve cuántos bytes ha copiado, y la asignación lo guarda.',
    },
    {
      tipo: 'controla',
      desde: 'condicion/mayor',
      hacia: 'condicion',
      explicacion: 'Decide si hay otra vuelta.',
    },
    {
      tipo: 'describe',
      desde: 'cuantos',
      hacia: 'bufer',
      explicacion: 'Dice cuántos de sus bytes son de esta vuelta.',
    },
  ],
  recorridos: [
    {
      id: 'una-vuelta',
      titulo: 'Una vuelta del bucle',
      pasos: [
        {
          pieza: 'condicion/llamada',
          texto: 'El programa entra en el sistema operativo con tres datos, el archivo, el sitio y el tope.',
        },
        {
          pieza: 'bufer',
          texto: 'Al volver, el principio de `buf` tiene bytes nuevos.',
        },
        {
          pieza: 'cuantos',
          texto: 'El número que devuelve la llamada se guarda en `n`.',
        },
        {
          pieza: 'condicion/mayor',
          texto: 'Se compara con cero. Si ha llegado algo, se ejecutan las llaves y se vuelve al principio.',
        },
      ],
    },
  ],
  fuentes: [
    { recurso: TLPI, lugar: '§4.4' },
    { recurso: C23, lugar: '§6.5.4.4 y §6.5.17.1' },
  ],
};

export default diseccion;
