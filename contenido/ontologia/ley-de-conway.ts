import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ley-de-conway',
  nombre: 'ley de Conway',
  ingles: "Conway's law",
  variantes: ["Conway's law"],
  necesidad:
    'Dos equipos que casi no se hablan hacen dos piezas que casi no encajan. Hacía falta decir que una cosa trae la otra.',
  definicion:
    'Observación de Melvin Conway de que una organización que diseña un sistema acaba haciendo un diseño que copia cómo se comunica la gente de esa organización.',
  frontera:
    'Habla de quién se comunica con quién, que puede no parecerse al organigrama. El artículo es de 1968 y no dice nada de servicios ni de contenedores.',
  falsosAmigos: [
    {
      palabra: 'Juego de la Vida',
      idioma: 'es',
      aclaracion: 'Es de otro Conway, John Horton, y no tiene nada que ver.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'microservicio',
      vinculo: 'se-distingue-de',
      explicacion: 'Lewis y Fowler usan la ley para decidir cómo repartir los servicios entre equipos.',
    },
  ],
  citas: [{ recurso: '16_gui_1968_conway_how_do_committees_invent', lugar: '«Conclusion»' }],
});
