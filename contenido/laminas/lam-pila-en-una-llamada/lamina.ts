import type { Lamina } from '#dominio/anatomia/lamina.ts';

const psabi = (lugar: string) => ({ recurso: 'system-v-2025-amd64-psabi', lugar });

const lamina: Lamina = {
  id: 'lam-pila-en-una-llamada',
  titulo: 'La pila mientras una función llama a otra',
  pregunta: '¿Qué hay en la pila cuando una función ha llamado a otra, y quién lo ha puesto ahí?',
  omite: [
    'Se ven 112 bytes de la pila, de sobra para este programa. Por encima hay más, y en Linux puede crecer hasta 8 MiB.',
    'La zona roja ocupa dieciséis filas y aquí caben menos. Por delante queda abierta.',
    'Las direcciones son siempre las mismas. En Linux cambian en cada ejecución.',
    'De los dieciséis registros solo están los tres que hacen falta para seguir una llamada.',
    'La función `lee` de este programa cabe en siete instrucciones. La de una biblioteca de verdad llama a su vez a otras.',
  ],
  fuentes: [
    psabi('§3.2.2 y figura 3.3'),
    { recurso: 'cmu-15213-2015-07-machine-procedures', lugar: 'diapositiva 9' },
    { recurso: 'cmu-15213-2015-09-machine-advanced', lugar: 'diapositivas 14 a 19 y 30 a 33' },
  ],
  piezas: [
    {
      id: 'pila',
      padre: null,
      nombre: 'La pila',
      ingles: 'stack',
      categoria: 'abi',
      termino: 'pila',
      queEs: 'Un trozo de la memoria en el que cada función guarda lo suyo mientras está en marcha.',
      porQue:
        'Una función puede llamar a otra, y esa a otra más, sin que se sepa de antemano cuántas. Cada una necesita un sitio propio, y se dejan libres en el orden contrario al que se ocuparon.',
      sinElla:
        'Cada función tendría un único sitio para sus datos, y no podría llamarse a sí misma sin borrarlos.',
      detalle: [
        'Crece hacia las direcciones bajas. Arriba del dibujo están las más altas, y lo último que ha entrado queda abajo del todo.',
        'Cada fila son 8 bytes, con el de menos peso a la derecha. Así cada fila se lee de izquierda a derecha como un número.',
      ],
      cita: psabi('§3.2.2'),
    },
    {
      id: 'marco',
      padre: 'pila',
      nombre: 'Marco',
      ingles: 'stack frame',
      categoria: 'abi',
      termino: 'marco-de-llamada',
      queEs: 'Lo que ocupa en la pila una llamada. Empieza en su dirección de vuelta y acaba en la cima.',
      porQue: 'Con todo lo de una llamada junto, soltarlo cuesta mover un registro una sola vez.',
      sinElla: 'Al volver habría que ir recogiendo por la memoria lo que cada función dejó en ella.',
      familia: {
        cuantas: 3,
        seDistinguenPor:
          'la función que se llamó. Aquí son `main`, `saluda` y `lee`, y cada una tiene el suyo',
      },
    },
    {
      id: 'vuelta',
      padre: 'marco',
      nombre: 'Dirección de vuelta',
      ingles: 'return address',
      categoria: 'abi',
      termino: 'direccion-de-vuelta',
      queEs: 'La dirección de la instrucción por la que seguirá quien ha llamado.',
      porQue:
        'A una función se la puede llamar desde muchos sitios. Quien la llama apunta a cuál hay que volver.',
      sinElla: '`ret` no sabría a dónde saltar.',
      detalle: [
        'La apila `call`. `ret` la recoge y salta a ella sin comprobar que sea la misma que se guardó.',
      ],
      cifras: [
        {
          nombre: 'Ocupa',
          valor: '8 bytes',
          categoria: 'abi',
          matiz: 'en x86-64',
          cita: psabi('figura 3.3'),
        },
      ],
      cita: { recurso: 'cmu-15213-2015-07-machine-procedures', lugar: 'diapositiva 9' },
    },
    {
      id: 'guardado',
      padre: 'marco',
      nombre: 'Registro guardado',
      ingles: 'saved register',
      categoria: 'abi',
      termino: 'registro-preservado',
      queEs: 'El valor que tenía `rbp` en la función que ha llamado.',
      porQue:
        '`rbp` es de quien llama. La función llamada quiere usarlo, así que guarda el valor antes de cambiarlo y lo repone al salir.',
      sinElla:
        'Quien ha llamado se encontraría su registro cambiado y buscaría sus variables donde no están.',
      cita: psabi('§3.2.1'),
    },
    {
      id: 'canario',
      padre: 'marco',
      nombre: 'Canario',
      ingles: 'stack canary',
      categoria: 'implementacion',
      queEs: 'Una copia de un número al azar, puesta entre el array y la dirección de vuelta.',
      porQue:
        'Un array se rellena hacia arriba, y arriba está la dirección de vuelta. Quien escriba de seguido hasta ella tiene que pasar antes por aquí.',
      sinElla: 'Un nombre demasiado largo podría cambiar la dirección de vuelta sin que nadie se enterase.',
      detalle: [
        'En Ubuntu su primer byte es siempre un cero, y los otros siete cambian en cada ejecución.',
        'Solo lo ponen las funciones que se compilan con `-fstack-protector` o con una opción parecida. El GCC de Ubuntu la da por puesta.',
      ],
      cita: { recurso: 'cmu-15213-2015-09-machine-advanced', lugar: 'diapositivas 30 a 33' },
    },
    {
      id: 'relleno',
      padre: 'marco',
      nombre: 'Relleno',
      ingles: 'padding',
      categoria: 'implementacion',
      queEs: 'Ocho bytes que no guardan nada.',
      porQue:
        'El array y el canario suman 24 bytes. Con 8 más son 32, y `rsp` queda en un múltiplo de 16, como pide la ABI antes de llamar a otra función.',
      sinElla:
        'La siguiente función recibiría una pila torcida, y alguna de sus instrucciones podría fallar.',
      cita: psabi('§3.2.2'),
    },
    {
      id: 'nombre',
      padre: 'marco',
      nombre: '`nombre[16]`',
      ingles: 'local array',
      categoria: 'implementacion',
      queEs: 'Un array de 16 bytes, la única variable de `saluda`.',
      porQue: 'No cabe en un registro, y hay que darle su dirección a `lee` para que escriba en él.',
      sinElla: 'No habría dónde dejar las letras mientras llegan.',
      detalle: ['La primera letra va en la dirección más baja, y las siguientes, cada vez más arriba.'],
    },
    {
      id: 'libre',
      padre: 'pila',
      nombre: 'Sitio libre',
      categoria: 'abi',
      queEs: 'Lo que queda por debajo de la cima. No guarda nada que haga falta, salvo en la zona roja.',
      porQue: 'Reservar sitio es mover `rsp`. No hace falta pedírselo a nadie ni ponerlo a cero.',
      sinElla: 'La siguiente llamada no tendría dónde poner su marco, y el programa moriría.',
      detalle: [
        'Conserva los bytes que dejó la última función que estuvo ahí. Por eso una variable local sin valor inicial puede tener cualquier cosa.',
      ],
    },
    {
      id: 'zona-roja',
      padre: null,
      nombre: 'Zona roja',
      ingles: 'red zone',
      categoria: 'abi',
      termino: 'zona-roja-de-la-pila',
      queEs: 'Los 128 bytes que hay justo debajo de `rsp`, que el sistema promete no tocar.',
      porQue: 'Una función que no llama a otra puede usarlos sin reservarlos, y se ahorra dos instrucciones.',
      sinElla: 'Hasta la función más corta tendría que mover `rsp` antes de guardar algo en la memoria.',
      cifras: [
        {
          nombre: 'Mide',
          valor: '128 bytes',
          categoria: 'abi',
          matiz: 'en System V para x86-64. Dentro del núcleo de Linux no existe',
          cita: psabi('§3.2.2 y §A.2.2'),
        },
      ],
      cita: psabi('§3.2.2'),
    },
    {
      id: 'codigo',
      padre: null,
      nombre: 'El programa',
      ingles: 'code',
      categoria: 'implementacion',
      termino: 'codigo-maquina',
      queEs: 'Las instrucciones de `main`, de `saluda` y de `lee`, también en la memoria.',
      porQue: 'Las direcciones de vuelta son sitios de aquí. Sin verlo no se entiende a dónde apuntan.',
      sinElla: 'No habría nada que ejecutar.',
    },
    {
      id: 'registros',
      padre: null,
      nombre: 'Tres registros',
      ingles: 'registers',
      categoria: 'norma',
      termino: 'registro',
      queEs: 'Los tres registros que dicen por dónde va una llamada.',
      porQue:
        'El procesador no sabe qué es una función. Solo tiene unos números que señalan sitios de la memoria.',
      sinElla: 'Nadie sabría dónde acaba la pila ni qué instrucción toca.',
    },
    {
      id: 'rsp',
      padre: 'registros',
      nombre: 'rsp',
      ingles: 'stack pointer',
      categoria: 'norma',
      termino: 'puntero-de-pila',
      queEs: 'La dirección de la cima, o sea, del último byte que está en uso.',
      porQue: '`push`, `pop`, `call` y `ret` trabajan en la cima sin que haya que decirles dónde está.',
      sinElla: 'Cada función tendría que recibir de otra manera la dirección de lo que está libre.',
    },
    {
      id: 'rbp',
      padre: 'registros',
      nombre: 'rbp',
      ingles: 'frame pointer',
      categoria: 'abi',
      queEs: 'Un sitio fijo del marco de la función en marcha.',
      porQue:
        '`rsp` se mueve cada vez que se apila algo. Con `rbp` quieto, cada variable está siempre a la misma distancia.',
      sinElla: 'El compilador llevaría la cuenta de cuánto se ha movido `rsp`, que es lo que hace con `-O2`.',
      cita: psabi('§3.2.2, nota 12'),
    },
    {
      id: 'rip',
      padre: 'registros',
      nombre: 'rip',
      ingles: 'instruction pointer',
      categoria: 'norma',
      termino: 'contador-de-programa',
      queEs: 'La dirección de la instrucción que toca.',
      porQue: 'Llamar a una función y volver de ella no es más que cambiar este número.',
      sinElla: 'El procesador no sabría qué instrucción viene después.',
    },
    {
      id: 'original',
      padre: null,
      nombre: 'Canario original',
      categoria: 'implementacion',
      queEs: 'El número al azar de este proceso. Está fuera de la pila, en los datos del hilo.',
      porQue:
        'Para saber si la copia ha cambiado hace falta algo con lo que compararla, y tiene que estar donde un array desbordado no llegue.',
      sinElla: 'La función miraría la copia sin saber cuánto tenía que valer.',
      detalle: ['El código lo lee en `%fs:40`. `fs` es un registro que señala los datos del hilo en marcha.'],
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'rsp',
      hacia: 'marco',
      explicacion: 'Señala el final del marco de la función en marcha, que es la cima de la pila.',
    },
    {
      tipo: 'apunta',
      desde: 'rbp',
      hacia: 'guardado',
      explicacion:
        'Señala el sitio en el que se guardó su valor anterior. Desde ahí se cuentan las distancias a las variables.',
    },
    {
      tipo: 'apunta',
      desde: 'rip',
      hacia: 'codigo',
      explicacion: 'Señala la instrucción que se va a ejecutar.',
    },
    {
      tipo: 'apunta',
      desde: 'vuelta',
      hacia: 'codigo',
      explicacion: 'Señala la instrucción que hay justo detrás del `call`.',
    },
    {
      tipo: 'necesita',
      desde: 'rip',
      hacia: 'vuelta',
      explicacion: 'Al ejecutar `ret`, toma de ahí su próximo valor.',
    },
    {
      tipo: 'protege',
      desde: 'canario',
      hacia: 'vuelta',
      explicacion: 'Si ha cambiado, la función no llega a ejecutar `ret`.',
    },
    {
      tipo: 'copia',
      desde: 'canario',
      hacia: 'original',
      explicacion: 'Se copia al entrar en la función y se compara antes de salir.',
    },
    {
      tipo: 'invalida',
      desde: 'nombre',
      hacia: 'canario',
      explicacion: 'Con un nombre de 25 letras o más, las que sobran le caen encima.',
    },
    {
      tipo: 'controla',
      desde: 'relleno',
      hacia: 'rsp',
      explicacion: 'Con estos 8 bytes, la resta de `saluda` es de 32 y la cima sigue en un múltiplo de 16.',
    },
    {
      tipo: 'controla',
      desde: 'rsp',
      hacia: 'zona-roja',
      explicacion: 'Empieza justo por debajo de `rsp` y se mueve con él.',
    },
    {
      tipo: 'transforma',
      desde: 'marco',
      hacia: 'libre',
      explicacion: 'Al volver sube `rsp`, y el marco pasa a ser sitio libre con los mismos bytes dentro.',
    },
  ],
  recorridos: [
    {
      id: 'entrar',
      titulo: 'Entrar en saluda',
      pasos: [
        { pieza: 'rip', texto: '`main` va a ejecutar `call saluda`. En la pila solo está su propio marco.' },
        {
          pieza: 'vuelta',
          texto:
            '`call` apila la dirección de la instrucción siguiente y salta. Con eso empieza un marco nuevo.',
        },
        { pieza: 'guardado', texto: 'Lo primero que hace `saluda` es guardar el `rbp` de `main`.' },
        {
          pieza: 'nombre',
          texto:
            'Después resta 32 a `rsp`, y ya tiene sitio para el array. Dentro sigue lo que hubiera antes.',
        },
        { pieza: 'canario', texto: 'Copia el número al azar justo debajo del registro guardado.' },
      ],
    },
    {
      id: 'volver',
      titulo: 'Volver a main',
      pasos: [
        {
          pieza: 'nombre',
          texto: 'Ha llegado un nombre corto, «Ada». Ocupa cuatro bytes con el cero del final.',
        },
        {
          pieza: 'canario',
          texto: 'Antes de salir, `saluda` compara el canario con el original. Es el mismo.',
        },
        {
          pieza: 'rbp',
          texto:
            '`leave` sube `rsp` de una vez hasta el registro guardado y lo recoge. `rbp` vuelve a valer lo que valía en `main`.',
        },
        { pieza: 'rip', texto: '`ret` recoge la dirección de vuelta, y `rip` pasa a valer eso.' },
        { pieza: 'libre', texto: 'El marco de `saluda` ya no es de nadie. Sus bytes siguen donde estaban.' },
      ],
    },
    {
      id: 'desbordar',
      titulo: 'Un nombre de 48 letras',
      pasos: [
        { pieza: 'nombre', texto: '`lee` está a punto de pedir el nombre. En el array caben 16 bytes.' },
        {
          pieza: 'relleno',
          texto:
            'Llegan 48 letras A y se escriben todas seguidas. Las que no caben pisan lo que hay más arriba.',
        },
        {
          pieza: 'vuelta',
          texto:
            'La dirección de vuelta de `saluda` ya no es la que guardó `call`. Vale 0x4141414141414141, y su hilo ha desaparecido: ahí no hay ninguna instrucción.',
        },
        {
          pieza: 'canario',
          texto: '`saluda` compara el canario con el original antes de volver. No coinciden.',
        },
        {
          pieza: 'rip',
          texto:
            'En lugar de seguir hasta `ret`, llama a la función que detiene el programa. La dirección cambiada no se llega a usar.',
        },
      ],
    },
  ],
};

export default lamina;
