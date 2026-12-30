import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'renderizado-basado-en-fisica',
  nombre: 'renderizado basado en física',
  ingles: 'physically based rendering',
  variantes: ['physically based rendering', 'PBR', 'physically based shading', 'sombreado basado en física'],
  necesidad:
    'Un material ajustado para verse bien de día se veía mal de noche, y había que volver a ajustarlo en cada escena.',
  definicion:
    'Escribir los materiales con medidas de la superficie, como el color y la rugosidad, y calcular la luz con una función que no saca más de la que entra. Así un material sirve en cualquier sitio sin retocarlo.',
  frontera:
    'Está basado en la física y no la calcula. Lleva dentro funciones ajustadas a ojo, y se deja sin contar buena parte de los rebotes.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'microfaceta',
      vinculo: 'se-implementa-con',
      explicacion: 'Es el modelo de superficie que usan casi todos.',
    },
  ],
  citas: [
    { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 43, p. 379' },
    { recurso: '15_pap_2012_burley_physically_based_shading_disney_siggraph', lugar: '§ 5.1' },
  ],
});
