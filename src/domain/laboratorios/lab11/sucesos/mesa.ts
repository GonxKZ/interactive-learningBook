/** Sucesos: cómo se entera un servidor de que ha llegado algo, y a quién hace esperar mientras tanto. */
import type { Mesa } from '../../nucleo/motor.ts';
import { registrar } from '../../nucleo/motor.ts';
import { ESCENAS } from './escenas.ts';
import { motorDeSucesos } from './motor.ts';
import type { AccionDeSucesos, ConfiguracionDeSucesos, EstadoDeSucesos, SucesoDeSucesos } from './tipos.ts';

export const mesaDeSucesos: Mesa<ConfiguracionDeSucesos, EstadoDeSucesos, AccionDeSucesos, SucesoDeSucesos> =
  {
    ficha: {
      id: 'lab11/sucesos',
      titulo: 'Cien clientes y un solo hilo',
      resumen:
        'Un servidor pasa casi todo el tiempo esperando a que alguien hable. Aquí se compara a quién espera cada hilo, quién copia los datos y quién se queda parado cuando un cliente pide algo que tarda.',
      representa: [
        'Los avisos de epoll en Linux, por nivel y por flanco: en qué orden salen, cuándo se repiten y qué pasa si no se recogen todos.',
        'Las lecturas pedidas de antemano a io_uring, con sus dos colas y un búfer por conexión.',
        'Un hilo por cliente, un hilo para todos y un grupo de trabajo para lo que tarda. Con las mismas llegadas, un servidor de verdad contesta en el mismo orden, hace las mismas llamadas y se despierta las mismas veces, siempre que lo que llega a la vez esté todo antes de que se despierte.',
        'Los dos sitios por los que pasa un mensaje: el búfer del sistema y el del programa.',
      ],
      omite: [
        'Lo que llega en el mismo instante llega entero antes de que un hilo se despierte. En una máquina con varios núcleos, el primer mensaje ya lo pone en marcha, y puede despertarse y preguntar más veces que aquí.',
        'En las llamadas no se cuentan las que preparan el servidor, como apuntar cada conexión en epoll, ni leer del disco, ni cerrar.',
        'Los tiempos son redondos y están elegidos: entrar en el sistema y mover un mensaje cuestan 1 µs, y despertar a un hilo, 5. Sirven para comparar un servidor con otro.',
        'Un hilo solo suelta el núcleo cuando se duerme. Linux, además, reparte el tiempo entre los que quieren trabajar, y un cálculo largo no acapararía un núcleo.',
        'Cada cliente pide una cosa y la conexión se cierra al contestarle. Un servidor web suele dejarla abierta por si pide algo más.',
        'Las respuestas son cortas y siempre caben. No se ve lo que pasa cuando un cliente tarda en leer lo que se le manda.',
        'La copia que hace io_uring se cuenta cuando el hilo la recoge. En Linux, el momento exacto depende de cómo se abra.',
        'Un programa puede darle a io_uring un montón de búferes para que elija uno cuando llegue el dato. Con esa opción no hace falta apartar uno por conexión.',
      ],
      fuentes: [
        {
          recurso: '16_pap_1995_schmidt_reactor_event_demultiplexing_pattern',
          lugar: '§ 7, p. 2 y 3; límites del patrón, p. 10',
        },
        { recurso: '16_pap_1997_pyarali_harrison_schmidt_proactor_pattern', lugar: 'p. 2 a 5 y § 6, p. 7' },
        { recurso: '16_gui_1999_kegel_the_c10k_problem', lugar: '§ I/O Strategies, apartados 1 a 4' },
        { recurso: '16_pap_2019_axboe_efficient_io_with_io_uring', lugar: '§ 4.0, p. 3; § 5.0, p. 6, 8 y 9' },
      ],
    },
    motor: motorDeSucesos,
    escenarios: ESCENAS,
  };

export default registrar(mesaDeSucesos);
