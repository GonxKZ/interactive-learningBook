import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'esperable',
  nombre: 'esperable',
  ingles: 'awaitable',
  variantes: ['esperables', 'awaitable', 'awaitables', 'awaiter'],
  necesidad:
    'No todas las esperas son iguales. Una espera a que pase un tiempo, otra a un dato de la red y otra a que acabe otra corutina, y `co_await` tiene que servir para todas.',
  definicion:
    'Objeto que se puede poner detrás de `co_await`. Dice si hay que parar, qué hacer una vez parada la corutina y qué valor tiene la espera al seguir.',
  frontera:
    'Él decide si se para, pero no hace seguir a nadie por su cuenta. Se queda con el mango o se lo da a quien vaya a hacerlo.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'punto-de-suspension',
      vinculo: 'presupone',
      explicacion: 'Es lo que se evalúa al llegar a uno.',
    },
    { termino: 'corutina', vinculo: 'presupone', explicacion: 'Solo se puede esperar dentro de una.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.6.2.4, párr. 3 a 5' }],
});
