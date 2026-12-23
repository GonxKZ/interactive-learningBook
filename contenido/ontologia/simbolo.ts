import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'simbolo',
  nombre: 'símbolo',
  ingles: 'symbol',
  variantes: ['símbolos', 'símbolo de enlace'],
  necesidad:
    'Cuando se junta un programa hecho por partes hay que encontrar en una lo que otra pide. Para eso cada parte tiene que decir qué nombres ofrece y cuáles busca.',
  definicion:
    'Una entrada de la tabla de nombres de un [[archivo-objeto|archivo objeto]] o de un ejecutable. Dice en qué [[seccion|sección]] está lo nombrado, a qué distancia del principio, cuánto ocupa y quién lo puede usar. Si no está en el archivo, dice solo que falta.',
  frontera:
    'No todo nombre del programa acaba siendo un símbolo. Las variables locales y los parámetros no llegan, y tampoco lo declarado que no se usa. Y un símbolo no lleva el tipo, así que dos partes pueden emparejarse sin estar de acuerdo en él.',
  falsosAmigos: [
    {
      palabra: 'tabla de símbolos',
      idioma: 'es',
      aclaracion:
        'La del compilador apunta todos los nombres con su tipo y su ámbito, y desaparece al acabar. La del objeto se escribe en el archivo y tiene muchos menos.',
    },
    {
      palabra: 'símbolo',
      idioma: 'es',
      aclaracion:
        'En una gramática, los símbolos son las piezas con que se escriben las reglas. No tienen dirección ni están en ningún archivo compilado.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Uno por cada función y cada variable con [[enlace]] externo, con el mismo nombre que en el código. Las `static` tienen uno local.',
    },
    cpp: { como: 'Como en C, con el nombre decorado para que quepan los espacios de nombres y los tipos.' },
    java: {
      noExiste:
        'Un `.class` guarda los nombres y los tipos de lo que usa en su reserva de constantes, y la máquina virtual los busca cuando los necesita.',
    },
    python: {
      noExiste: 'Los nombres se buscan en diccionarios mientras el programa corre.',
    },
    rust: {
      como: 'Uno por función, decorado. `#[unsafe(no_mangle)]` deja el nombre tal cual para que lo encuentre otro lenguaje.',
    },
    cuda: { como: 'Como en C++. El código de la GPU va en otro ELF, con su propia tabla.' },
  },
  vecinos: [
    {
      termino: 'archivo-objeto',
      vinculo: 'parte-de',
      explicacion: 'Están en su sección `.symtab`.',
    },
    {
      termino: 'enlace',
      vinculo: 'presupone',
      explicacion:
        'El enlace es la propiedad que da el lenguaje a un nombre. El símbolo es cómo queda apuntada en el archivo.',
    },
  ],
  citas: [
    { recurso: '06-1998-elf64-object-file-format-v1-5', lugar: '§6, p. 9 y 10' },
    { recurso: '06-2026-gnu-binutils-manual', lugar: '§3' },
  ],
});
