import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const PSABI = 'system-v-2025-amd64-psabi';

/** Las instrucciones son las de ejemplos/rtos-por-dentro/a-medias/cambiar.s, sin comentarios ni directivas. */
const texto = `cambiar:
    push rbp
    push rbx
    push r12
    push r13
    push r14
    push r15
    mov  [rdi], rsp
    mov  rsp, rsi
    pop  r15
    pop  r14
    pop  r13
    pop  r12
    pop  rbx
    pop  rbp
    ret
`;

const diseccion: Diseccion = {
  id: 'dis-cambiar',
  titulo: 'Quince instrucciones para irse y volver en otra parte',
  pregunta: '¿En qué línea deja de correr una función y empieza a correr la otra?',
  gramatica: 'asm',
  texto,
  seLee:
    'Guarda en mi pila los seis registros que prometí conservar y apunta dónde queda. Toma la pila de la otra, saca de ella sus seis registros y vuelve a donde ella llamó.',
  tramos: {
    irse: [{ linea: 2, columna: 5, lineaFinal: 8, columnaFinal: 20 }],
    'irse/registros': [{ linea: 2, columna: 5, lineaFinal: 7, columnaFinal: 13 }],
    'irse/apuntar': [{ linea: 8, columna: 5, lineaFinal: 8, columnaFinal: 20 }],
    'irse/rdi': [{ linea: 8, columna: 11, lineaFinal: 8, columnaFinal: 14 }],
    otra: [{ linea: 9, columna: 5, lineaFinal: 9, columnaFinal: 18 }],
    'otra/rsi': [{ linea: 9, columna: 15, lineaFinal: 9, columnaFinal: 18 }],
    volver: [{ linea: 10, columna: 5, lineaFinal: 16, columnaFinal: 8 }],
    'volver/registros': [{ linea: 10, columna: 5, lineaFinal: 15, columnaFinal: 13 }],
    'volver/ret': [{ linea: 16, columna: 5, lineaFinal: 16, columnaFinal: 8 }],
  },
  piezas: [
    {
      id: 'irse',
      padre: null,
      nombre: 'Lo que se guarda la que se va',
      categoria: 'implementacion',
      queEs: 'Siete instrucciones que dejan a la función que llama lista para seguir otro día.',
      porQue:
        'Cuando vuelva, tiene que encontrar los registros como los dejó y saber en qué parte de su pila estaba.',
    },
    {
      id: 'irse/registros',
      padre: 'irse',
      nombre: 'Los seis `push`',
      categoria: 'abi',
      queEs: 'Copian en la pila de quien llama los seis registros que una función debe devolver intactos.',
      porQue:
        'El compilador confía en que `cambiar`, como cualquier función, los conserve. La otra función los va a usar para lo suyo.',
      sinElla:
        'Las dos funciones comparten registros sin saberlo. Es lo que pasa con `olvida.s`, donde las dos `n` acaban siendo la misma.',
      detalle: [
        'El séptimo registro que hay que conservar es `rsp`, y de ese se ocupa la línea siguiente.',
        'Los demás registros generales no se guardan porque quien llama ya los da por perdidos.',
      ],
      termino: 'registro-preservado',
      cita: { recurso: PSABI, lugar: '§3.2.1' },
    },
    {
      id: 'irse/apuntar',
      padre: 'irse',
      nombre: '`mov [rdi], rsp`',
      categoria: 'implementacion',
      queEs: 'Escribe el puntero de pila en la variable cuya dirección ha llegado como primer argumento.',
      porQue:
        'Esa dirección basta para retomar la función, porque lo demás está en la pila, a partir de ahí.',
      sinElla: 'La pila sigue entera en la memoria y nadie sabe por dónde iba.',
      termino: 'puntero-de-pila',
    },
    {
      id: 'irse/rdi',
      padre: 'irse/apuntar',
      nombre: '`rdi`',
      categoria: 'abi',
      queEs: 'El primer argumento, la dirección de `pila_pares` o de `pila_impares`.',
      porQue: 'System V pasa ahí el primer argumento entero o puntero.',
      termino: 'convencion-de-llamada',
      cita: { recurso: PSABI, lugar: '§3.2.3' },
    },
    {
      id: 'otra',
      padre: null,
      nombre: '`mov rsp, rsi`',
      categoria: 'implementacion',
      queEs: 'Cambia el puntero de pila por el de la otra función.',
      porQue:
        '`push`, `pop`, `call` y `ret` usan la memoria a la que señala `rsp`. Cambiarlo es cambiar de función en marcha.',
      sinElla:
        'Los `pop` devuelven lo que acaban de meter los `push`, y `cambiar` vuelve a quien la llamó sin haber cambiado nada.',
      termino: 'puntero-de-pila',
    },
    {
      id: 'otra/rsi',
      padre: 'otra',
      nombre: '`rsi`',
      categoria: 'abi',
      queEs: 'El segundo argumento, la dirección donde la otra función dejó su pila la última vez.',
      porQue: 'Quien llama a `cambiar` es quien elige a quién le toca.',
      termino: 'convencion-de-llamada',
      cita: { recurso: PSABI, lugar: '§3.2.3' },
    },
    {
      id: 'volver',
      padre: null,
      nombre: 'Lo que recupera la que llega',
      categoria: 'implementacion',
      queEs: 'Siete instrucciones que deshacen lo que hizo la otra función cuando se fue.',
      porQue: 'La que llega se quedó, ella también, dentro de una llamada a `cambiar`.',
    },
    {
      id: 'volver/registros',
      padre: 'volver',
      nombre: 'Los seis `pop`',
      categoria: 'abi',
      queEs:
        'Sacan de la pila nueva los registros de la función que llega, en el orden inverso al que se metieron.',
      porQue: 'Lo último que se apiló es lo primero que sale.',
      sinElla: 'La función que llega sigue con los valores de la que se va.',
      termino: 'registro-preservado',
    },
    {
      id: 'volver/ret',
      padre: 'volver',
      nombre: '`ret`',
      categoria: 'implementacion',
      queEs: 'Saca una dirección de la pila y salta a ella.',
      porQue:
        'Esa dirección la apiló el `call cambiar` de la función que llega, así que es la línea siguiente a su propia llamada.',
      sinElla: 'El procesador sigue ejecutando lo que haya detrás en la memoria.',
      detalle: [
        'En una tarea recién nacida nadie ha hecho ese `call`. La dirección que sale es la de su primera línea, y la puso `nacer`.',
      ],
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'irse/apuntar',
      hacia: 'irse/registros',
      explicacion:
        'La dirección que se apunta es la de después de los seis `push`. Si se apuntara antes, los `pop` del regreso leerían otra cosa.',
    },
    {
      tipo: 'alimenta',
      desde: 'irse/rdi',
      hacia: 'irse/apuntar',
      explicacion: 'Dice en qué variable hay que escribir.',
    },
    { tipo: 'alimenta', desde: 'otra/rsi', hacia: 'otra', explicacion: 'Trae la dirección de la otra pila.' },
    {
      tipo: 'precede',
      desde: 'irse/apuntar',
      hacia: 'otra',
      explicacion: 'Después de cambiar `rsp`, el valor anterior ya no está en ningún registro.',
    },
    {
      tipo: 'necesita',
      desde: 'volver/registros',
      hacia: 'otra',
      explicacion:
        'Son los mismos `pop` de cualquier función. Lo que los hace sacar los registros de otra es la pila de la que sacan.',
    },
    {
      tipo: 'copia',
      desde: 'volver/registros',
      hacia: 'irse/registros',
      explicacion:
        'Recuperan lo que estos mismos seis `push` guardaron en una llamada anterior, hecha por la otra función.',
    },
    {
      tipo: 'necesita',
      desde: 'volver/ret',
      hacia: 'volver/registros',
      explicacion: 'La dirección de vuelta está debajo de los seis valores.',
    },
  ],
  recorridos: [
    {
      id: 'un-cambio',
      titulo: 'Un cambio de `pares` a `impares`',
      pasos: [
        {
          pieza: 'irse/registros',
          texto:
            '`pares` llama a `cambiar`. Sus seis registros van a la pila de `pares`, encima de la dirección de vuelta que ha dejado el `call`.',
        },
        {
          pieza: 'irse/apuntar',
          texto: 'La variable `pila_pares` se queda con la dirección de lo último que se ha apilado.',
        },
        {
          pieza: 'otra',
          texto:
            '`rsp` salta a la pila de `impares`. Es la frontera que buscabas: la línea anterior trabajaba para `pares` y la siguiente, para `impares`.',
        },
        {
          pieza: 'volver/registros',
          texto:
            'Salen los seis registros que `impares` guardó cuando cedió el turno, o los seis ceros de `nacer` si es la primera vez.',
        },
        {
          pieza: 'volver/ret',
          texto:
            'Sale la dirección a la que `impares` tenía que volver, y `impares` sigue en la línea siguiente a su `cambiar`.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: PSABI, lugar: '§3.2.1 y §3.2.3' }],
};

export default diseccion;
