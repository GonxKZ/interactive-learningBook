import type { Diseccion } from '#dominio/anatomia/diseccion.ts';
import type { Tramo } from '#dominio/evidencia/evidencia.ts';

const CLONE = (lugar: string) => ({ recurso: '03-especificacion-2025-man-man2_clone', lugar });
const TEXTO = 'unshare --user --map-root-user --pid --fork --mount-proc bash';

/** El tramo de la única línea en el que está ese texto. */
const donde = (texto: string): Tramo => {
  const principio = TEXTO.indexOf(texto) + 1;
  return { linea: 1, columna: principio, lineaFinal: 1, columnaFinal: principio + texto.length };
};

const diseccion: Diseccion = {
  id: 'dis-un-contenedor-con-unshare',
  titulo: 'Un espacio de procesos sin ser administrador',
  pregunta: '¿Para qué hace falta cada opción, y por qué en ese orden?',
  gramatica: 'bash',
  texto: `${TEXTO}\n`,
  seLee:
    'Crea un espacio de usuarios en el que yo sea root y otro de procesos, mete en ellos un hijo, dale su propia carpeta proc y ejecuta bash.',
  tramos: {
    orden: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: TEXTO.length + 1 }],
    'orden/unshare': [donde('unshare')],
    'orden/user': [donde('--user ')],
    'orden/map-root-user': [donde('--map-root-user')],
    'orden/pid': [donde('--pid')],
    'orden/fork': [donde('--fork')],
    'orden/mount-proc': [donde('--mount-proc')],
    'orden/bash': [donde('bash')],
  },
  piezas: [
    {
      id: 'orden',
      padre: null,
      nombre: 'La orden entera',
      categoria: 'implementacion',
      queEs: 'Abre una terminal que se ve a sí misma como `root` y como el primer proceso de la máquina.',
      porQue: 'Es lo más parecido a un contenedor que se puede pedir en una línea y sin instalar nada.',
      detalle: [
        'No esconde los archivos ni la red, y no limita nada. Para eso faltan más opciones y otras herramientas.',
        'En Ubuntu falla en la segunda opción mientras `kernel.apparmor_restrict_unprivileged_userns` valga 1.',
      ],
      termino: 'contenedor-de-linux',
    },
    {
      id: 'orden/unshare',
      padre: 'orden',
      nombre: '`unshare`',
      categoria: 'implementacion',
      queEs: 'Un programa que deja de compartir espacios con quien lo llama y después ejecuta otro.',
      porQue: 'Un proceso nace en los mismos espacios que su padre. Para tener otros hay que pedirlo.',
      termino: 'espacio-de-nombres-de-linux',
    },
    {
      id: 'orden/user',
      padre: 'orden',
      nombre: '`--user`',
      categoria: 'implementacion',
      queEs: 'Crea un espacio de usuarios.',
      porQue:
        'Es el único que se puede crear sin permisos, y quien lo crea tiene dentro todos los que hacen falta para crear los demás.',
      sinElla:
        'La de procesos falla con «Operación no permitida», porque separarlos es cosa del administrador.',
      cita: CLONE('CLONE_NEWUSER'),
    },
    {
      id: 'orden/map-root-user',
      padre: 'orden',
      nombre: '`--map-root-user`',
      categoria: 'implementacion',
      queEs: 'Escribe en `/proc/self/uid_map` que el usuario 0 de dentro es quien ha lanzado la orden.',
      porQue:
        'Un espacio de usuarios recién creado no traduce a nadie. Hasta que alguien escribe la tabla, el proceso es `nobody`.',
      sinElla:
        'Los programas que comprueban si son `root` dicen que no. Los permisos sobre el espacio nuevo los tienen igual.',
    },
    {
      id: 'orden/pid',
      padre: 'orden',
      nombre: '`--pid`',
      categoria: 'implementacion',
      queEs: 'Crea un espacio de números de proceso.',
      porQue: 'Hace que el siguiente hijo sea el 1 y que no pueda nombrar a los de fuera.',
      sinElla: 'La terminal nueva tendría un número más de los de la máquina.',
      cita: CLONE('CLONE_NEWPID'),
    },
    {
      id: 'orden/fork',
      padre: 'orden',
      nombre: '`--fork`',
      categoria: 'implementacion',
      queEs: 'Crea un hijo antes de ejecutar `bash`.',
      porQue:
        'Un proceso no puede cambiar de número a mitad de su vida. Al pedir el espacio, `unshare` se queda en el suyo y los que estrenan el nuevo son sus hijos.',
      sinElla:
        '`bash` se queda fuera del espacio y su primer hijo entra como número 1. En cuanto ese hijo termina, el espacio se cierra y no se puede crear ningún proceso más.',
    },
    {
      id: 'orden/mount-proc',
      padre: 'orden',
      nombre: '`--mount-proc`',
      categoria: 'implementacion',
      queEs: 'Crea un espacio de montajes y pone en él una carpeta `/proc` nueva.',
      porQue:
        '`ps` y `top` leen `/proc`. Una carpeta `/proc` enseña los procesos del espacio de quien la montó.',
      sinElla: '`ps` sigue enseñando los procesos de toda la máquina, con números que dentro no valen.',
      cita: CLONE('CLONE_NEWNS'),
    },
    {
      id: 'orden/bash',
      padre: 'orden',
      nombre: '`bash`',
      categoria: 'implementacion',
      queEs: 'El programa que se ejecuta dentro. Podría ser cualquiera.',
      porQue: 'Con una terminal se puede mirar alrededor.',
      sinElla: 'Se ejecuta la terminal que tengas en la variable `SHELL`.',
      termino: 'proceso',
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'orden/pid',
      hacia: 'orden/user',
      explicacion: 'Sin ser administrador, el permiso para separar procesos sale del espacio de usuarios.',
    },
    {
      tipo: 'necesita',
      desde: 'orden/pid',
      hacia: 'orden/fork',
      explicacion: 'El espacio nuevo es para los hijos.',
    },
    {
      tipo: 'necesita',
      desde: 'orden/mount-proc',
      hacia: 'orden/pid',
      explicacion: 'Enseña los procesos de un espacio. Si es el de siempre, no cambia nada.',
    },
    {
      tipo: 'describe',
      desde: 'orden/map-root-user',
      hacia: 'orden/user',
      explicacion: 'Pone la primera línea en la tabla del espacio.',
    },
    {
      tipo: 'controla',
      desde: 'orden/unshare',
      hacia: 'orden/bash',
      explicacion: 'Lo prepara todo y le deja el sitio.',
    },
  ],
  recorridos: [
    {
      id: 'lo-que-hace-en-orden',
      titulo: 'Lo que ocurre, en orden',
      pasos: [
        { pieza: 'orden/user', texto: 'El núcleo crea los espacios, el de usuarios el primero.' },
        {
          pieza: 'orden/map-root-user',
          texto: '`unshare` escribe la tabla. Aquí es donde Ubuntu dice que no.',
        },
        { pieza: 'orden/fork', texto: 'Crea un hijo, que es el proceso 1 del espacio nuevo.' },
        { pieza: 'orden/mount-proc', texto: 'El hijo monta su `/proc`.' },
        { pieza: 'orden/bash', texto: 'Y deja el sitio a `bash`, que sigue siendo el 1.' },
      ],
    },
  ],
  fuentes: [CLONE('CLONE_NEWNS, CLONE_NEWPID y CLONE_NEWUSER')],
};

export default diseccion;
