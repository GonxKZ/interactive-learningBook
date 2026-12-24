import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'microservicio',
  nombre: 'microservicio',
  ingles: 'microservice',
  variantes: ['microservicios', 'microservices'],
  necesidad:
    'En una aplicación que se publica entera, un cambio pequeño de un equipo tiene que esperar a los demás.',
  definicion:
    'Componente de una aplicación que se ejecuta en su propio proceso, se habla con los otros por mensajes y se puede publicar sin tocarlos.',
  frontera:
    'Los autores no dan una definición cerrada ni dicen cuánto tiene que medir. Si dos servicios se cambian siempre a la vez, seguramente son uno.',
  falsosAmigos: [
    {
      palabra: 'servicio de systemd',
      idioma: 'es',
      aclaracion: 'Es un proceso que arranca el sistema. No dice nada de cómo se parte una aplicación.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'monolito-modular',
      vinculo: 'alternativa-a',
      explicacion: 'Las mismas fronteras, dentro de un proceso.',
    },
    {
      termino: 'ley-de-conway',
      vinculo: 'se-distingue-de',
      explicacion: 'No dice cómo cortar. Dice que el corte se parecerá a los equipos.',
    },
  ],
  citas: [
    {
      recurso: '16_gui_2014_lewis_fowler_microservices',
      lugar: 'introducción y «Componentization via Services»',
    },
  ],
});
