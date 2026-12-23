import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'red-de-confianza-cero',
  nombre: 'red de confianza cero',
  ingles: 'zero trust networking',
  variantes: ['confianza cero', 'zero trust'],
  necesidad: 'Si dentro de la oficina todo está abierto, basta con enchufarse en una sala de reuniones.',
  definicion:
    'Que estar conectado a la red de la empresa no dé permiso para nada. Se pregunta quién es la persona y con qué aparato viene, esté donde esté.',
  frontera: 'No quiere decir que no se confíe en nadie. Lo que no cuenta es el sitio desde el que se llega.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'minimo-privilegio',
      vinculo: 'presupone',
      explicacion: 'Es una de las cosas que hay que cambiar para que cada uno pueda solo lo suyo.',
    },
  ],
  citas: [{ recurso: '16_lib_2020_google_bsrs_05_design_least_privilege', lugar: '«Zero Trust Networking»' }],
});
