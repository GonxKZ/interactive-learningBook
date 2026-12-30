import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'actor',
  nombre: 'actor',
  ingles: 'actor',
  variantes: ['actores', 'modelo de actores', 'actors'],
  necesidad:
    'Varias partes de un programa trabajan a la vez y todas quieren cambiar los mismos datos. Con cerrojos, cada una tiene que acordarse de cogerlos. Hacía falta que nadie pudiera tocar los datos de otro ni queriendo.',
  definicion:
    'Pieza de un programa con un estado que solo ve ella y un buzón. Atiende los mensajes de uno en uno y, con cada uno, puede cambiar su estado, enviar mensajes a otros y crear actores nuevos.',
  frontera:
    'Quita las carreras de datos, y no el no determinismo: dos actores pueden escribir a un tercero en cualquier orden, y el resultado puede depender de cuál llegue antes. Y si dos esperan cada uno la respuesta del otro, no avanza ninguno.',
  falsosAmigos: [
    {
      palabra: 'objeto',
      idioma: 'es',
      aclaracion:
        'A un objeto se le llama y se espera a que devuelva algo, y dos hilos pueden estar dentro de él a la vez. A un actor se le deja un mensaje y se sigue.',
    },
    {
      palabra: 'proceso',
      idioma: 'es',
      aclaracion:
        'En Erlang los actores se llaman procesos. Los lleva su máquina virtual, y el sistema operativo ve uno solo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'estado', vinculo: 'presupone', explicacion: 'Cada actor es dueño del suyo.' },
    {
      termino: 'carrera-de-datos',
      vinculo: 'se-distingue-de',
      explicacion: 'No puede haberla dentro de un actor, porque a su estado solo llega él.',
    },
  ],
  citas: [
    { recurso: '09-1973-hewitt-bishop-steiger-actor-formalism', lugar: 'pp. 235 y 236' },
    { recurso: '09-2003-armstrong-making-reliable-distributed-systems-erlang-thesis', lugar: 'pp. 23 y 25' },
  ],
});
