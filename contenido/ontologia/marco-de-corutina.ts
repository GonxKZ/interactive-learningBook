import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'marco-de-corutina',
  nombre: 'marco de corutina',
  ingles: 'coroutine state',
  variantes: ['marcos de corutina', 'coroutine state', 'coroutine frame'],
  necesidad:
    'Cuando una función vuelve, su sitio en la pila lo usa otra. Una corutina parada necesita que sus variables sigan existiendo.',
  definicion:
    'La memoria en la que una corutina guarda la promesa, las copias de sus parámetros, sus variables y el punto en el que está parada.',
  frontera:
    'En C++ se pide en memoria dinámica, y el compilador puede ahorrárselo si ve que la corutina no vive más que quien la llama. Solo guarda un nivel, el de su propio cuerpo.',
  falsosAmigos: [
    {
      palabra: 'marco de pila',
      idioma: 'es',
      aclaracion:
        'El de una llamada corriente. Se quita al volver, y la corutina también usa uno mientras corre.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'corutina', vinculo: 'parte-de', explicacion: 'Es lo que queda de ella cuando no corre.' },
    { termino: 'marco-de-llamada', vinculo: 'se-distingue-de', explicacion: 'Dura lo que dura la llamada.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.5.4, párr. 9 y 13' }],
});
