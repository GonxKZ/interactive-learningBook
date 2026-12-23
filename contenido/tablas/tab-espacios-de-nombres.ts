import type { TablaExplicada, Visto } from '#dominio/explicaciones/tabla.ts';

const CLONE = '03-especificacion-2025-man-man2_clone';
const GRUPOS = 'linux-2025-control-group-v2-6-18';
const ESTADO = '03-especificacion-2025-man-man5_proc_pid_status';
const REPARTE = 'Qué nombres reparte';
const NO_VE = 'Qué deja de ver quien está dentro';
const DESDE = 'Desde';

const donde = (linea: string): Visto => ({ ejemplo: 'contenedores/donde-estoy', linea });
const numero = (linea: string): Visto => ({ ejemplo: 'contenedores/espacios', linea });
const dueno = (linea: string): Visto => ({ ejemplo: 'contenedores/de-quien-es', linea });

const tabla: TablaExplicada = {
  id: 'tab-espacios-de-nombres',
  filas: [
    {
      id: 'montajes',
      rotulo: 'Montajes (`mnt`)',
      causa: 'Es la lista de qué disco o qué carpeta hay detrás de cada ruta.',
      despues: [
        'El espacio nuevo empieza con una copia de la lista del que lo crea.',
        'El programa que prepara el contenedor cambia la raíz y quita lo que no quiere que se vea.',
      ],
      relaciones: [
        {
          con: 'pid',
          explicacion:
            '`/proc` es una carpeta montada. Si no se vuelve a montar dentro, sigue enseñando los procesos de fuera.',
        },
      ],
      citas: [{ recurso: CLONE, lugar: 'CLONE_NEWNS' }],
      celdas: [
        {
          columna: REPARTE,
          causa:
            'La misma ruta puede llevar a archivos distintos en dos espacios, y el mismo archivo tener dos rutas.',
        },
        {
          columna: NO_VE,
          causa: 'Lo que no está montado no tiene ruta, y sin ruta no hay nada que pedirle al núcleo.',
          casos: [
            {
              cuando: 'Se mira en `/home` desde un contenedor',
              pasa: 'Hay un usuario inventado. Las carpetas de la máquina no salen ni como prohibidas.',
              visto: donde('En /home hay: usuario'),
            },
          ],
        },
        {
          columna: DESDE,
          causa:
            'Fue el primero de todos. Su opción de `clone` se llama `CLONE_NEWNS`, «espacio nuevo», y no dice de qué.',
          citas: [{ recurso: CLONE, lugar: 'CLONE_NEWNS' }],
        },
      ],
    },
    {
      id: 'uts',
      rotulo: 'UTS (`uts`)',
      causa: 'Guarda dos textos, el nombre de la máquina y el del dominio. Es el más pequeño.',
      relaciones: [
        {
          con: 'red',
          explicacion: 'El nombre no es la dirección. Cambiarlo aquí no hace que nadie te encuentre por él.',
        },
      ],
      celdas: [
        {
          columna: REPARTE,
          causa: 'Es lo que contesta `hostname` y lo que sale en la línea de la terminal.',
          sinEllo: 'Al cambiarlo en un contenedor cambiaría en toda la máquina.',
        },
        {
          columna: NO_VE,
          causa: 'Empieza con una copia del nombre de fuera, y el que monta el contenedor pone otro.',
          casos: [
            {
              cuando: 'Un programa pregunta en qué máquina está',
              pasa: 'Le contestan el nombre que le han puesto, y no tiene cómo saber que hay otro.',
              visto: donde('Soy usuario, en la máquina estratos.'),
            },
          ],
          citas: [{ recurso: CLONE, lugar: 'CLONE_NEWUTS' }],
        },
        {
          columna: DESDE,
          causa: 'Fue el segundo en llegar, a la vez que el de IPC y mucho después que el de montajes.',
          citas: [{ recurso: CLONE, lugar: 'CLONE_NEWUTS' }],
        },
      ],
    },
    {
      id: 'ipc',
      rotulo: 'IPC (`ipc`)',
      causa:
        'Hay maneras de hablar entre procesos que no pasan por archivos. Quien quiere usarlas da un número o un nombre, y el núcleo busca en una lista.',
      relaciones: [
        {
          con: 'montajes',
          explicacion:
            'La memoria que se pide con `shm_open` es un archivo de `/dev/shm`. Esa la separa el espacio de montajes.',
        },
      ],
      celdas: [
        {
          columna: REPARTE,
          causa: 'Cada espacio tiene su lista, así que el mismo número puede ser una cola aquí y otra allí.',
          sinEllo:
            'Dos copias de la misma base de datos, en dos contenedores, pedirían la misma memoria y se la pisarían.',
        },
        {
          columna: NO_VE,
          causa: 'La lista nueva empieza vacía.',
          casos: [
            {
              cuando: 'Se pregunta en qué espacio está el proceso',
              pasa: 'El número es distinto del de la terminal, y por eso no comparten lista.',
              visto: numero('ipc:[4026533491]'),
            },
          ],
        },
        {
          columna: DESDE,
          causa: 'Vino en la misma versión que el del nombre de la máquina.',
          citas: [{ recurso: CLONE, lugar: 'CLONE_NEWIPC' }],
        },
      ],
    },
    {
      id: 'pid',
      rotulo: 'PID (`pid`)',
      causa: 'Reparte números de proceso y empieza otra vez por el 1.',
      despues: [
        'El primero que entra es el 1 y se queda con los huérfanos.',
        'Cuando el 1 termina, el núcleo termina con los demás.',
      ],
      relaciones: [
        {
          con: 'usuarios',
          explicacion:
            'No poder nombrar un proceso y no tener permiso sobre él son dos cosas, y las dos protegen.',
        },
      ],
      celdas: [
        {
          columna: REPARTE,
          causa:
            'Los espacios van unos dentro de otros. Un proceso tiene un número en el suyo y otro en cada uno de los de fuera.',
          casos: [
            {
              cuando: 'Un programa pregunta su número dentro',
              pasa: 'Le dicen uno pequeño. Fuera, el mismo proceso tiene uno de siete cifras.',
              visto: donde('Mi número de proceso es el 3.'),
            },
          ],
          citas: [{ recurso: ESTADO, lugar: 'NSpid' }],
        },
        {
          columna: NO_VE,
          causa: 'Los de fuera no tienen número aquí, y sin número no se les puede mandar una señal.',
          casos: [
            {
              cuando: 'Se cuentan los procesos desde dentro',
              pasa: 'Salen los seis del contenedor, y ninguno de los que hay en la máquina.',
              visto: donde('Veo 6 procesos en marcha.'),
            },
          ],
          relaciones: [
            {
              con: 'montajes',
              explicacion: 'Lo que cuenta los procesos es `/proc`, y tiene que estar montado desde dentro.',
            },
          ],
        },
        {
          columna: DESDE,
          causa: 'En la misma versión llegó el de red.',
          citas: [{ recurso: CLONE, lugar: 'CLONE_NEWPID' }],
        },
      ],
    },
    {
      id: 'red',
      rotulo: 'Red (`net`)',
      causa: 'Cada espacio tiene sus tarjetas, sus direcciones, sus rutas y sus puertos.',
      despues: [
        'El nuevo nace con una sola tarjeta, la que un ordenador usa para hablar consigo mismo, y apagada.',
        'Quien quiera conexión tiene que meter otra desde fuera.',
      ],
      relaciones: [
        {
          con: 'montajes',
          explicacion:
            'Los programas también se hablan por sockets que son archivos. A esos se llega por su ruta, tenga o no red el contenedor.',
        },
      ],
      celdas: [
        {
          columna: REPARTE,
          causa: 'Dos servicios pueden usar el puerto 80 a la vez si está cada uno en su espacio.',
        },
        {
          columna: NO_VE,
          causa: 'No sabe qué tarjetas hay ni con quién habla la máquina.',
          casos: [
            {
              cuando: 'Un programa pide un socket sin tener conexión',
              pasa: 'Se lo dan. Lo que falta es una tarjeta por la que salir, y eso se nota después.',
              visto: { ejemplo: 'contenedores/filtro', linea: 'red: tengo un socket' },
            },
          ],
        },
        {
          columna: DESDE,
          causa: 'Es la versión en la que apareció. No estuvo completo hasta la 2.6.29, más o menos.',
          citas: [{ recurso: CLONE, lugar: 'CLONE_NEWNET' }],
        },
      ],
    },
    {
      id: 'usuarios',
      rotulo: 'Usuarios (`user`)',
      causa: 'Es una tabla que dice a qué número de fuera equivale cada número de dentro.',
      relaciones: [
        {
          con: 'montajes',
          explicacion:
            'Los demás espacios piden permisos de administrador. Quien crea antes uno de usuarios los tiene dentro de él, y con ellos crea el resto.',
        },
      ],
      citas: [{ recurso: CLONE, lugar: 'CLONE_NEWUSER' }],
      celdas: [
        {
          columna: REPARTE,
          causa:
            'La tabla se lee en `/proc/self/uid_map`, con el primero de dentro, el primero de fuera y cuántos van seguidos.',
          casos: [
            {
              cuando: 'Se mira la del contenedor en el que se ejecutan los programas del libro',
              pasa: 'Solo está traducido el 1000. De los demás no hay nada apuntado.',
              visto: numero('1000          0          1'),
            },
          ],
        },
        {
          columna: NO_VE,
          causa: 'A quien no sale en la tabla no se le puede poner número, y el núcleo da siempre el 65 534.',
          casos: [
            {
              cuando: 'Se pregunta de quién es un archivo de `root`',
              pasa: 'Dice que de `nobody`. Los permisos se siguen mirando con el dueño de verdad.',
              visto: dueno('/usr/bin/ls es de nobody, el 65534'),
            },
          ],
        },
        {
          columna: DESDE,
          causa:
            'Es la versión en la que quedó terminado. Había empezado en la 2.6.23, y hasta la 3.8 había que ser administrador para crear uno.',
          citas: [{ recurso: CLONE, lugar: 'CLONE_NEWUSER' }],
        },
      ],
    },
    {
      id: 'cgroup',
      rotulo: 'Grupos de control (`cgroup`)',
      causa:
        'Los grupos forman un árbol de carpetas, y este espacio hace que el del contenedor parezca la raíz.',
      relaciones: [
        {
          con: 'montajes',
          explicacion:
            'Los dos esconden parte de un árbol de carpetas. Este solo tiene efecto en el de los grupos.',
        },
      ],
      citas: [{ recurso: GRUPOS, lugar: '«Namespace»' }],
      celdas: [
        {
          columna: REPARTE,
          causa:
            'La ruta que sale en `/proc/self/cgroup` se cuenta desde el grupo en el que se creó el espacio.',
          sinEllo: 'Se leería la ruta entera, que suele llevar el nombre del servicio y el del contenedor.',
        },
        {
          columna: NO_VE,
          causa:
            'Sus topes siguen puestos y se pueden leer. Lo que no sabe es quién está al lado ni quién está por encima.',
          casos: [
            {
              cuando: 'Lee cuánta memoria le dejan usar',
              pasa: 'La cifra es la de su grupo. Los topes los pone el grupo, y el espacio solo cambia la ruta.',
              visto: { ejemplo: 'contenedores/cuanta-maquina-ve', linea: 'memoria permitida        256 MiB' },
            },
          ],
        },
        {
          columna: DESDE,
          causa: 'Es el último de la tabla. Después ha llegado `time`, que está en la salida de abajo.',
          citas: [{ recurso: CLONE, lugar: 'CLONE_NEWCGROUP' }],
        },
      ],
    },
  ],
};

export default tabla;
