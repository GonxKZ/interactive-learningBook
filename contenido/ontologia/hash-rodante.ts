import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'hash-rodante',
  nombre: 'hash rodante',
  ingles: 'rolling hash',
  variantes: ['hashes rodantes', 'hash polinómico', 'polynomial hashing', 'Rabin-Karp', 'Karp-Rabin'],
  necesidad:
    'Para comparar por su hash todos los trozos de un texto que miden lo mismo, calcular cada uno desde cero cuesta tanto como comparar las letras.',
  definicion:
    '[[funcion-hash|Función hash]] de un trozo de datos que se puede actualizar en un tiempo constante cuando el trozo avanza un sitio, quitando lo que sale y añadiendo lo que entra.',
  frontera:
    'Que dos trozos den el mismo número no asegura que sean iguales, y hay que comparar las letras. Con un divisor potencia de dos se pueden fabricar textos distintos que siempre coinciden.',
  falsosAmigos: [
    {
      palabra: 'mezcla rodante',
      idioma: 'es',
      aclaracion:
        'La de un árbol LSM es un proceso que junta dos partes ordenadas. Solo comparten la palabra.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'funcion-hash', vinculo: 'es-un', explicacion: 'Es una que se deja corregir.' },
    {
      termino: 'funcion-de-fallo',
      vinculo: 'alternativa-a',
      explicacion: 'Se comparan números en lugar de letras, y las letras solo cuando los números coinciden.',
    },
  ],
  citas: [{ recurso: 'laaksonen-2018-cph', lugar: 'pp. 255-257' }],
});
