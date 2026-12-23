import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'rasterizacion-por-software',
  nombre: 'rasterización por software',
  ingles: 'software rasterization',
  variantes: ['software rasterization', 'rasterizador por software', 'rasterizar por software'],
  necesidad:
    'El circuito que pinta triángulos trabaja con bloques de cuatro píxeles, y con triángulos de uno solo tira tres de cada cuatro.',
  definicion:
    'Averiguar qué píxeles cubre un triángulo y cuál queda delante con un programa corriente, que hoy suele ser un sombreador de cálculo, en lugar de hacerlo con el circuito de la GPU que está para eso.',
  frontera:
    'Compensa con triángulos pequeños. Con los grandes gana el circuito, y por eso Nanite elige uno u otro en cada grupo.',
  falsosAmigos: [
    {
      palabra: 'por software',
      idioma: 'es',
      aclaracion:
        'Antes quería decir que lo hacía la CPU, como en los juegos anteriores a las tarjetas 3D. Aquí corre en la GPU, pero sin su circuito de pintar triángulos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'grupo-de-triangulos',
      vinculo: 'presupone',
      explicacion: 'Se decide con el tamaño que tienen en la pantalla los triángulos de cada grupo.',
    },
  ],
  citas: [{ recurso: '15_pap_2021_karis_stubbe_wihlidal_nanite_siggraph', lugar: 'pp. 80–88' }],
});
