import type { Lamina } from '#dominio/anatomia/lamina.ts';

const drepper = (lugar: string) => ({ recurso: 'drepper-2007-memory', lugar });
const salp = (lugar: string) => ({ recurso: 'kim-mutlu-2012-salp-dram', lugar });
const rowhammer = (lugar: string) => ({ recurso: 'kim-mutlu-2014-rowhammer', lugar });
const latencia = (lugar: string) => ({ recurso: 'chang-mutlu-2016-dram-latency', lugar });
const SEGUN_MICRON = 'según la hoja de datos de Micron para la velocidad DDR3-1600';

const lamina: Lamina = {
  id: 'lam-abrir-una-fila',
  titulo: 'Abrir una fila',
  pregunta: '¿Por qué hay que mover 65\u202f536 bits para leer ocho?',
  metros: 3e-7,
  omite: [
    'De las 32\u202f768 filas del banco se dibujan cinco, y de los 8192 bits de cada una, los 16 primeros. Los demás están en el «+8176».',
    'Un banco de verdad está partido en trozos de 512 filas, cada uno con sus amplificadores. Aquí es una sola cuadrícula.',
    'Lo alta que es cada celda dice la carga que le queda. Lo que pierden las filas de al lado se ha exagerado para que se vea.',
    'Los bits de la fila 7935 son de verdad los de la H y la «n». Los de las otras cuatro son un ejemplo.',
  ],
  fuentes: [
    rowhammer('§2.1 a §2.4, pp. 2-3; §6.2 a §6.4, pp. 7-9; §8.2, p. 11'),
    salp('§2.1 a §2.3, tabla 1 y figura 4, p. 3; §9.3, p. 11'),
    latencia('§2.1 y §2.2, p. 3'),
    drepper('§2.1.3, p. 7'),
  ],
  piezas: [
    {
      id: 'bancos',
      padre: null,
      nombre: 'Los ocho bancos del chip',
      ingles: 'banks',
      categoria: 'implementacion',
      queEs: 'Ocho cuadrículas iguales. Cada una puede tener una fila abierta.',
      porQue: 'Abrir una fila es lento. Con ocho bancos se puede abrir una en cada uno a la vez.',
      sinElla: 'Con uno solo, cada petición esperaría a que acabase la anterior.',
      cita: rowhammer('§2.2, p. 2'),
    },
    {
      id: 'banco',
      padre: null,
      nombre: 'El banco 3, por dentro',
      ingles: 'bank',
      categoria: 'implementacion',
      queEs: 'Una cuadrícula de 32\u202f768 filas por 8192 columnas, con un bit en cada cruce.',
      porQue: 'Con filas y columnas bastan 40\u202f960 cables para llegar a 268 millones de bits.',
      cita: rowhammer('§2.1 y §2.2, p. 2'),
    },
    {
      id: 'numero-de-fila',
      padre: 'banco',
      nombre: 'El número de la fila',
      ingles: 'row address',
      categoria: 'implementacion',
      queEs: 'El 7935 en binario, con una cifra por cable.',
      porQue: 'Con quince cables se puede nombrar cualquiera de las 32\u202f768 filas.',
      cita: drepper('§2.1.3, p. 7'),
    },
    {
      id: 'descodificador',
      padre: 'banco',
      nombre: 'Descodificador de filas',
      ingles: 'row decoder',
      categoria: 'implementacion',
      queEs: 'El circuito que recibe el número y sube una sola línea de las 32\u202f768.',
      porQue: 'Sacar una patilla por fila no cabría en ningún chip.',
      sinElla: 'Habría que traer desde fuera un cable por cada fila.',
      cita: drepper('§2.1.3, p. 7'),
    },
    {
      id: 'fila',
      padre: 'banco',
      nombre: 'La fila 7935',
      ingles: 'row',
      categoria: 'implementacion',
      queEs: 'Los 8192 bits que cuelgan de una misma línea, la de palabra.',
      porQue: 'Una línea manda en muchos bits. Por eso se abren todos o ninguno.',
      cita: rowhammer('§2.1 y §2.2, p. 2'),
    },
    {
      id: 'vecinas',
      padre: 'banco',
      nombre: 'Las filas de al lado',
      ingles: 'adjacent rows',
      categoria: 'implementacion',
      queEs: 'La 7934 y la 7936, que están pegadas a la que se abre.',
      porQue: 'No tienen ningún papel en la lectura. Pierden algo de carga porque están demasiado cerca.',
      cifras: [
        {
          nombre: 'Aperturas hasta el primer error',
          valor: '139\u202f000',
          categoria: 'implementacion',
          matiz: 'entre dos refrescos, en el peor de los módulos probados',
          cita: rowhammer('§6.2, p. 7'),
        },
      ],
      cita: rowhammer('§6.3, pp. 8-9'),
    },
    {
      id: 'lineas-de-bit',
      padre: 'banco',
      nombre: 'Líneas de bit',
      ingles: 'bitlines',
      categoria: 'implementacion',
      queEs: 'Un cable por columna. Cruza todas las filas y acaba en un amplificador.',
      porQue: 'Por él baja lo que había en la celda que se ha abierto.',
      sinElla: 'La fila se abriría y nadie se enteraría de lo que guardaba.',
      cita: salp('§2.1, p. 3'),
    },
    {
      id: 'amplificadores',
      padre: 'banco',
      nombre: 'Los amplificadores',
      ingles: 'row buffer',
      categoria: 'implementacion',
      termino: 'bufer-de-fila',
      queEs: 'Uno por columna. Entre todos guardan la fila que está abierta.',
      porQue: 'Lo que sale de una celda es muy poca cosa. Hay que decidir si era un 1 o un 0 y sostenerlo.',
      sinElla: 'La fila se vaciaría al abrirla, y no quedaría copia.',
      cifras: [
        {
          nombre: 'De abrir a poder leer',
          valor: '13,75 ns',
          categoria: 'implementacion',
          matiz: SEGUN_MICRON,
          cita: salp('tabla 1, p. 3'),
        },
      ],
      cita: salp('§2.1, p. 3'),
    },
    {
      id: 'columna',
      padre: 'banco',
      nombre: 'La columna que se lee',
      ingles: 'column',
      categoria: 'implementacion',
      queEs: 'Los 64 bits que salen del chip, de los 8192 que hay en los amplificadores.',
      porQue: 'Es lo que le toca a este chip de una línea de 64 bytes.',
      cita: latencia('§2.1 y §2.3, pp. 3-4'),
    },
    {
      id: 'regla',
      padre: null,
      nombre: 'Lo que tarda cada orden',
      ingles: 'timing constraints',
      categoria: 'implementacion',
      queEs: 'Una regla con los nanosegundos que han pasado desde la primera orden.',
      porQue: 'Lo que tarda en salir el primer dato depende de lo que hubiera en el banco al llegar.',
      cita: salp('§2.2 y tabla 1, p. 3'),
    },
  ],
  relaciones: [
    {
      tipo: 'posee',
      desde: 'bancos',
      hacia: 'banco',
      explicacion: 'Es uno de los ocho. En los otros siete puede haber otra fila abierta mientras tanto.',
      cita: rowhammer('§2.2, p. 2'),
    },
    {
      tipo: 'alimenta',
      desde: 'numero-de-fila',
      hacia: 'descodificador',
      explicacion: 'Le lleva las quince cifras, cada una por su cable.',
    },
    {
      tipo: 'controla',
      desde: 'descodificador',
      hacia: 'fila',
      explicacion: 'Sube su línea y deja abajo las otras 32\u202f767.',
    },
    {
      tipo: 'alimenta',
      desde: 'fila',
      hacia: 'lineas-de-bit',
      explicacion: 'Cada celda suelta lo que tiene en el cable de su columna.',
    },
    {
      tipo: 'alimenta',
      desde: 'lineas-de-bit',
      hacia: 'amplificadores',
      explicacion: 'Les llevan un empujón muy pequeño, hacia arriba o hacia abajo.',
    },
    {
      tipo: 'copia',
      desde: 'amplificadores',
      hacia: 'fila',
      explicacion: 'Vuelven a escribir en cada celda lo que acaban de leer.',
      cita: salp('§2.1, p. 3'),
    },
    {
      tipo: 'alimenta',
      desde: 'amplificadores',
      hacia: 'columna',
      explicacion: 'De ellos salen los 64 bits. Las celdas ya no hacen falta.',
    },
    {
      tipo: 'invalida',
      desde: 'fila',
      hacia: 'vecinas',
      explicacion: 'Cada vez que su línea sube y baja, las de al lado pierden un poco de carga.',
      cita: rowhammer('§3, p. 3'),
    },
    {
      tipo: 'necesita',
      desde: 'regla',
      hacia: 'amplificadores',
      explicacion: 'Si ya tienen la fila que se pide, se ahorra abrirla.',
      cita: salp('§2.1, p. 3'),
    },
  ],
  recorridos: [
    {
      id: 'abrir',
      titulo: 'Abrir la fila 7935',
      pasos: [
        {
          pieza: 'numero-de-fila',
          texto:
            '«Abre la fila 7935 del banco 3.» El número llega en binario, por quince cables, y todavía puede ser cualquiera de las 32\u202f768.',
        },
        {
          pieza: 'descodificador',
          texto:
            'Cada cable descarta la mitad. Mirados los siete primeros quedan 256 filas, y ya no están entre ellas ni la 7936 ni la 7937.',
        },
        {
          pieza: 'fila',
          texto:
            'Con los quince queda una. Sube su línea y se abren a la vez los 8192 bits que cuelgan de ella. Los llenos y los vacíos se quedan casi iguales, a media altura.',
        },
        {
          pieza: 'amplificadores',
          texto:
            'Cada cable baja con lo que ha soltado su celda. A los 13,75 nanosegundos los amplificadores saben qué era cada uno, y lo han vuelto a escribir arriba.',
        },
        {
          pieza: 'columna',
          texto:
            'De los 8192 se leen 64. Los ocho primeros son la H, `0100 1000`, y empiezan a salir a los 27,5.',
        },
      ],
    },
    {
      id: 'ya-abierta',
      titulo: 'La fila ya estaba abierta',
      pasos: [
        {
          pieza: 'amplificadores',
          texto:
            'Se ha leído la H y nadie ha cerrado la fila, que sigue copiada en los amplificadores. Ahora piden la línea que va detrás, la de la columna 8.',
        },
        {
          pieza: 'columna',
          texto:
            'No hay que abrir nada. Se leen otros 64 bits de la misma copia y salen a los 13,75 nanosegundos, la mitad que antes.',
        },
      ],
    },
    {
      id: 'otra-abierta',
      titulo: 'Había otra fila abierta',
      pasos: [
        {
          pieza: 'amplificadores',
          texto:
            'Alguien ha estado leyendo la fila 7937. Sigue abierta, y lo que hay en los amplificadores es suyo.',
        },
        {
          pieza: 'lineas-de-bit',
          texto:
            'Hay que cerrarla antes de abrir otra. Baja su línea, los amplificadores se borran y los cables vuelven a la mitad. Han pasado 13,75 nanosegundos.',
        },
        {
          pieza: 'fila',
          texto: 'Ahora sí, se abre la 7935. Van 27,5 y aún no ha salido nada.',
        },
        {
          pieza: 'columna',
          texto: 'La H sale a los 41,25. Es el triple que si su fila hubiera estado abierta.',
        },
      ],
    },
    {
      id: 'otro-banco',
      titulo: 'Dos peticiones a la vez',
      pasos: [
        {
          pieza: 'bancos',
          texto:
            'Cinco golpes de reloj después de la nuestra, que es lo menos que hay que esperar, sale otra orden, para el banco 5. Se pone a abrir su fila mientras el 3 abre la nuestra.',
        },
        {
          pieza: 'regla',
          texto:
            'Los datos del 3 salen a los 27,5 y los del 5 a los 33,75, uno detrás de otro por los mismos cables. La segunda petición ha costado 6,25 más, y no el doble.',
        },
        {
          pieza: 'regla',
          texto:
            'Si las dos filas fueran del mismo banco, la segunda esperaría a que se cerrase la primera. Sus datos no saldrían hasta los 76,25, fuera de la regla.',
        },
      ],
    },
    {
      id: 'martillear',
      titulo: 'Abrirla sin parar',
      pasos: [
        {
          pieza: 'vecinas',
          texto:
            'Cada vez que la línea 7935 sube y baja, las celdas de las filas pegadas a ella pierden una pizca de carga. Con una vez no se nota.',
        },
        {
          pieza: 'vecinas',
          texto:
            'Un programa que la abra cada 50 nanosegundos llega a 100\u202f000 en 5 milésimas de segundo. El refresco tarda hasta 64 en volver, y ellas van bajando.',
        },
        {
          pieza: 'vecinas',
          texto:
            'Con 139\u202f000, en el módulo más delicado de los que se probaron, una celda de la 7936 se queda por debajo de la mitad.',
        },
        {
          pieza: 'amplificadores',
          texto:
            'Le llega por fin el refresco. El amplificador lee un 0 donde había un 1, y es lo que vuelve a escribir. Nadie ha pedido nunca esa fila, y ha cambiado.',
        },
      ],
    },
    {
      id: 'con-remedio',
      titulo: 'Refrescar a las vecinas',
      pasos: [
        {
          pieza: 'vecinas',
          texto:
            'Este controlador tira una moneda muy cargada cada vez que cierra una fila. Sale cara una de cada mil veces, y entonces abre también una de las de al lado.',
        },
        {
          pieza: 'vecinas',
          texto:
            'Abrirla la rellena. En 139\u202f000 veces le toca a cada una unas setenta, y ninguna de sus celdas llega a bajar de la mitad.',
        },
      ],
    },
  ],
};

export default lamina;
