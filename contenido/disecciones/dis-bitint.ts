import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';

const texto = `unsigned _BitInt(12) pagina = 0xfff;
pagina++;
`;

const diseccion: Diseccion = {
  id: 'dis-bitint',
  titulo: 'Un entero de doce bits',
  pregunta: '¿Qué se le pide al compilador al escribir `_BitInt(12)`?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Página es un entero sin signo de doce bits que empieza con todos a uno. Al sumarle uno da la vuelta y vale cero.',
  tramos: {
    declaracion: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 37 }],
    'declaracion/unsigned': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 9 }],
    'declaracion/bitint': [{ linea: 1, columna: 10, lineaFinal: 1, columnaFinal: 17 }],
    'declaracion/ancho': [{ linea: 1, columna: 18, lineaFinal: 1, columnaFinal: 20 }],
    'declaracion/valor': [{ linea: 1, columna: 31, lineaFinal: 1, columnaFinal: 36 }],
    suma: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 9 }],
  },
  piezas: [
    {
      id: 'declaracion',
      padre: null,
      nombre: 'La declaración',
      categoria: 'norma',
      queEs: 'Crea una variable con el número exacto de bits que hacen falta.',
      porQue:
        '`<stdint.h>` da nombres para 8, 16, 32 y 64 bits. Para un campo de 12 había que usar uno más ancho y recortar a mano.',
    },
    {
      id: 'declaracion/unsigned',
      padre: 'declaracion',
      nombre: '`unsigned`',
      categoria: 'norma',
      queEs: 'Los doce bits son para el valor, que va de 0 a 4095.',
      porQue: 'Sin signo, pasarse de 4095 está definido y vuelve a empezar en 0.',
      sinElla:
        'El tipo tendría signo e iría de −2048 a 2047. `0xfff` no cabría, y sumar uno al máximo sería comportamiento indefinido.',
      cita: { recurso: C23, lugar: '§6.2.5, párr. 11' },
    },
    {
      id: 'declaracion/bitint',
      padre: 'declaracion',
      nombre: '`_BitInt`',
      categoria: 'norma',
      queEs: 'El nombre de la familia de tipos. Entre paréntesis va cuántos bits.',
      porQue: 'Hay un tipo por cada número. Si cada uno tuviera nombre propio, harían falta miles.',
      detalle: [
        'Empieza por guion bajo y mayúscula porque esos nombres llevan reservados para la norma desde el principio, y ningún programa correcto los estaba usando.',
      ],
      cita: { recurso: C23, lugar: '§6.2.5, párr. 5' },
    },
    {
      id: 'declaracion/ancho',
      padre: 'declaracion',
      nombre: 'El ancho',
      categoria: 'norma',
      queEs: 'Cuántos bits tiene el valor. Tiene que ser una constante.',
      porQue: 'El compilador necesita saberlo para elegir las instrucciones y el sitio.',
      sinElla: 'Sin un número entre los paréntesis, la declaración no compila.',
      detalle: [
        'El máximo lo pone cada compilador en `BITINT_MAXWIDTH`, y no puede ser menor que el ancho de `unsigned long long`.',
        'En memoria se redondea a bytes enteros, y a menudo a más. Los cuatro bits que sobran aquí no forman parte del valor.',
      ],
      cifras: [
        {
          nombre: 'Ocupa',
          valor: '2 bytes',
          categoria: 'observacion',
          matiz: 'con GCC 15.2 y Clang 21 en x86-64',
        },
      ],
      cita: { recurso: C23, lugar: '§6.7.3.1, párr. 4 y §5.2.5.3.2' },
    },
    {
      id: 'declaracion/valor',
      padre: 'declaracion',
      nombre: '`0xfff`',
      categoria: 'norma',
      queEs: 'Doce unos seguidos, el 4095.',
      porQue: 'Cada cifra hexadecimal son cuatro bits, así que tres cifras llenan los doce.',
      capitulo: 'enteros',
    },
    {
      id: 'suma',
      padre: null,
      nombre: 'La suma',
      categoria: 'norma',
      queEs: 'Suma uno a 4095 y guarda el resultado en la misma variable. Con doce bits, queda 0.',
      porQue:
        'La cuenta da 4096, porque el 1 es un `int`. Es al guardarla en doce bits sin signo cuando se queda en 0. Por eso `pagina + 1`, sin guardar, valdría 4096.',
      cita: { recurso: C23, lugar: '§6.2.5, párr. 11' },
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'declaracion/ancho',
      hacia: 'declaracion/bitint',
      explicacion: 'Elige cuál de los tipos de la familia es.',
    },
    {
      tipo: 'controla',
      desde: 'declaracion/ancho',
      hacia: 'suma',
      explicacion: 'Decide dónde da la vuelta. Con 16 bits, el resultado sería 4096.',
    },
    {
      tipo: 'necesita',
      desde: 'suma',
      hacia: 'declaracion/unsigned',
      explicacion: 'Solo sin signo está definido lo que pasa al no caber.',
    },
    {
      tipo: 'alimenta',
      desde: 'declaracion/valor',
      hacia: 'suma',
      explicacion: 'Es el número al que se le suma uno.',
    },
  ],
  recorridos: [
    {
      id: 'dar-la-vuelta',
      titulo: 'Por qué sale cero',
      pasos: [
        { pieza: 'declaracion/ancho', texto: 'El valor tiene doce bits.' },
        { pieza: 'declaracion/valor', texto: 'Empieza con los doce a uno.' },
        { pieza: 'suma', texto: 'Al sumar uno haría falta el bit trece. No existe, y quedan doce ceros.' },
      ],
    },
  ],
  fuentes: [{ recurso: C23, lugar: '§6.2.5 y §6.7.3.1' }],
};

export default diseccion;
