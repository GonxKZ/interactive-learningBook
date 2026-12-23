import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'iluminacion-global',
  nombre: 'iluminación global',
  ingles: 'global illumination',
  variantes: ['global illumination', 'luz indirecta', 'GI'],
  necesidad: 'En una habitación con una sola ventana, el techo no ve el sol y aun así no está negro.',
  definicion:
    'Cálculo de la luz que llega a cada sitio contando la que ha rebotado antes en otros, y no solo la que viene derecha de una lámpara o del cielo.',
  frontera:
    'Cada rebote depende de todos los demás sitios, así que no hay manera de calcularla entera en un fotograma. Lo que se hace es aproximarla, guardarla o las dos cosas.',
  falsosAmigos: [
    {
      palabra: 'global',
      idioma: 'es',
      aclaracion:
        'Quiere decir que cada punto depende de toda la escena. No es una luz que lo ilumine todo por igual.',
    },
  ],
  lenguajes: null,
  vecinos: [],
  citas: [{ recurso: '15_pap_2022_wright_narkowicz_kelly_lumen_ue5_siggraph', lugar: 'pp. 3, 10 y 12' }],
});
