import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-una-senal',
  titulo: 'Una señal que llega a un proceso dormido',
  unidadDeTiempo: null,
  participantes: [
    { id: 'kill', nombre: 'La orden `kill`', queEs: 'Un proceso cualquiera del mismo usuario.' },
    {
      id: 'nucleo',
      nombre: 'El núcleo',
      queEs: 'Guarda la ficha de los dos y decide cuándo sigue cada uno.',
      termino: 'nucleo-del-sistema-operativo',
    },
    {
      id: 'cuenta',
      nombre: '`cuenta`',
      queEs: 'El programa que cuenta señales. Está dentro de `usleep`.',
      termino: 'proceso',
    },
  ],
  intercambios: [
    {
      id: 'pide-dormir',
      de: 'cuenta',
      a: 'nucleo',
      sale: 1,
      llega: 2,
      texto: 'usleep(1000)',
      explicacion: 'El programa pide que lo despierten dentro de un milisegundo y deja el procesador.',
    },
    {
      id: 'pide-avisar',
      de: 'kill',
      a: 'nucleo',
      sale: 3,
      llega: 4,
      texto: 'kill(cuenta, SIGUSR1)',
      explicacion:
        'Quien manda la señal no toca al otro proceso. Le pide al núcleo que la apunte, y el núcleo comprueba antes que los dos son del mismo dueño.',
    },
    {
      id: 'vuelve-kill',
      de: 'nucleo',
      a: 'kill',
      sale: 4.5,
      llega: 5.5,
      texto: '0',
      explicacion:
        'El 0 dice que la señal ha quedado apuntada. No dice que el otro proceso se haya enterado.',
    },
    {
      id: 'entra-en-el-manejador',
      de: 'nucleo',
      a: 'cuenta',
      sale: 6,
      llega: 7,
      texto: 'vuelve por `una_mas`',
      explicacion:
        'El núcleo despierta al proceso antes de hora. Al devolverlo al modo usuario ve la señal pendiente, guarda en su pila los registros que tenía y pone la dirección de `una_mas` como siguiente instrucción.',
    },
    {
      id: 'sale-del-manejador',
      de: 'cuenta',
      a: 'nucleo',
      sale: 8.5,
      llega: 9.5,
      texto: 'sigreturn()',
      explicacion:
        'Cuando la función acaba, un trocito de código que puso la biblioteca pide al núcleo que devuelva los registros guardados.',
    },
    {
      id: 'sigue-donde-estaba',
      de: 'nucleo',
      a: 'cuenta',
      sale: 10,
      llega: 11,
      texto: 'usleep devuelve -1',
      explicacion:
        'El programa sigue por donde iba, con los mismos registros. Lo único que nota es que `usleep` ha acabado antes de tiempo y lo dice.',
    },
  ],
  actividades: [
    {
      id: 'duerme',
      de: 'cuenta',
      desde: 1.5,
      hasta: 7,
      texto: 'dormido',
      explicacion: 'No ejecuta nada. No puede mirar si le han mandado algo.',
      espera: true,
    },
    {
      id: 'manejador',
      de: 'cuenta',
      desde: 7,
      hasta: 8.5,
      texto: 'una_mas',
      explicacion: 'La función del programa que suma uno. Nadie la ha llamado desde `main`.',
      espera: false,
    },
    {
      id: 'sigue',
      de: 'cuenta',
      desde: 11,
      hasta: 12,
      texto: 'el bucle de main',
      explicacion: 'Mira `seguir` y vuelve a dormirse.',
      espera: false,
    },
    {
      id: 'apunta',
      de: 'nucleo',
      desde: 4,
      hasta: 6,
      texto: 'apunta y despierta',
      explicacion:
        'Enciende el bit de `SIGUSR1` en la ficha del proceso. Si ya estaba encendido, no cambia nada, y por eso cinco señales iguales pueden quedarse en una.',
      espera: false,
    },
  ],
  citas: [
    {
      recurso: '03-especificacion-2025-man-man7_signal',
      lugar:
        '«Execution of signal handlers» y «Interruption of system calls and library functions by signal handlers»',
    },
  ],
};

export default secuencia;
