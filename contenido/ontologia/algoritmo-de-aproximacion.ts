import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'algoritmo-de-aproximacion',
  nombre: 'algoritmo de aproximación',
  ingles: 'approximation algorithm',
  variantes: ['algoritmos de aproximación'],
  necesidad:
    'Encontrar la mejor solución puede costar siglos, y una cualquiera no sirve si no se sabe cómo de mala es.',
  definicion:
    'Método rápido que no siempre encuentra la mejor solución, pero del que está demostrado cuánto se puede alejar de ella.',
  frontera: 'La garantía es para el peor caso. Lo normal es que salga bastante mejor de lo que promete.',
  falsosAmigos: [
    {
      palabra: 'heurística',
      idioma: 'es',
      aclaracion: 'Una heurística puede funcionar muy bien, pero no promete nada.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'np-completo',
      vinculo: 'alternativa-a',
      explicacion: 'Es una de las salidas cuando el problema es NP-completo y hay que contestar igual.',
    },
  ],
  citas: [{ recurso: 'dpv-2006-ch09', lugar: '§9.2, p. 8' }],
});
