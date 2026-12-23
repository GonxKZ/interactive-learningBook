import type { TablaExplicada, Visto } from '#dominio/explicaciones/tabla.ts';

const BORG = '16_pap_2015_verma_borg_cluster_management_google_eurosys';
const PROCESOS = 'Dos procesos';
const CONTENEDORES = 'Dos contenedores';
const MAQUINAS = 'Dos máquinas virtuales';

const donde = (linea: string): Visto => ({ ejemplo: 'contenedores/donde-estoy', linea });
const cuanta = (linea: string): Visto => ({ ejemplo: 'contenedores/cuanta-maquina-ve', linea });

const tabla: TablaExplicada = {
  id: 'tab-procesos-contenedores-y-maquinas',
  filas: [
    {
      id: 'nucleo',
      rotulo: 'Núcleo del sistema operativo',
      causa: 'Es quien contesta a las llamadas al sistema. Si es el mismo, un fallo suyo lo es para todos.',
      relaciones: [{ con: 'romper', explicacion: 'Lo que hay que romper sale de aquí.' }],
      celdas: [
        {
          columna: PROCESOS,
          causa: 'Es lo que tienen en común todos los programas que hay abiertos en tu ordenador.',
        },
        {
          columna: CONTENEDORES,
          causa:
            'Un contenedor es un proceso con la vista recortada, y sus llamadas van al núcleo de siempre.',
          casos: [
            {
              cuando: 'Se pregunta desde dentro qué núcleo hay',
              pasa: 'Contesta el de la máquina, con su versión de verdad. La imagen puede ser de otra distribución de Linux.',
              visto: donde('El núcleo es Linux 7.0.0-48-generic.'),
            },
          ],
          sinEllo:
            'No se puede poner en un contenedor un programa que necesite otro núcleo, como uno de Windows.',
        },
        {
          columna: MAQUINAS,
          causa: 'Cada una arranca el suyo, que puede ser de otra versión o de otro sistema.',
          casos: [
            {
              cuando: 'El invitado son diez bytes que no llaman a nadie',
              pasa: 'Funciona sin ningún núcleo dentro. Lo que pide se lo contesta el programa que hace de hipervisor.',
              visto: {
                ejemplo: 'virtualizacion/un-reloj-que-miente',
                linea: 'lee el puerto 0x71 y le contesto 0x62',
              },
            },
          ],
        },
      ],
    },
    {
      id: 'vista',
      rotulo: 'Lo que ve cada uno',
      causa: 'Lo que no se puede nombrar no se puede tocar, aunque esté en la misma máquina.',
      relaciones: [
        {
          con: 'nucleo',
          explicacion: 'La vista de un contenedor la recorta el núcleo, que sigue viéndolo todo.',
        },
      ],
      celdas: [
        {
          columna: PROCESOS,
          causa: 'Los dos preguntan por las mismas rutas y los mismos números. Los separan los permisos.',
        },
        {
          columna: CONTENEDORES,
          causa:
            'Depende de qué espacios se hayan separado. Los que no se separen se comparten, y no avisa nadie.',
          casos: [
            {
              cuando: 'Se cuentan los procesos',
              pasa: 'Salen los de dentro.',
              visto: donde('Veo 6 procesos en marcha.'),
            },
            {
              cuando: 'Se pregunta cuánto lleva encendida la máquina',
              pasa: 'Sale el tiempo de la de verdad, porque el espacio de tiempo no se separó.',
              visto: cuanta('esta máquina lleva encendida 103728 segundos'),
            },
          ],
        },
        {
          columna: MAQUINAS,
          causa: 'Ve procesador, memoria y dispositivos. Cuáles y cuántos los decide el hipervisor.',
          casos: [
            {
              cuando: 'Escribe en su memoria «física»',
              pasa: 'Es un trozo de la memoria de un proceso del anfitrión, que puede leerla cuando quiera.',
              visto: {
                ejemplo: 'virtualizacion/tres-direcciones',
                linea: 'el invitado ha sumado, y aquí se lee 42',
              },
            },
          ],
        },
      ],
    },
    {
      id: 'fisico',
      rotulo: 'Memoria física, cachés y procesador',
      causa: 'De estas cosas hay una por máquina, y se reparten por turnos o por trozos.',
      relaciones: [
        {
          con: 'vista',
          explicacion: 'Esconder no reparte. Un vecino que no se ve sigue llenando la caché.',
        },
      ],
      celdas: [
        {
          columna: PROCESOS,
          causa: 'El que más pide más se lleva, mientras nadie le ponga un tope.',
        },
        {
          columna: CONTENEDORES,
          causa:
            'El tope lo pone su grupo de control. Hay topes para la memoria, el procesador y los procesos, y no los hay para el ancho de banda de la memoria.',
          casos: [
            {
              cuando: 'Se pide un hijo de más',
              pasa: 'El tope era 512, y los que ya había también cuentan.',
              visto: {
                ejemplo: 'contenedores/hijos-hasta-el-tope',
                linea: '508 hijos, y al pedir otro: Resource temporarily unavailable',
              },
            },
          ],
          citas: [{ recurso: BORG, lugar: '§6.2' }],
        },
        {
          columna: MAQUINAS,
          causa:
            'Se le dice cuánta memoria tiene al arrancarla. Recuperar la que no usa es más difícil, porque hay que pedírsela.',
          casos: [
            {
              cuando: 'Libera 40 MiB y nadie hace nada más',
              pasa: 'El anfitrión sigue con los mismos ocupados. No sabe que ya no los usa.',
              visto: { ejemplo: 'virtualizacion/globo', linea: '50 MiB, el invitado ha liberado 40' },
            },
          ],
        },
      ],
    },
    {
      id: 'romper',
      rotulo: 'Qué hay que romper para pasar de uno a otro',
      causa: 'Lo que cuenta es por cuántos sitios se puede llegar a un fallo de lo que separa.',
      relaciones: [
        {
          con: 'fisico',
          explicacion:
            'Hay maneras de enterarse de algo del vecino sin romper nada, midiendo lo que tarda lo que se comparte.',
        },
      ],
      citas: [{ recurso: BORG, lugar: '§6.1' }],
      celdas: [
        {
          columna: PROCESOS,
          causa:
            'Dos procesos del mismo usuario no están separados el uno del otro. Uno puede parar al otro o cambiarle los archivos.',
        },
        {
          columna: CONTENEDORES,
          causa: 'Cada llamada permitida es una puerta al núcleo, y basta con que falle una.',
          casos: [
            {
              cuando: 'No se pone filtro',
              pasa: 'Quedan abiertas todas las que tiene este Linux.',
              visto: { ejemplo: 'contenedores/cuantas-llamadas', linea: '385 llamadas en unistd_64.h' },
            },
            {
              cuando: 'El filtro prohíbe `socket` y nada más',
              pasa: 'Se consigue el socket por otra llamada.',
              visto: { ejemplo: 'contenedores/otra-puerta', linea: 'con io_uring: tengo un socket' },
            },
          ],
        },
        {
          columna: MAQUINAS,
          causa:
            'Romper el núcleo de dentro da la máquina de dentro. Para salir queda lo que el hipervisor finge, que son unos pocos dispositivos.',
          casos: [
            {
              cuando: 'El invitado apaga las interrupciones para quedarse con el procesador',
              pasa: 'Solo apaga las suyas, y el anfitrión lo para cuando quiere.',
              visto: {
                ejemplo: 'virtualizacion/apagar-por-dentro',
                linea: 'he vuelto: Interrupted system call',
              },
            },
          ],
        },
      ],
    },
    {
      id: 'coste',
      rotulo: 'Qué cuesta poner uno más',
      causa: 'De aquí sale cuántos caben en una máquina.',
      relaciones: [
        {
          con: 'nucleo',
          explicacion: 'Lo caro es tener otro núcleo, que hay que cargar, arrancar y guardar en memoria.',
        },
      ],
      celdas: [
        {
          columna: PROCESOS,
          causa:
            'Un `fork` y un `exec`. El código lo comparte con los que ya estén ejecutando el mismo programa.',
        },
        {
          columna: CONTENEDORES,
          causa: 'Es el mismo `clone`, con opciones para separar espacios, y un grupo de control.',
          casos: [
            {
              cuando: 'Se mira cuánto llevaba en marcha su primer proceso',
              pasa: 'No llega a un segundo. No ha arrancado nada más.',
              visto: cuanta('su primer proceso lleva en marcha       0 segundos'),
            },
          ],
        },
        {
          columna: MAQUINAS,
          causa:
            'El sistema de dentro ocupa memoria aunque no haga nada. Parte se puede ahorrar si dos máquinas tienen páginas iguales.',
          casos: [
            {
              cuando: 'Dos invitados de 4 MiB son casi iguales',
              pasa: 'De 2048 páginas basta con guardar 1025.',
              visto: {
                ejemplo: 'virtualizacion/paginas-iguales',
                linea: 'de 2048 páginas hay 1025 distintas: 4169 KiB',
              },
            },
          ],
        },
      ],
    },
  ],
};

export default tabla;
