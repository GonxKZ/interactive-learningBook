import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'problema-de-la-parada',
  nombre: 'problema de la parada',
  ingles: 'halting problem',
  variantes: ['halting problem', 'problema de parada'],
  necesidad:
    'Un programa lleva un rato sin contestar. Estaría bien tener otro que dijera, sin esperar, si acabará.',
  definicion:
    'Dados el texto de un programa y su entrada, decir si se parará. Ningún programa lo resuelve en todos los casos, porque de cualquiera que lo intentara se podría escribir otro que le preguntara por sí mismo e hiciera lo contrario.',
  frontera:
    'Que no haya un método general no impide saberlo de programas concretos. De muchos se demuestra en pocas líneas. Y si la memoria es fija, en teoría basta con esperar a que se repita un estado, aunque casi nunca dé tiempo.',
  falsosAmigos: [
    {
      palabra: 'parada',
      idioma: 'es',
      aclaracion:
        'No se trata de que el programa se quede bloqueado esperando algo, que es lo que uno suele decir de una aplicación que «se ha parado». Aquí pararse es acabar.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'decidible',
      vinculo: 'se-distingue-de',
      explicacion: 'Es el ejemplo más conocido de problema que no lo es. Solo se puede confirmar el sí.',
    },
    {
      termino: 'terminacion',
      vinculo: 'presupone',
      explicacion: 'Pregunta por la terminación de un programa con una entrada concreta.',
    },
  ],
  citas: [
    { recurso: 'erickson-2018-undecidable', lugar: '§7.9, teorema 12, p. 8' },
    { recurso: 'turing-1936-computable-numbers', lugar: '§8, pp. 246 y 247' },
  ],
});
