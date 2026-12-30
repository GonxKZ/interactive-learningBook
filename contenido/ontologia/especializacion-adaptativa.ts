import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'especializacion-adaptativa',
  nombre: 'especialización adaptativa',
  ingles: 'adaptive specialization',
  variantes: ['especializaciones adaptativas'],
  necesidad:
    'En un lenguaje dinámico, un `a + b` puede ser una suma de enteros, una de decimales o pegar dos textos, y averiguarlo cuesta más que hacer la cuenta. En la práctica, por cada sitio del programa suelen pasar los mismos tipos una y otra vez.',
  definicion:
    'Técnica en la que un intérprete cambia una instrucción general por otra pensada para los tipos que ha visto pasar. La nueva comprueba que siguen siendo esos, y si falla muchas veces se vuelve a cambiar.',
  frontera:
    'No genera código máquina, y en eso se distingue de un JIT. Cambia una instrucción cada vez. Una instrucción especializada que recibe otro tipo no da un resultado malo, porque comprueba antes y, si no encaja, hace lo de la general.',
  falsosAmigos: [
    {
      palabra: 'template specialization',
      idioma: 'en',
      aclaracion:
        'En C++, especializar una plantilla es escribir una versión para un tipo concreto. Lo hace el programador, y se elige al compilar.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Los tipos se saben al compilar, y la suma que hace falta ya está elegida.' },
    cpp: { noExiste: 'Como en C. Una plantilla da una función por tipo, y se decide al compilar.' },
    java: {
      como: 'HotSpot también apunta qué tipos pasan por cada sitio, y quien se aprovecha es el compilador JIT, que hace código máquina para ellos.',
    },
    python: {
      como: 'CPython la tiene desde la 3.11. Se ve pidiéndole a `dis` las instrucciones tal como están ahora.',
      codigo: 'import dis\ndis.dis(funcion, adaptive=True)',
    },
    rust: { noExiste: 'Los genéricos se convierten en una función por tipo al compilar.' },
    cuda: { noExiste: 'Los kernels se compilan antes de ejecutarse, con los tipos ya decididos.' },
  },
  vecinos: [
    {
      termino: 'cache-en-linea',
      vinculo: 'se-implementa-con',
      explicacion: 'Lo que se aprende se guarda en la caché que lleva la propia instrucción.',
    },
  ],
  citas: [
    { recurso: '09-2021-pep-0659-specializing-adaptive-interpreter', lugar: '«Abstract» y «Specialization»' },
    { recurso: '09-2026-cpython-interpreter', lugar: '«Specialization»' },
  ],
});
