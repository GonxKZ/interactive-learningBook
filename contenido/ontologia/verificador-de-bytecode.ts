import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'verificador-de-bytecode',
  nombre: 'verificador de bytecode',
  ingles: 'bytecode verifier',
  variantes: ['verificador', 'verificadores de bytecode'],
  necesidad:
    'Si a una máquina le llega código de cualquiera, una instrucción mal puesta puede hacer que lea memoria que no debe. Comprobar cada una justo antes de ejecutarla costaría lo mismo en cada vuelta de cada bucle.',
  definicion:
    'La parte de una máquina virtual que mira el [[bytecode]] de una clase antes de ejecutarlo y la rechaza si alguna instrucción podría encontrarse la pila vacía, un tipo que no espera o un salto a mitad de otra. Lo hace siguiendo los tipos por el código, sin ejecutarlo.',
  frontera:
    'No busca virus ni fallos del programa. Un método que calcula mal o que no acaba nunca pasa sin problemas. Lo que depende de los valores, como un índice fuera del array o una referencia a `null`, se sigue mirando al ejecutar.',
  falsosAmigos: [
    {
      palabra: 'formal verification',
      idioma: 'en',
      aclaracion:
        'La verificación formal demuestra que un programa hace lo que dice su especificación. Esta solo demuestra que no va a romper la máquina que lo ejecuta.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'El programa compilado se ejecuta tal como está. De lo que hace con la memoria responde el sistema operativo, y a posteriori.',
    },
    cpp: { noExiste: 'Como en C, nadie mira el código de máquina antes de ejecutarlo.' },
    java: {
      como: 'Lo exige la especificación antes de inicializar cada clase. Si algo no encaja, sale un `VerifyError`.',
      codigo: 'java -cp roto Suma   # java.lang.VerifyError: Operand stack underflow',
    },
    python: {
      noExiste:
        'CPython no comprueba el bytecode que le dan. Un objeto `code` montado a mano con instrucciones mal puestas puede tumbar el intérprete.',
    },
    rust: {
      noExiste:
        'Las comprobaciones se hacen con el código fuente. Del ejecutable que sale no queda nada que verificar.',
    },
    cuda: {
      noExiste: 'El controlador traduce el PTX que recibe, y no promete nada sobre la memoria que toca.',
    },
  },
  vecinos: [
    {
      termino: 'archivo-class',
      vinculo: 'presupone',
      explicacion: 'Trabaja con lo que dice el archivo, incluidos los tipos que dejó escritos el compilador.',
    },
    {
      termino: 'cargador-de-clases',
      vinculo: 'se-distingue-de',
      explicacion:
        'El cargador trae los bytes y no los juzga. El verificador los juzga y no sabe de dónde han venido.',
    },
  ],
  citas: [
    { recurso: '09-2026-jvms27', lugar: '§4.10, pp. 199 a 201' },
    { recurso: '05-1996-gosling-mcgilton-java-wp-06-security-in-java', lugar: '§6.3.1' },
  ],
});
