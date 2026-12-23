import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'prediccion-en-el-cliente',
  nombre: 'predicción en el cliente',
  ingles: 'client-side prediction',
  variantes: ['predicción del cliente', 'client side prediction'],
  necesidad:
    'Si solo el servidor mueve a tu personaje, entre que aprietas una tecla y lo ves moverse hay un viaje de ida y vuelta por la red. Con un módem eran más de 300 ms.',
  definicion:
    'El cliente aplica enseguida tus órdenes con las mismas reglas que usa el servidor, sin esperar respuesta. Cuando llega el estado del servidor, que es de hace un rato, parte de él y vuelve a aplicar las órdenes que el servidor aún no había visto.',
  frontera:
    'Solo sirve para lo que depende de tus teclas. Si otra persona te empuja o cierra una puerta, el cliente se equivoca y hay que corregirlo. El servidor tiene siempre la última palabra.',
  falsosAmigos: [
    {
      palabra: 'predicción de saltos',
      idioma: 'es',
      aclaracion:
        'Es de un procesador, que apuesta por dónde seguirá el programa. Comparten la idea de adelantarse y deshacer si se falla.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'simulacion-determinista',
      vinculo: 'presupone',
      explicacion:
        'El cliente y el servidor tienen que mover al personaje igual. Si no, habría que corregirlo en cada mensaje.',
    },
    {
      termino: 'lockstep',
      vinculo: 'se-distingue-de',
      explicacion: 'En lockstep nadie se adelanta y no hay nada que corregir.',
    },
  ],
  citas: [
    {
      recurso: '15_gui_2009_fiedler_what_every_programmer_needs_to_know_game_networking',
      lugar: '«Client-Side Prediction»',
    },
    { recurso: 'id-software-1997-quake', lugar: 'QW/client/cl_pred.c, CL_PredictMove' },
  ],
});
