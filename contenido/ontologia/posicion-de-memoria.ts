import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'posicion-de-memoria',
  nombre: 'posición de memoria',
  ingles: 'memory location',
  variantes: ['posiciones de memoria', 'memory location', 'memory locations'],
  necesidad:
    'Dos hilos cambian dos campos seguidos de una `struct`. Que sea correcto o no depende de si para el lenguaje son un sitio o dos.',
  definicion:
    'Lo que ocupa un número, un puntero u otro valor simple, o una tira de campos de bits seguidos. Dos hilos pueden cambiar a la vez dos posiciones distintas sin estorbarse.',
  frontera:
    'No es un byte ni una dirección. Un `int` es una sola y ocupa cuatro bytes, y ocho campos de un bit seguidos también son una. Que dos posiciones estén en la misma [[linea-de-cache|línea de caché]] no las junta, solo las hace más lentas.',
  falsosAmigos: [
    {
      palabra: 'dirección',
      idioma: 'es',
      aclaracion: 'La dirección es el número de un byte. Una posición puede ocupar varios.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'carrera-de-datos',
      vinculo: 'parte-de',
      explicacion: 'Dos accesos solo pueden chocar en la misma.',
    },
    {
      termino: 'campo-de-bits',
      vinculo: 'presupone',
      explicacion: 'Son la excepción. Varios seguidos cuentan como una.',
    },
  ],
  citas: [{ recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§6.8.1, párr. 3 a 5' }],
});
