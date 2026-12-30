import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'frustum-de-vision',
  nombre: 'pirámide de visión',
  ingles: 'view frustum',
  variantes: ['frustum', 'view frustum', 'frustum de visión', 'tronco de visión'],
  necesidad: 'La cámara ve un trozo del mundo, y lo que se quede fuera no hay ni que proyectarlo.',
  definicion:
    'El trozo del espacio que cabe en la imagen. Tiene la punta en el ojo y cuatro planos que pasan por los lados de la pantalla.',
  frontera: 'Estar dentro no es verse. Una pared puede taparlo.',
  falsosAmigos: [
    {
      palabra: 'frustum',
      idioma: 'en',
      aclaracion:
        'En geometría es un tronco de pirámide, sin la punta. Se corta por delante, muy cerca del ojo, para no dividir entre cero.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'conjunto-potencialmente-visible',
      vinculo: 'se-distingue-de',
      explicacion: 'El conjunto depende de dónde está el ojo, y la pirámide, de hacia dónde mira.',
    },
  ],
  citas: [
    {
      recurso: '15_lib_1997_abrash_gpbb_ch65_3d_clipping_and_other_thoughts',
      lugar: '§ Clipping to the Frustum',
    },
  ],
});
