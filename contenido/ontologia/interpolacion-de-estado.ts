import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'interpolacion-de-estado',
  nombre: 'interpolación de estado',
  ingles: 'state interpolation',
  variantes: ['interpolar estados', 'interpolación entre estados'],
  necesidad:
    'Si el mundo da 35 pasos por segundo y la pantalla enseña 60 imágenes, hay imágenes que repiten la anterior y el movimiento va a trompicones.',
  definicion:
    'Dibujar, en lugar del último estado que se ha calculado, uno intermedio entre los dos últimos. Cuánto hay de cada uno lo dice el tiempo que ha sobrado en el acumulador, partido por lo que dura un paso.',
  frontera:
    'Enseña el mundo un paso más tarde. Solo cambia lo que se dibuja, y la simulación no se entera. No vale para lo que salta de un sitio a otro, como un teletransporte, y los giros necesitan su propia cuenta.',
  falsosAmigos: [
    {
      palabra: 'extrapolación',
      idioma: 'es',
      aclaracion:
        'Es seguir el movimiento más allá del último estado. No añade retraso, y se equivoca cuando algo cambia de rumbo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'paso-de-tiempo-fijo',
      vinculo: 'presupone',
      explicacion: 'La fracción que se usa es lo que ha quedado en el acumulador.',
    },
  ],
  citas: [{ recurso: '15_gui_2004_fiedler_fix_your_timestep', lugar: '«The final touch»' }],
});
