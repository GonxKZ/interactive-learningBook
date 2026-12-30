import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'variedad-de-contacto',
  nombre: 'variedad de contacto',
  ingles: 'contact manifold',
  variantes: ['variedades de contacto', 'manifold', 'contact manifold'],
  necesidad: 'Una caja apoyada en una mesa la toca en todo un lado. Con un solo punto de apoyo se volcaría.',
  definicion:
    'Conjunto de puntos con los que se representa dónde se tocan dos cuerpos. Llevan una normal común, y cada uno guarda cuánto se ha metido y un identificador para reconocerlo en el paso siguiente.',
  frontera:
    'Es una aproximación con uno o dos puntos en el plano y unos cuatro en el espacio, que alcanzan para que la caja no gire.',
  falsosAmigos: [
    {
      palabra: 'manifold',
      idioma: 'en',
      aclaracion:
        'En matemáticas una variedad es un espacio que de cerca parece plano. Aquí son unos cuantos puntos de esa superficie de contacto.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'eje-separador',
      vinculo: 'se-implementa-con',
      explicacion: 'El eje dice qué caras se tocan, y los puntos salen de recortar una contra la otra.',
    },
  ],
  citas: [{ recurso: '15_pap_2007_catto_contact_manifolds_gdc', lugar: 'pp. 3–8, 18 y 19' }],
});
