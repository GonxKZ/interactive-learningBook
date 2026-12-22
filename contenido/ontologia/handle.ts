import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'handle',
  nombre: 'handle',
  ingles: 'handle',
  variantes: ['handles'],
  necesidad:
    'Quien gestiona unos datos quiere poder moverlos, reutilizar su sitio o cambiar cómo los guarda sin que se entere quien los usa. Si reparte punteros, no puede: cada uno fija dónde está el dato.',
  definicion:
    'Un [[valor]] que identifica algo y que solo entiende quien lo entregó. Quien lo recibe lo guarda y lo devuelve para pedir cosas; no puede abrirlo ni deducir de él dónde está lo que identifica.',
  frontera:
    'Por dentro puede ser cualquier cosa: la posición en una tabla, con unos bits de más para notar si ha caducado, o un puntero del que no se dice qué hay detrás. Tenga la forma que tenga, es un *handle* por el trato con quien lo entregó. Y puede caducar, igual que un puntero, si quien lo entregó no lo comprueba.',
  falsosAmigos: [
    {
      palabra: 'exception handler',
      idioma: 'en',
      aclaracion:
        'Un *handler* es el código que se ocupa de algo cuando ocurre. Se parecen porque vienen del mismo verbo, y no tienen nada que ver.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Suele ser un entero, como el descriptor que devuelve `open`, o un puntero a una estructura cuyo contenido no se publica, como `FILE *`.',
      codigo:
        'int fd = open("datos.txt", O_RDONLY);  /* un número que entiende el núcleo */\nread(fd, bufer, sizeof bufer);',
    },
    cpp: {
      como: 'Lo mismo, y conviene un tipo propio para cada clase de cosa: así el compilador no deja usar el de una textura donde se pide el de un sonido.',
    },
    java: {
      como: 'No hace falta para llegar a un objeto. Aparece al tratar con lo de fuera; `MethodHandle` y `VarHandle` son otra cosa: maneras de llamar a un método o de leer una variable.',
    },
    python: {
      como: 'Aparece al tratar con el sistema operativo: `fileno()` da el descriptor que hay detrás de un archivo abierto.',
    },
    rust: {
      como: 'Se envuelve en un tipo que cierra lo que identifica al dejar de usarse, como `File`.',
    },
    cuda: {
      como: 'Casi todo se maneja así: una cola de trabajo es un `cudaStream_t`, y un evento, un `cudaEvent_t`.',
    },
  },
  vecinos: [
    {
      termino: 'puntero',
      vinculo: 'alternativa-a',
      explicacion:
        'El puntero va derecho al dato y deja de servir si el dato se mueve. El *handle* da un rodeo por quien lo gestiona, que puede moverlo y comprobar si sigue existiendo.',
    },
    {
      termino: 'valor',
      vinculo: 'es-un',
      explicacion: 'Se copia y se guarda como cualquier otro número.',
    },
  ],
  citas: [
    {
      recurso: '04-guia_curso-2018-floooh-handles',
      lugar: '«Public index-handles instead of pointers» y «Memory safety considerations»',
    },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.5.2.1 y §3.3' },
  ],
});
