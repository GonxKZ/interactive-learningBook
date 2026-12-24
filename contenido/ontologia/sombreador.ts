import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sombreador',
  nombre: 'sombreador',
  ingles: 'shader',
  variantes: [
    'shader',
    'shaders',
    'sombreador de vértices',
    'sombreador de fragmentos',
    'sombreador de píxeles',
    'vertex shader',
    'fragment shader',
  ],
  necesidad: 'Una tarjeta que trae un botón para la luz y otro para la niebla no sirve para dibujar agua.',
  definicion:
    'Un programa pequeño que la GPU ejecuta una vez por cada vértice o por cada fragmento. Recibe los datos del suyo y deja un resultado para la etapa siguiente.',
  frontera:
    'No ve a sus vecinos ni lo que están calculando. Si necesita algo de otro píxel, tiene que haberse dibujado antes en una textura.',
  falsosAmigos: [
    {
      palabra: 'sombra',
      idioma: 'es',
      aclaracion: 'Ningún sombreador hace sombras por llamarse así. *To shade* es dar tono a un dibujo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cauce-grafico',
      vinculo: 'parte-de',
      explicacion: 'Va en un sitio fijo del cauce, y lo que recibe y lo que entrega está acordado.',
    },
  ],
  citas: [
    { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 5, p. 26' },
    { recurso: '15_lib_2004_nvidia_gpugems1_ch37_toolkit_computation_gpus', lugar: '§ 37.1.2' },
  ],
});
