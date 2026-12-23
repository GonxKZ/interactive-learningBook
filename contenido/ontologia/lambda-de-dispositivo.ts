import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'lambda-de-dispositivo',
  nombre: 'lambda de dispositivo',
  ingles: 'extended lambda',
  variantes: ['extended lambda', 'lambda extendida', 'lambdas de dispositivo'],
  necesidad:
    'Un kernel que recorre un vector siempre tiene la misma forma, y lo único que cambia es lo que se hace con cada elemento. Para no escribir un kernel por cada cosa hay que poder pasarle esa parte desde la CPU.',
  definicion:
    'Una lambda escrita en código de la CPU y marcada con `__device__`, que se compila para la GPU. Se le puede pasar a un kernel como si fuera un dato, con copias de las variables que usa.',
  frontera:
    'Una lambda escrita dentro de un kernel no necesita la marca, porque ya está en el lado de la GPU. A esa no se la llama así.',
  falsosAmigos: [
    {
      palabra: 'extendida',
      idioma: 'es',
      aclaracion:
        'En el manual se llama *extended* porque amplía C++. No tiene más capacidad que una lambda corriente, y de hecho tiene menos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'expresion-lambda',
      vinculo: 'es-un',
      explicacion: 'Se escribe igual, con la marca detrás de los corchetes.',
    },
    {
      termino: 'plantilla-de-funcion',
      vinculo: 'presupone',
      explicacion:
        'El kernel que la recibe tiene que ser una plantilla, porque cada lambda es de un tipo distinto.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§5.3.8.2 y §5.3.8.4, págs. 557 a 565' },
  ],
});
