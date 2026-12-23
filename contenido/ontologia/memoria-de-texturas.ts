import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memoria-de-texturas',
  nombre: 'memoria de texturas',
  ingles: 'texture memory',
  variantes: ['texture memory'],
  necesidad:
    'Un juego lee una imagen por posiciones que casi nunca caen justo en un píxel, y a veces por fuera del borde. Corregir la posición y mezclar los vecinos en el kernel costaría muchas instrucciones en cada lectura.',
  definicion:
    'Datos de la memoria de la tarjeta que se leen por medio de la unidad de textura. Esta decide qué hacer fuera del borde, admite posiciones entre 0 y 1 y puede devolver la mezcla de los vecinos.',
  frontera:
    'Los datos están en la misma memoria que los demás. Lo distinto es el camino por el que se leen, y por él no se puede escribir.',
  falsosAmigos: [
    {
      palabra: 'textura',
      idioma: 'es',
      aclaracion:
        'En los juegos es la imagen que se pega a un objeto. Para CUDA vale cualquier array de una, dos o tres dimensiones.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'espacio-de-estado',
      vinculo: 'es-un',
      explicacion: 'PTX le dio el espacio `.tex`, que hoy está en desuso.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.3.3.7' },
    { recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar: '§10.2.5' },
  ],
});
