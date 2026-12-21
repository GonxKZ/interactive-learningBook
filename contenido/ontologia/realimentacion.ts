import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'realimentacion',
  nombre: 'realimentación',
  ingles: 'feedback',
  variantes: ['retroalimentación', 'lazo de realimentación', 'feedback'],
  necesidad:
    'Una puerta contesta mirando solo lo que tiene en las entradas en ese momento. Para que un circuito se acuerde de algo, lo que ya ha contestado tiene que volver a contar como entrada.',
  definicion:
    'Conexión por la que la salida de un sistema llega de vuelta a su propia entrada e influye en lo que hará después.',
  frontera:
    'Que haya un camino de vuelta no basta para que el circuito recuerde. Si al dar la vuelta el valor llega negado, como en un anillo de tres inversores, el circuito oscila sin parar. Solo guarda un bit cuando al volver confirma lo que había.',
  falsosAmigos: [
    {
      palabra: 'feedback',
      idioma: 'en',
      aclaracion:
        'En una conversación es la opinión que alguien te devuelve sobre tu trabajo. En un circuito es un cable, y lo que vuelve por él es la propia salida.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'biestable',
      vinculo: 'se-distingue-de',
      explicacion:
        'La realimentación es la conexión de vuelta. El biestable es un circuito concreto que la usa para tener dos estados estables.',
    },
  ],
  citas: [
    { recurso: 'von-neumann-1945-edvac', lugar: '§7.5, p. 12' },
    { recurso: 'valvano-2014-ebook-c10-fsm', lugar: '§10.1' },
  ],
});
