import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'comportamiento-definido-por-la-implementacion',
  nombre: 'comportamiento definido por la implementación',
  ingles: 'implementation-defined behavior',
  variantes: ['implementation-defined behavior', 'definido por la implementación'],
  necesidad:
    'Un programa que guarda letras en un `char` puede necesitar saber si ese `char` lleva signo. La respuesta no es la misma en un PC y en un teléfono, y tiene que poder buscarse en algún sitio.',
  definicion:
    'El que la norma deja elegir a cada compilador, con la obligación de poner en su documentación qué ha elegido.',
  frontera:
    'Depende del compilador y de la máquina para la que compila. Contar con ello es legítimo, y hace que el programa no se pueda llevar a otro sitio sin mirarlo.',
  falsosAmigos: [
    {
      palabra: 'lo que hace mi compilador',
      idioma: 'es',
      aclaracion: 'Si no está en su manual, puede cambiar en la versión siguiente.',
    },
  ],
  lenguajes: {
    c: {
      como: 'El anexo J.3 de C23 los agrupa por temas.',
      codigo: "char c = '\\xf1';  // ¿es negativo?",
    },
    cpp: { como: 'La norma lleva un índice con todos.' },
    java: { como: 'Casi no hay. `char` no tiene signo y `int` ocupa 32 bits en todas partes.' },
    python: { como: 'La referencia separa lo que es del lenguaje de lo que solo es de CPython.' },
    rust: { como: 'Hay poco. `usize`, por ejemplo, mide lo que mida una dirección en esa máquina.' },
    cuda: { como: 'El de C++, y cada parte la compila un compilador distinto.' },
  },
  vecinos: [
    {
      termino: 'comportamiento-no-especificado',
      vinculo: 'es-un',
      explicacion: 'La norma lo define así, como uno no especificado del que hay que documentar la elección.',
    },
    {
      termino: 'implementacion-conforme',
      vinculo: 'presupone',
      explicacion: 'Es la que elige, y la que tiene que escribirlo.',
    },
  ],
  citas: [{ recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§3.5.1' }],
});
