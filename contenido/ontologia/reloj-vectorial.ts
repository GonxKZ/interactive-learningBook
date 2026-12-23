import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reloj-vectorial',
  nombre: 'reloj vectorial',
  ingles: 'vector clock',
  variantes: ['relojes vectoriales', 'vector de versiones'],
  necesidad:
    'Dos personas cambian el mismo dato en dos copias, y hay que saber si una había visto el cambio de la otra antes de borrar ninguno.',
  definicion:
    'Lista con un contador por máquina, que dice cuántos sucesos de cada una se conocen. Un suceso ocurre antes que otro justo cuando su lista es menor en todo o igual, sin ser la misma.',
  frontera:
    'Crece con el número de máquinas, y hay que saber cuáles son. Si dos listas no se pueden ordenar los sucesos son concurrentes, y qué hacer entonces lo decide el programa.',
  falsosAmigos: [
    {
      palabra: 'vector',
      idioma: 'es',
      aclaracion:
        'El de la física tiene longitud y dirección. A este solo se le parece en que son varios números juntos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'reloj-de-lamport',
      vinculo: 'alternativa-a',
      explicacion: 'Guarda un solo número, ocupa menos y no distingue lo concurrente.',
    },
    {
      termino: 'ocurre-antes',
      vinculo: 'se-implementa-con',
      explicacion: 'Comparar dos listas contesta a si uno ocurre antes que otro.',
    },
  ],
  citas: [
    { recurso: '16_pap_1989_mattern_virtual_time_global_states_vector_clocks', lugar: '§7 y §8, pp. 7-9' },
    { recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes', lugar: '§4.1, pp. 38-39' },
  ],
});
