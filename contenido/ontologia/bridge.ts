import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bridge',
  nombre: 'Bridge',
  ingles: 'Bridge',
  variantes: ['patrón Bridge', 'puente'],
  necesidad:
    'Una clase cambia a menudo por dentro, y cada cambio obliga a compilar otra vez a todos los que la usan.',
  definicion:
    'Patrón que separa lo que se ve de una pieza de cómo está hecha, y las une con un puntero. Quien la usa solo conoce el puntero.',
  frontera:
    'Con una sola manera de estar hecha se le llama también PImpl en C++. Adapter une dos piezas que ya existían, y Bridge se pone antes de que exista la segunda.',
  falsosAmigos: [
    {
      palabra: 'bridge',
      idioma: 'en',
      aclaracion: 'En una red es un aparato que une dos tramos. Aquí es un puntero.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'patron-de-diseno',
      vinculo: 'es-un',
      explicacion: 'Une dos partes con un puntero para poder cambiar una sin tocar la otra.',
    },
    {
      termino: 'adapter',
      vinculo: 'se-distingue-de',
      explicacion:
        'Adapter une dos piezas que ya estaban hechas. Bridge se pone para que la segunda se pueda cambiar.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop',
      lugar: '«A Catalog Overview», p. 13',
    },
  ],
});
