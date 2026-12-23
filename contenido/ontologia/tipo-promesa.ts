import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-promesa',
  nombre: 'tipo promesa',
  ingles: 'promise type',
  variantes: ['tipos promesa', 'promise type', 'promise_type'],
  necesidad:
    'Un generador y una tarea se paran con las mismas palabras y no hacen lo mismo. Alguien tiene que decir qué pasa en cada parada.',
  definicion:
    'La clase, dentro del tipo que devuelve una corutina, cuyas funciones llama el compilador al empezar, al parar, al acabar y si algo falla.',
  frontera:
    'Quien usa la corutina casi nunca la ve. La escribe quien hace el tipo de vuelta, y hay un objeto suyo dentro de cada marco.',
  falsosAmigos: [
    {
      palabra: 'std::promise',
      idioma: 'en',
      aclaracion:
        'La mitad de `std::future` en la que un hilo deja un resultado para otro. No tiene nada que ver con las corutinas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'corutina', vinculo: 'parte-de', explicacion: 'Decide cómo se comporta.' },
    { termino: 'marco-de-corutina', vinculo: 'parte-de', explicacion: 'El objeto vive ahí.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.5.4, párr. 3 a 7' }],
});
