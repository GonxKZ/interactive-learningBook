import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fp8',
  nombre: 'FP8',
  ingles: '8-bit floating point',
  variantes: ['FP8', 'e4m3', 'e5m2'],
  necesidad:
    'Cuando lo que frena es leer los datos, un número que ocupa la mitad se lee en la mitad de tiempo. Con enteros de 8 bits ya se podía, pero entre 1 y 127 no caben a la vez números enormes y diminutos.',
  definicion:
    'Dos formatos de coma flotante de un byte. El e4m3 tiene 4 bits de exponente y 3 de mantisa y llega a 448. El e5m2 tiene 5 y 2 y llega a 57 344.',
  frontera:
    'Con tan pocos números hay que escalar los datos antes, para que caigan donde el formato tiene más. Esa escala la guarda y la aplica el programa.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'La norma no tiene ningún tipo de coma flotante de un byte.' },
    cpp: { noExiste: 'El más corto de la norma es `std::float16_t`.' },
    java: { noExiste: 'El primitivo más corto es `float`.' },
    python: { noExiste: 'Los `float` del lenguaje son de 64 bits. Algunas bibliotecas sí lo traen.' },
    rust: { noExiste: 'La biblioteca estándar no lo tiene.' },
    cuda: {
      como: 'Los tipos están en `cuda_fp8.h`. Se convierten a `float` y desde `float`, y para lo demás están los Tensor Cores.',
      codigo: '__nv_fp8_e4m3 x{0.3f};  // guarda 0,3125',
    },
  },
  vecinos: [
    {
      termino: 'tf32',
      vinculo: 'se-distingue-de',
      explicacion: 'TF32 ocupa lo mismo que un `float`. FP8 ocupa un byte.',
    },
  ],
  citas: [
    { recurso: '17-2022-nvidia-ada-lovelace-whitepaper', lugar: 'pág. 27' },
    { recurso: '17-2026-nvidia-ptx-isa-9-5', lugar: '§5.2.3' },
  ],
});
