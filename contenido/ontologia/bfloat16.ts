import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bfloat16',
  nombre: 'bfloat16',
  ingles: 'bfloat16',
  variantes: ['BF16', 'brain floating point'],
  necesidad:
    'Entrenar una red neuronal con números de 32 bits llena la memoria, y con binary16 los valores muy pequeños se convierten en cero.',
  definicion:
    'Formato de [[coma-flotante|coma flotante]] de 16 bits con uno de signo, ocho de exponente y siete de fracción. Tiene la misma extensión que binary32 y mucha menos precisión, entre dos y tres cifras decimales.',
  frontera:
    'No es uno de los formatos de IEEE 754, aunque siga su manera de codificar. Con siete bits de fracción, a partir de 256 ya no están todos los enteros, así que no sirve para acumular una suma larga. Se usa para guardar y multiplicar, y se suma en un formato más ancho.',
  falsosAmigos: [
    {
      palabra: 'float16',
      idioma: 'en',
      aclaracion:
        'Es binary16, que reparte los mismos 16 bits de otra manera, con cinco de exponente y diez de fracción. Pasar de uno a otro cambia los valores.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La norma no lo tiene. GCC lo ofrece con el nombre `__bf16`.',
      codigo: '__bf16 x = 1000.5f;   /* guarda 1000 */',
    },
    cpp: { como: '`std::bfloat16_t`, en `<stdfloat>`, desde C++23, si la implementación lo ofrece.' },
    java: {
      noExiste:
        'No hay un tipo ni una conversión en la biblioteca estándar. `Float.floatToFloat16` es para binary16.',
    },
    python: { noExiste: '`float` es siempre binary64. Lo tienen bibliotecas de fuera, como PyTorch.' },
    rust: { noExiste: 'La biblioteca estándar estable no trae ningún tipo de 16 bits de coma flotante.' },
    cuda: { como: '`__nv_bfloat16`, en `cuda_bf16.h`, con funciones para convertir y operar.' },
  },
  vecinos: [
    {
      termino: 'coma-flotante',
      vinculo: 'es-un',
      explicacion: 'Es un formato binario con su signo, su exponente sesgado y su fracción.',
    },
    {
      termino: 'exponente-sesgado',
      vinculo: 'presupone',
      explicacion: 'Usa el mismo que binary32, con 127 sumados, y por eso llega igual de lejos.',
    },
  ],
  citas: [
    { recurso: '17-2020-nvidia-ampere-a100-whitepaper', lugar: 'p. 26' },
    { recurso: '17-2026-nvidia-ptx-isa-9-5', lugar: '§5.2.3' },
  ],
});
