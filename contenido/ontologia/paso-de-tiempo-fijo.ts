import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'paso-de-tiempo-fijo',
  nombre: 'paso de tiempo fijo',
  ingles: 'fixed timestep',
  variantes: ['paso fijo', 'pasos fijos', 'fixed time step'],
  necesidad:
    'Si cada paso de una simulación dura lo que haya tardado el último fotograma, el resultado depende del ordenador, y un fotograma largo puede hacer que un muelle salga disparado.',
  definicion:
    'Manera de avanzar una simulación en la que todos los pasos duran lo mismo, tarde lo que tarde el ordenador. El tiempo real se guarda en un acumulador, y de ahí se sacan los pasos que quepan.',
  frontera:
    'Fija lo que avanza el mundo en cada paso. Cuántos se dan en cada fotograma cambia, y puede ser ninguno. Por sí solo no hace que dos ordenadores calculen los mismos bits, porque además hace falta que hagan las mismas operaciones en el mismo orden.',
  falsosAmigos: [
    {
      palabra: 'fotogramas fijos',
      idioma: 'es',
      aclaracion:
        'Limitar un juego a 60 imágenes por segundo no es dar pasos fijos. Si un fotograma se retrasa, el paso siguiente durará más.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'espiral-de-la-muerte',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que le pasa a un bucle de paso fijo si calcular un paso cuesta más de lo que dura.',
    },
    {
      termino: 'interpolacion-de-estado',
      vinculo: 'se-distingue-de',
      explicacion:
        'Con pasos fijos, la pantalla y el mundo van a ritmos distintos. Interpolar es lo que lo disimula.',
    },
  ],
  citas: [
    { recurso: '15_gui_2004_fiedler_fix_your_timestep', lugar: '«Fixed delta time» y «Free the physics»' },
  ],
});
