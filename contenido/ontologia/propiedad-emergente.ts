import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'propiedad-emergente',
  nombre: 'propiedad emergente',
  ingles: 'emergent property',
  variantes: ['propiedades emergentes'],
  necesidad:
    'Se pide que un servicio sea fiable, y al abrir el código no hay ningún módulo que se encargue de eso.',
  definicion:
    'Lo que se puede decir de un sistema entero y no está escrito en ninguna de sus partes. Que sea seguro o que aguante depende de cómo se reparten las piezas, de cómo se llaman unas a otras y de cómo se instalan.',
  frontera:
    'No se comprueba con una prueba que siga los pasos de quien lo usa. Y cuando falta casi nunca se puede añadir al final, porque habría que cambiar cómo está partido.',
  falsosAmigos: [
    {
      palabra: 'emergente',
      idioma: 'es',
      aclaracion:
        'Viene de emerger, asomar. Son las que aparecen al juntar las partes, sin que nadie las haya escrito.',
    },
  ],
  lenguajes: null,
  vecinos: [],
  citas: [
    {
      recurso: '16_lib_2020_google_bsrs_04_design_tradeoffs',
      lugar: '«Reliability and Security as Emergent Properties of System Design»',
    },
  ],
});
