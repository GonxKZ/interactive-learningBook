import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'riesgo-de-control',
  nombre: 'riesgo de control',
  ingles: 'control hazard',
  variantes: ['control hazard', 'branch hazard'],
  necesidad:
    'El cauce tiene que buscar una instrucción en cada ciclo, y después de un salto puede que aún no se sepa cuál.',
  definicion:
    'Situación en la que el procesador tiene que buscar la instrucción siguiente antes de saber cuál es, porque el salto que lo decide todavía no se ha resuelto.',
  frontera:
    'No solo lo causan los saltos condicionales. Un `ret` o una llamada a través de un puntero tampoco dicen adónde van hasta que se lee el registro o la memoria donde está la dirección.',
  falsosAmigos: [
    {
      palabra: 'control',
      idioma: 'es',
      aclaracion:
        'Aquí viene de *control flow*, el orden en que se ejecutan las instrucciones. No tiene que ver con las señales de control que gobiernan cada etapa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'burbuja',
      vinculo: 'presupone',
      explicacion: 'Lo más sencillo es esperar, y cada ciclo de espera es una burbuja.',
    },
    {
      termino: 'riesgo-de-datos',
      vinculo: 'se-distingue-de',
      explicacion: 'En el de datos se sabe qué instrucción toca y falta un operando.',
    },
  ],
  citas: [
    { recurso: '02-bakhvalov-2024-perf-book-2ed', lugar: '§3.2, p. 41' },
    { recurso: 'mutlu-eth-2022-lec18-branch-prediction', lugar: 'p. 4' },
  ],
});
