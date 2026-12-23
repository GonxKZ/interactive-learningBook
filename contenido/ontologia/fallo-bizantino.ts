import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fallo-bizantino',
  nombre: 'fallo bizantino',
  ingles: 'Byzantine fault',
  variantes: ['fallo arbitrario', 'avería bizantina'],
  necesidad:
    'Una máquina estropeada no siempre se calla. Puede seguir contestando y decirle a cada una de las demás una cosa distinta, y los algoritmos que esperan silencio no lo notan.',
  definicion:
    'Fallo en el que una máquina puede hacer cualquier cosa, también mentir o contar versiones distintas de lo mismo. Entran las averías raras, los errores de programación que están en una sola copia y los ataques.',
  frontera:
    'No hace falta mala intención. Pero, como desde fuera no se sabe si la hay, los algoritmos suponen que todas las que fallan actúan de acuerdo para hacer el mayor daño posible.',
  falsosAmigos: [
    {
      palabra: 'byzantine',
      idioma: 'en',
      aclaracion:
        'En inglés corriente es algo enrevesado y retorcido, como un trámite sin fin. No dice nada de los generales de Bizancio.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fallo-parcial',
      vinculo: 'se-distingue-de',
      explicacion:
        'En un fallo parcial una parte deja de contestar y el resto sigue. Aquí contesta, y no se puede uno fiar.',
    },
    {
      termino: 'consenso',
      vinculo: 'se-distingue-de',
      explicacion:
        'Los algoritmos corrientes de consenso suponen que nadie miente. Con fallos bizantinos hacen falta otros, con más máquinas.',
    },
  ],
  citas: [
    { recurso: '16_pap_1982_lamport_shostak_pease_byzantine_generals_problem', lugar: '§1, p. 1' },
    { recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes', lugar: '§2.2, pp. 15-16' },
  ],
});
