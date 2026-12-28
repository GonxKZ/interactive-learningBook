import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'corutina',
  nombre: 'corutina',
  ingles: 'coroutine',
  variantes: ['corutinas', 'coroutine', 'coroutines'],
  necesidad:
    'Una función va haciendo un trabajo por partes, y entre una y otra tiene que correr otro código. Con una función normal hay que guardar a mano por dónde iba y volver a encontrarlo.',
  definicion:
    'Función que puede pararse antes de acabar, dejar el control a otra y seguir más tarde por el mismo sitio, con sus variables como estaban.',
  frontera:
    'Pararse no quiere decir que corra a la vez que otras. Mientras está parada no hace nada, y alguien tiene que hacerla seguir.',
  falsosAmigos: [
    {
      palabra: 'subrutina',
      idioma: 'es',
      aclaracion: 'Una función corriente. Empieza siempre por el principio y al volver lo olvida todo.',
    },
  ],
  lenguajes: {
    cpp: {
      como: 'La función que tiene `co_yield`, `co_await` o `co_return` en su cuerpo.',
      codigo: 'co_yield n;',
    },
    python: { como: 'Un generador, o una función declarada con `async def`.', codigo: 'yield n' },
    rust: {
      como: 'Una función `async`, que devuelve un valor con todo su estado.',
      codigo: 'pausa().await;',
    },
    java: { como: 'No se escriben en el lenguaje. Los hilos virtuales las usan por dentro.' },
    c: { como: 'No hay. Se hacen a mano, con un `struct` y un `switch`.' },
    cuda: { como: 'No hay.' },
  },
  vecinos: [
    {
      termino: 'marco-de-corutina',
      vinculo: 'se-implementa-con',
      explicacion: 'Ahí queda lo que recuerda mientras está parada.',
    },
    {
      termino: 'hilo',
      vinculo: 'se-distingue-de',
      explicacion:
        'Un hilo lo para y lo hace seguir el sistema operativo, cuando quiere. Una corutina se para donde lo dice su código.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.5.4, párr. 1' },
    { recurso: '05-2020-stroustrup-hopl4-thriving-cpp-2006-2020', lugar: '§9.3.2' },
  ],
});
