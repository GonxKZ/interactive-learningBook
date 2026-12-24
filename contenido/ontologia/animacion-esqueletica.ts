import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'animacion-esqueletica',
  nombre: 'animación esquelética',
  ingles: 'skeletal animation',
  variantes: ['skeletal animation', 'skinning', 'linear blend skinning', 'mezcla lineal de huesos'],
  necesidad: 'Un personaje tiene veinte mil vértices, y nadie va a colocarlos a mano en cada imagen.',
  definicion:
    'Mover una malla con unos pocos huesos. Cada vértice dice a qué huesos sigue y cuánto a cada uno, y su sitio es la media de los sitios a los que lo llevaría cada hueso.',
  frontera:
    'La media de dos giros no es un giro. Cuando dos huesos vecinos giran mucho uno respecto del otro, la articulación se adelgaza.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sombreador',
      vinculo: 'se-implementa-con',
      explicacion:
        'La cuenta de cada vértice no depende de los demás, y se hace en el sombreador de vértices.',
    },
  ],
  citas: [{ recurso: '15_esp_2021_khronos_gltf_2_0_specification', lugar: '§ 3.7.3' }],
});
