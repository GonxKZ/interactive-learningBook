import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cqrs',
  nombre: 'CQRS',
  ingles: 'Command Query Responsibility Segregation',
  variantes: ['separar lectura y escritura'],
  necesidad:
    'Para vender un billete hay que comprobar cinco reglas. Para enseñar la lista de ventas hay que juntar cuatro tablas. El mismo modelo hace mal las dos cosas.',
  definicion: 'Usar un modelo para cambiar los datos y otro para leerlos.',
  frontera: 'Pueden estar en la misma base de datos. Si están en dos, el de leer va un poco por detrás.',
  falsosAmigos: [
    {
      palabra: 'CQS',
      idioma: 'en',
      aclaracion:
        'Es la regla de que un método que contesta no cambie nada, y uno que cambia no conteste. CQRS se lo pide a modelos enteros.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'proyeccion-de-lectura',
      vinculo: 'se-implementa-con',
      explicacion: 'El modelo de leer suele ser una.',
    },
    {
      termino: 'almacenar-eventos',
      vinculo: 'se-distingue-de',
      explicacion: 'No hace falta guardar eventos para separar los dos modelos.',
    },
  ],
  citas: [
    { recurso: '16_gui_2011_fowler_cqrs', lugar: '«CQRS»' },
    { recurso: '16_gui_2026_microsoft_cloud_pattern_cqrs', lugar: '«Solution»' },
  ],
});
