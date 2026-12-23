import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'campo-de-distancias-con-signo',
  nombre: 'campo de distancias con signo',
  ingles: 'signed distance field',
  variantes: ['campos de distancias con signo', 'signed distance field', 'SDF', 'campo de distancias'],
  necesidad:
    'Para saber con qué choca un rayo sin probar triángulos, ayuda que cada sitio sepa cuánto hueco tiene alrededor.',
  definicion:
    'Función que a cada punto le da la distancia hasta la superficie más cercana, positiva si está fuera y negativa si está dentro.',
  frontera:
    'Guardada en una rejilla no ve lo que sea más fino que la separación entre muestras. Y al llegar a la superficie dice dónde es y hacia dónde mira, pero no de qué está hecha.',
  falsosAmigos: [
    {
      palabra: 'field',
      idioma: 'en',
      aclaracion:
        'Aquí es un valor en cada punto del espacio, como en un campo magnético. Los campos de una estructura son otra cosa.',
    },
  ],
  lenguajes: null,
  vecinos: [],
  citas: [{ recurso: '15_pap_2022_wright_narkowicz_kelly_lumen_ue5_siggraph', lugar: 'pp. 6, 34 y 48' }],
});
