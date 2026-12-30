import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'modelo-de-cache-ideal',
  nombre: 'modelo de caché ideal',
  ingles: 'ideal-cache model',
  variantes: ['caché ideal', 'ideal cache', 'modelo (M, B)'],
  necesidad:
    'Para comparar algoritmos por los datos que mueven hace falta contar sin nombrar un procesador concreto.',
  definicion:
    'Una caché en la que caben M números en líneas de B, cualquier línea puede ir a cualquier hueco y al llenarse sale la que más va a tardar en volver a usarse.',
  frontera:
    'No se puede construir, porque habría que conocer el futuro. Sirve para contar, y con LRU y el doble de sitio no se falla más del doble. No tiene conjuntos, así que no ve los fallos de conflicto, ni tampoco lo que se trae por adelantado.',
  falsosAmigos: [
    {
      palabra: 'ideal',
      idioma: 'es',
      aclaracion:
        'Aquí quiere decir simplificada para poder contar. También falla, y mucho, si el programa le pide demasiado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'politica-de-reemplazo',
      vinculo: 'presupone',
      explicacion: 'La suya es la óptima, que mira lo que se va a pedir después.',
    },
    {
      termino: 'asociatividad-de-cache',
      vinculo: 'se-distingue-de',
      explicacion:
        'En una caché de verdad cada línea tiene unos pocos huecos donde ir. En el modelo los tiene todos.',
    },
  ],
  citas: [{ recurso: 'mit-6172-2018-lec14', lugar: 'pp. 10 y 11' }],
});
