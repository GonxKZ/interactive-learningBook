import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ejecucion-hasta-completar',
  nombre: 'ejecución hasta completar',
  ingles: 'run to completion',
  variantes: ['run-to-completion', 'RTC', 'ejecutar hasta completar'],
  necesidad:
    'Mientras una máquina de estados cambia, ha salido de un estado y todavía no ha entrado en el otro. Un evento atendido en ese momento la encuentra en ningún sitio.',
  definicion:
    'Regla por la que una máquina de estados acaba con un evento antes de empezar con el siguiente. Los que llegan mientras tanto esperan en una cola.',
  frontera:
    'No quiere decir que se quede con el procesador. Otra tarea más urgente la puede interrumpir a mitad, siempre que no toque lo que es de la primera. El precio es la espera, porque un evento urgente aguarda a que acabe el que se esté tratando, así que ninguno puede tardar mucho.',
  falsosAmigos: [
    {
      palabra: 'atómico',
      idioma: 'es',
      aclaracion:
        'Una operación atómica se ve desde fuera entera o nada. Aquí los demás pueden ver los efectos a medias, como una luz ya apagada y la otra sin encender. Lo que no puede pasar es que la propia máquina empiece otra cosa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'maquina-de-estados',
      vinculo: 'presupone',
      explicacion: 'Dice cómo se le dan los eventos para que siempre la encuentren en un estado.',
    },
    {
      termino: 'objeto-activo',
      vinculo: 'parte-de',
      explicacion: 'Cada objeto activo atiende así los suyos.',
    },
  ],
  citas: [
    { recurso: 'samek-2009-uml-statecharts-cpp-2ed', lugar: '§2.2.8, p. 84 y 85 del PDF' },
    { recurso: 'samek-2009-uml-statecharts-cpp-2ed', lugar: '§4.7.9, p. 213 del PDF' },
  ],
});
