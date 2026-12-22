import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'trampa',
  nombre: 'trampa',
  ingles: 'trap',
  variantes: ['trap', 'trampas'],
  necesidad:
    'Al núcleo se llega por tres motivos muy distintos: una petición del programa, una instrucción que falla y el aviso de un dispositivo. El procesador hace lo mismo en los tres, y conviene tener un nombre para eso que hace.',
  definicion:
    'Salto forzado del procesador al núcleo. A la vez que sube al [[modo-privilegiado|modo privilegiado]], guarda dónde estaba y continúa en una dirección que fijó el núcleo.',
  frontera:
    'La trampa es solo el salto. Guardar los registros, cambiar de pila y averiguar el motivo ya es trabajo del núcleo. Tampoco es un cambio de programa, porque lo normal es volver al mismo que se dejó.',
  falsosAmigos: [
    {
      palabra: 'trap',
      idioma: 'en',
      aclaracion:
        'Cada obra le da un alcance. El libro de xv6 llama así a los tres motivos, OSTEP sobre todo a la instrucción de la petición, e Intel a las excepciones que se anuncian después de ejecutar la instrucción, como la de un punto de parada.',
    },
    {
      palabra: 'trampolín',
      idioma: 'es',
      aclaracion:
        'En xv6 es una página de código que está en la misma dirección en el mapa del programa y en el del núcleo, para poder cambiar de uno a otro sin perderse.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'modo-privilegiado',
      vinculo: 'presupone',
      explicacion: 'El salto y el cambio de nivel van juntos. Por separado no protegerían nada.',
    },
    {
      termino: 'interrupcion',
      vinculo: 'se-distingue-de',
      explicacion:
        'La interrupción es uno de los motivos. La trampa es lo que hace el procesador al recibirla.',
    },
  ],
  citas: [
    { recurso: '03-libro-2025-xv6-riscv-rev5', lugar: 'cap. 4 y §4.1, págs. 43 a 45' },
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§6.8.8, pág. 6-22, y §7.5' },
  ],
});
