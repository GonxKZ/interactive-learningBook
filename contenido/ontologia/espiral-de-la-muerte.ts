import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'espiral-de-la-muerte',
  nombre: 'espiral de la muerte',
  ingles: 'spiral of death',
  variantes: [],
  necesidad:
    'Un bucle de paso fijo tiene que simular todo el tiempo que pasa, también el que tarda en simular. Hacía falta un nombre para lo que ocurre cuando no da abasto.',
  definicion:
    'Lo que le pasa a un bucle de paso fijo cuando calcular los pasos de un fotograma cuesta más tiempo del que esos pasos avanzan. El fotograma siguiente tiene más pasos que dar, tarda todavía más, y así sin fin.',
  frontera:
    'Solo empieza si un paso cuesta, de forma sostenida, más de lo que dura. Un atasco suelto se recupera en unos pocos fotogramas. Con un tope al tiempo que entra en el acumulador no se produce, y a cambio el juego va más despacio que el reloj.',
  falsosAmigos: [
    {
      palabra: 'hiperpaginación',
      idioma: 'es',
      aclaracion:
        'Se parece en que el sistema gasta el tiempo en ponerse al día. La causa es otra, la falta de memoria.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'paso-de-tiempo-fijo',
      vinculo: 'presupone',
      explicacion: 'Con paso variable no ocurre, porque el mundo avanza de una vez lo que haga falta.',
    },
  ],
  citas: [{ recurso: '15_gui_2004_fiedler_fix_your_timestep', lugar: '«Semi-fixed timestep»' }],
});
