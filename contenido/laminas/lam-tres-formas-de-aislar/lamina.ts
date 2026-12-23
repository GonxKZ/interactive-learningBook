import type { Lamina } from '#dominio/anatomia/lamina.ts';

const BORG = (lugar: string) => ({
  recurso: '16_pap_2015_verma_borg_cluster_management_google_eurosys',
  lugar,
});
const CLONE = (lugar: string) => ({ recurso: '03-especificacion-2025-man-man2_clone', lugar });
const OSTEP = (lugar: string) => ({ recurso: '03-libro-2023-ostep-b-vmm-intro', lugar });

const lamina: Lamina = {
  id: 'lam-tres-formas-de-aislar',
  titulo: 'Un proceso, un contenedor y una máquina virtual sobre la misma máquina',
  pregunta: '¿Qué hay entre el programa y la máquina en cada caso, y qué comparten todos?',
  omite: [
    'Pone uno de cada clase. En una máquina puede haber cientos de contenedores y decenas de máquinas virtuales.',
    'La máquina virtual es de las que hace KVM, que son un proceso más de Linux. Con un hipervisor que ocupa toda la máquina, como ESX, no hay ningún Linux debajo.',
    'El grosor de las capas no dice nada. Lo que importa es cuáles hay y de quién es cada una.',
    'No dibuja la red ni los discos, que también pasan por el núcleo o por el hipervisor.',
  ],
  fuentes: [CLONE('CLONE_NEWNS a CLONE_NEWUTS'), OSTEP('§B.1'), BORG('§2.3 y §6')],
  piezas: [
    {
      id: 'maquina',
      padre: null,
      nombre: 'La máquina',
      ingles: 'hardware',
      categoria: 'implementacion',
      queEs: 'El procesador, la memoria y los dispositivos. Hay una para todos.',
      porQue: 'Se comparte porque casi nunca hay un programa que la necesite entera todo el tiempo.',
      sinElla: 'No hay nada que repartir.',
      detalle: [
        'Las cachés y el ancho de banda de la memoria se reparten solos, entre quien los pida. Ninguna de las tres formas evita que un vecino los gaste.',
      ],
      cita: BORG('§6.2'),
    },
    {
      id: 'nucleo',
      padre: null,
      nombre: 'El núcleo de Linux',
      ingles: 'host kernel',
      categoria: 'implementacion',
      queEs: 'Reparte la máquina y contesta a las llamadas al sistema de todos los procesos.',
      porQue:
        'Es el único con permiso para tocar la máquina, y por eso lo que separa a unos de otros lo decide él.',
      sinElla: 'Cada programa tendría que manejar la máquina, y nada le impediría estropear a los demás.',
      detalle: [
        'El proceso y el contenedor le hablan directamente. La máquina virtual llega a él a través del proceso que la finge.',
      ],
      termino: 'nucleo-del-sistema-operativo',
      capitulo: 'nucleo-y-privilegios',
    },
    {
      id: 'nucleo/kvm',
      padre: 'nucleo',
      nombre: 'KVM',
      categoria: 'implementacion',
      queEs: 'La parte de Linux que pone el procesador en el modo de los invitados y lo saca de él.',
      porQue: 'Ese modo solo lo puede manejar quien tiene los privilegios, o sea, el núcleo.',
      sinElla: 'Habría que imitar el procesador instrucción a instrucción.',
      termino: 'hipervisor',
      capitulo: 'virtualizacion',
    },
    {
      id: 'proceso',
      padre: null,
      nombre: 'Un proceso corriente',
      ingles: 'process',
      categoria: 'implementacion',
      queEs:
        'Un programa en marcha, con su memoria aparte. Ve los archivos, los procesos y la red de la máquina.',
      porQue:
        'Es la separación que da el sistema operativo sin pedir nada. No deja leer la memoria de otro y no esconde que existe.',
      detalle: [
        'Lo que lo separa de los demás procesos del mismo usuario es poco. Puede abrir sus archivos y terminarlos.',
      ],
      termino: 'proceso',
      capitulo: 'procesos',
    },
    {
      id: 'contenedor',
      padre: null,
      nombre: 'Un contenedor',
      ingles: 'container',
      categoria: 'implementacion',
      queEs: 'Unos cuantos procesos corrientes con una vista propia, un tope y un filtro.',
      porQue: 'Deja que cada servicio lleve sus archivos y no estorbe, por lo que cuesta un proceso.',
      termino: 'contenedor-de-linux',
      capitulo: 'contenedores',
      cita: BORG('§2.3'),
    },
    {
      id: 'contenedor/programa',
      padre: 'contenedor',
      nombre: 'El servicio',
      categoria: 'implementacion',
      queEs: 'Un programa como cualquier otro. No hace falta cambiarlo para meterlo aquí.',
      porQue: 'Es para quien se monta todo lo demás.',
    },
    {
      id: 'contenedor/archivos',
      padre: 'contenedor',
      nombre: 'Sus archivos',
      ingles: 'image',
      categoria: 'implementacion',
      queEs: 'Una carpeta con el ejecutable, sus bibliotecas y su configuración, que hace de raíz.',
      porQue: 'Así encuentra las versiones que necesita, y no las que tenga la máquina.',
      sinElla: 'Usa las bibliotecas de la máquina, y dos servicios pueden necesitar versiones distintas.',
    },
    {
      id: 'contenedor/vista',
      padre: 'contenedor',
      nombre: 'Espacios de nombres',
      ingles: 'namespaces',
      categoria: 'implementacion',
      queEs: 'Lo que decide qué procesos, qué rutas, qué red y qué usuarios existen para él.',
      porQue: 'Lo que no tiene nombre no se puede tocar.',
      sinElla: 'Ve y puede nombrar todo lo de la máquina.',
      termino: 'espacio-de-nombres-de-linux',
      cita: CLONE('CLONE_NEWNS a CLONE_NEWUTS'),
    },
    {
      id: 'contenedor/tope',
      padre: 'contenedor',
      nombre: 'Grupo de control',
      ingles: 'cgroup',
      categoria: 'implementacion',
      queEs: 'Cuánta memoria, cuánto procesador y cuántos procesos puede tener.',
      porQue: 'Esconder la memoria de los demás no impide gastarla toda.',
      sinElla: 'Un servicio con una fuga de memoria deja sin ella a toda la máquina.',
      termino: 'grupo-de-control',
      capitulo: 'medir-la-memoria',
      cita: BORG('§6.2'),
    },
    {
      id: 'contenedor/filtro',
      padre: 'contenedor',
      nombre: 'Filtro de llamadas',
      ingles: 'seccomp filter',
      categoria: 'implementacion',
      queEs: 'Un programa corto que el núcleo ejecuta en cada llamada al sistema de este contenedor.',
      porQue:
        'Todo el núcleo está al otro lado de esas llamadas. Cuantas menos se puedan hacer, menos errores hay al alcance.',
      sinElla: 'Le puede pedir al núcleo cualquiera de sus 385 llamadas.',
      termino: 'llamada-al-sistema',
    },
    {
      id: 'maquina-virtual',
      padre: null,
      nombre: 'Una máquina virtual',
      ingles: 'virtual machine',
      categoria: 'implementacion',
      queEs: 'Un ordenador fingido, con un sistema operativo entero dentro.',
      porQue:
        'Sirve para ejecutar otro sistema operativo, o para no compartir el núcleo con quien no te fías.',
      termino: 'maquina-virtual-de-sistema',
      capitulo: 'virtualizacion',
      cita: OSTEP('§B.1'),
    },
    {
      id: 'maquina-virtual/programa',
      padre: 'maquina-virtual',
      nombre: 'El programa',
      categoria: 'implementacion',
      queEs: 'Corre sobre el núcleo invitado y no sabe que la máquina es fingida.',
      porQue: 'Es para quien se monta todo lo demás.',
    },
    {
      id: 'maquina-virtual/nucleo-invitado',
      padre: 'maquina-virtual',
      nombre: 'El núcleo invitado',
      ingles: 'guest kernel',
      categoria: 'implementacion',
      queEs: 'Un sistema operativo completo que solo sirve a los programas de esta máquina.',
      porQue: 'Un error en este núcleo se queda aquí. Para salir hace falta otro, en el hipervisor.',
      sinElla: 'Los programas llamarían al núcleo de la máquina, y sería un contenedor.',
      detalle: ['Hay que arrancarlo, actualizarlo y darle memoria, aunque dentro haya un solo programa.'],
      termino: 'nucleo-del-sistema-operativo',
    },
    {
      id: 'maquina-virtual/hipervisor',
      padre: 'maquina-virtual',
      nombre: 'El proceso que la finge',
      ingles: 'virtual machine monitor',
      categoria: 'implementacion',
      queEs:
        'Un proceso corriente de la máquina, dueño de la memoria del invitado, que inventa sus dispositivos.',
      porQue:
        'El invitado espera un disco, una tarjeta de red y un reloj, y alguien tiene que contestar por ellos.',
      sinElla: 'El invitado no tendría memoria ni dispositivos.',
      detalle: [
        'En Google, este proceso va además dentro de un contenedor. Si alguien consigue engañarlo y salir, se encuentra con los topes y las paredes de cualquier otro servicio.',
      ],
      termino: 'hipervisor',
      cita: BORG('§6.1'),
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'nucleo', hacia: 'maquina', explicacion: 'Nadie más puede tocarla.' },
    {
      tipo: 'necesita',
      desde: 'proceso',
      hacia: 'nucleo',
      explicacion: 'Le pide todo con llamadas al sistema.',
    },
    {
      tipo: 'necesita',
      desde: 'contenedor/programa',
      hacia: 'nucleo',
      explicacion: 'Le habla directamente, igual que el proceso corriente. No hay otro núcleo por el medio.',
    },
    {
      tipo: 'protege',
      desde: 'contenedor/filtro',
      hacia: 'nucleo',
      explicacion: 'Mira cada llamada antes que él.',
    },
    {
      tipo: 'controla',
      desde: 'contenedor/vista',
      hacia: 'contenedor/programa',
      explicacion: 'Decide qué puede nombrar.',
    },
    {
      tipo: 'controla',
      desde: 'contenedor/vista',
      hacia: 'contenedor/archivos',
      explicacion: 'Hace que esa carpeta sea la raíz.',
    },
    {
      tipo: 'controla',
      desde: 'contenedor/tope',
      hacia: 'contenedor/programa',
      explicacion: 'Lo frena si se pasa de procesador y lo termina si se pasa de memoria.',
    },
    {
      tipo: 'necesita',
      desde: 'maquina-virtual/programa',
      hacia: 'maquina-virtual/nucleo-invitado',
      explicacion: 'Sus llamadas al sistema las atiende este, y el de la máquina no se entera.',
    },
    {
      tipo: 'necesita',
      desde: 'maquina-virtual/nucleo-invitado',
      hacia: 'maquina-virtual/hipervisor',
      explicacion: 'Cree que habla con dispositivos y habla con este proceso.',
    },
    {
      tipo: 'necesita',
      desde: 'maquina-virtual/hipervisor',
      hacia: 'nucleo/kvm',
      explicacion: 'Le pide que ejecute al invitado y espera a que haga falta algo.',
    },
  ],
  recorridos: [
    {
      id: 'abrir-un-archivo',
      titulo: 'Lo que recorre un open en cada caso',
      pasos: [
        { pieza: 'proceso', texto: 'El proceso corriente llama al núcleo. Es una entrada y una salida.' },
        {
          pieza: 'contenedor/filtro',
          texto: 'En el contenedor, el filtro mira antes si esa llamada está permitida.',
        },
        {
          pieza: 'contenedor/vista',
          texto:
            'Después el núcleo busca la ruta en el espacio de montajes de este contenedor. Lo demás es igual.',
        },
        {
          pieza: 'maquina-virtual/nucleo-invitado',
          texto: 'En la máquina virtual contesta el núcleo invitado, con su propio sistema de archivos.',
        },
        {
          pieza: 'maquina-virtual/hipervisor',
          texto:
            'Si tiene que leer del disco, el disco es fingido, y este proceso abre un archivo de la máquina en su lugar.',
        },
      ],
    },
    {
      id: 'salir',
      titulo: 'Lo que tiene que romper quien quiera salir',
      pasos: [
        {
          pieza: 'contenedor/programa',
          texto: 'Alguien se ha hecho con el servicio y ejecuta lo que quiere dentro del contenedor.',
        },
        { pieza: 'contenedor/filtro', texto: 'Prueba con todas las llamadas que el filtro no ha tachado.' },
        {
          pieza: 'nucleo',
          texto: 'Si en una hay un error, manda en el núcleo, que es el de todos los demás contenedores.',
        },
        {
          pieza: 'maquina-virtual/nucleo-invitado',
          texto:
            'En una máquina virtual, el mismo error le da el núcleo invitado, que solo sirve a esta máquina.',
        },
        {
          pieza: 'maquina-virtual/hipervisor',
          texto: 'Para salir le hace falta otro error, en los dispositivos que finge este proceso.',
        },
      ],
    },
  ],
};

export default lamina;
