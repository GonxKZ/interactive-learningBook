import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'riesgo-de-datos',
  nombre: 'riesgo de datos',
  ingles: 'data hazard',
  variantes: ['data hazard', 'RAW', 'read after write'],
  necesidad:
    'En un cauce, una instrucción puede llegar a leer un registro antes de que otra anterior lo haya escrito. Sin un nombre para eso no se puede explicar por qué el procesador se para.',
  definicion:
    'Situación en la que una instrucción que está en el cauce necesita un dato que otra anterior todavía no ha dejado donde ella lo busca. Si nadie lo detecta, lee un valor viejo.',
  frontera:
    'Depende del programa y también del procesador. La misma pareja de instrucciones puede parar un cauce y no parar otro, según tengan [[adelantamiento]] y cuántas etapas haya. La dependencia está en el programa. El riesgo aparece al ejecutarla con un cauce concreto.',
  falsosAmigos: [
    {
      palabra: 'data race',
      idioma: 'en',
      aclaracion:
        'Una carrera de datos es otra cosa. Ocurre entre dos hilos que tocan la misma memoria sin coordinarse, y esa no la arregla el procesador.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'adelantamiento',
      vinculo: 'presupone',
      explicacion: 'Buena parte de estos riesgos se resuelven llevando el dato por un atajo.',
    },
    {
      termino: 'riesgo-de-control',
      vinculo: 'se-distingue-de',
      explicacion: 'Aquí falta un número. En el de control falta saber qué instrucción viene después.',
    },
  ],
  citas: [
    { recurso: '02-bakhvalov-2024-perf-book-2ed', lugar: '§3.2, p. 40' },
    { recurso: 'mutlu-eth-2021-lec15b-ooo', lugar: 'p. 5' },
  ],
});
