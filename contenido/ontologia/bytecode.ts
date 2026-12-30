import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bytecode',
  nombre: 'bytecode',
  ingles: 'bytecode',
  variantes: ['bytecodes', 'byte code', 'código de bytes'],
  necesidad:
    'Leer el texto de un programa cada vez que se pasa por una línea es lento, y traducirlo para cada procesador que hay, mucho trabajo. Se buscaba algo en medio.',
  definicion:
    'Instrucciones para una máquina que no existe, elegidas para que sea fácil traducir a ellas un lenguaje y fácil ejecutarlas con un programa.',
  frontera:
    'Que haya bytecode no quiere decir que se interprete. Se puede traducir a código máquina antes de ejecutarlo o mientras se ejecuta. Tampoco quiere decir que cada instrucción mida un byte.',
  falsosAmigos: [
    {
      palabra: 'código máquina',
      idioma: 'es',
      aclaracion:
        'El código máquina lo entiende un procesador que se puede comprar. El bytecode, un programa.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'El compilador llega hasta el procesador. LLVM tiene una forma intermedia que se guarda en archivos `.bc`, y no está pensada para repartir programas.',
    },
    cpp: {
      noExiste: 'Lo mismo que C.',
    },
    java: {
      como: 'Es lo que hay en un `.class`, y lo define una norma.',
    },
    python: {
      como: 'Es lo que hay en un `.pyc`. Cambia de una versión a otra.',
    },
    rust: {
      noExiste: '`rustc` pasa por una forma intermedia, el MIR, y no la reparte.',
    },
    cuda: {
      como: 'PTX hace un papel parecido. El controlador lo traduce para la tarjeta que haya.',
    },
  },
  vecinos: [
    {
      termino: 'codigo-maquina',
      vinculo: 'se-distingue-de',
      explicacion: 'Uno es para un procesador de verdad y el otro para uno inventado.',
    },
    {
      termino: 'maquina-virtual-de-proceso',
      vinculo: 'presupone',
      explicacion: 'Es el programa que hace de procesador.',
    },
  ],
  citas: [
    {
      recurso: '05-1996-gosling-mcgilton-java-wp-04-architecture-neutral-portable-robust',
      lugar: '§4.1.1',
    },
    {
      recurso: '06-2021-nystrom-crafting-interpreters-02-map-of-the-territory',
      lugar: '§2.1.6',
    },
  ],
});
