import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sincroniza-con',
  nombre: 'sincroniza con',
  ingles: 'synchronizes with',
  variantes: ['synchronizes-with', 'sincronizar con'],
  necesidad:
    'Lo que un hilo escribe en su orden puede llegarle a otro de cualquier manera. Tiene que haber alguna operación que, vista desde el otro lado, garantice que todo lo anterior ya está.',
  definicion:
    'Lo que hace una operación de un [[hilo|hilo]] con otra de otro hilo cuando la segunda lee lo que dejó la primera y las dos están hechas para eso. Soltar un cerrojo sincroniza con cogerlo después, y escribir con `release`, con la lectura `acquire` que encuentra ese valor.',
  frontera:
    'Solo ocurre si la lectura encuentra lo que se escribió. Si llega pronto y lee lo de antes, no se ha sincronizado con nadie. Con `relaxed` no ocurre nunca.',
  falsosAmigos: [
    {
      palabra: 'sincronizar',
      idioma: 'es',
      aclaracion:
        'En la calle se sincronizan dos relojes, o dos personas que saltan a la vez. Aquí se trata de que una cosa quede detrás de la otra.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ocurre-antes',
      vinculo: 'parte-de',
      explicacion: 'Es una de las dos clases de flecha con las que se construye.',
    },
    {
      termino: 'mutex',
      vinculo: 'presupone',
      explicacion: 'Es lo que hace que quien coge el cerrojo vea lo que dejó el anterior.',
    },
  ],
  citas: [{ recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§6.10.2.2, párr. 6' }],
});
