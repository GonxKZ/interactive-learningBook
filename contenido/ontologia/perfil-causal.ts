import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'perfil-causal',
  nombre: 'perfil causal',
  ingles: 'causal profile',
  variantes: ['perfiles causales', 'perfilado causal'],
  necesidad:
    'En un programa con varios hilos, la función que más tiempo se lleva puede no ser la que hace esperar a los demás. Acelerarla no cambia nada, y un perfil corriente no avisa.',
  definicion:
    'Una estimación de cuánto bajaría el tiempo total al acelerar una línea concreta. Se saca parando un poco a los demás hilos cada vez que se ejecuta esa línea y descontando luego las pausas.',
  frontera: 'Dice cuánto se ganaría si la línea fuera más rápida, y no si hay manera de conseguirlo.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'perfil-por-muestreo',
      vinculo: 'se-distingue-de',
      explicacion: 'El otro cuenta dónde se ha ido el tiempo, y no prueba a cambiar nada.',
    },
    {
      termino: 'camino-critico',
      vinculo: 'presupone',
      explicacion: 'Lo que hace bajar el total está en la cadena de trabajos más larga.',
    },
  ],
  citas: [{ recurso: 'curtsinger-berger-2015-coz', lugar: '§1 y §2, pp. 2 a 4' }],
});
