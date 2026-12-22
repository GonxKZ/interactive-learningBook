import type { Lamina } from '#dominio/anatomia/lamina.ts';

const SHAFFER = { recurso: 'shaffer-2013-dsa-cpp-3ed', lugar: '§3.1 y §3.3' };

const lamina: Lamina = {
  id: 'lam-curvas-de-crecimiento',
  titulo: 'Cinco torres que crecen a su manera',
  pregunta: '¿Qué algoritmos siguen acabando a tiempo cuando los datos crecen?',
  omite: [
    'La regla no reparte la altura por igual. Cada centímetro es diez veces más pasos que el anterior, y por eso dos torres que parecen casi iguales pueden ir una a mil veces la otra.',
    'La torre que se sale del papel está cortada. Lo que mediría entera está escrito al pie.',
    'Las torres son las de las fórmulas, sin las constantes que lleva delante un programa de verdad. Una constante de diez sube la torre un centímetro.',
  ],
  fuentes: [SHAFFER, { recurso: 'dpv-2006-ch00', lugar: '§0.2 y §0.3' }],
  piezas: [
    {
      id: 'datos',
      padre: null,
      nombre: 'Cuántos datos',
      categoria: 'ilustracion',
      queEs: 'El tamaño de la entrada, `n`. Se puede cambiar, de 10 a un millón.',
      porQue: 'Con pocos datos cualquier algoritmo sirve. La diferencia sale al aumentar.',
      sinElla: 'Las torres no tendrían altura, porque los pasos dependen de cuántos datos hay.',
    },
    {
      id: 'ordenes',
      padre: null,
      nombre: 'Las cinco torres',
      categoria: 'ilustracion',
      queEs:
        'Una por orden de crecimiento. La altura dice cuántos pasos da un algoritmo de ese orden con esos datos.',
      porQue: 'Casi todos los algoritmos corrientes se parecen a una de las cinco.',
      termino: 'orden-de-crecimiento',
      cita: SHAFFER,
    },
    {
      id: 'ordenes/log-n',
      padre: 'ordenes',
      nombre: 'log n',
      categoria: 'ilustracion',
      queEs: 'Buscar por mitades en una lista ordenada. Cada paso descarta la mitad de lo que queda.',
      porQue: 'Doblar los datos solo añade un paso, así que la torre casi no se mueve.',
      cifras: [
        {
          nombre: 'Pasos con un millón de datos',
          valor: '20',
          categoria: 'ilustracion',
          matiz: 'redondeando hacia arriba',
        },
      ],
    },
    {
      id: 'ordenes/n',
      padre: 'ordenes',
      nombre: 'n',
      categoria: 'ilustracion',
      queEs: 'Mirar cada dato una vez, como al sumar una lista.',
      porQue: 'Si hay que ver todos los datos, no se puede bajar de aquí.',
      cifras: [
        {
          nombre: 'Con un millón de datos',
          valor: 'una milésima de segundo',
          categoria: 'ilustracion',
          matiz: 'a mil millones de pasos por segundo',
        },
      ],
    },
    {
      id: 'ordenes/n-log-n',
      padre: 'ordenes',
      nombre: 'n log n',
      categoria: 'ilustracion',
      queEs: 'Ordenar por mezcla. Se parte por la mitad y se recorre todo en cada piso.',
      porQue:
        'Es un poco más alta que la de `n`, y esa pequeña diferencia es todo lo que cuesta ordenar bien.',
      cifras: [
        {
          nombre: 'Con un millón de datos',
          valor: '20 milésimas de segundo',
          categoria: 'ilustracion',
          matiz: 'a mil millones de pasos por segundo',
        },
      ],
    },
    {
      id: 'ordenes/n-cuadrado',
      padre: 'ordenes',
      nombre: 'n²',
      categoria: 'ilustracion',
      queEs: 'Comparar cada dato con todos los demás, como la inserción con la lista al revés.',
      porQue: 'Al multiplicar los datos por diez, esta torre sube dos centímetros, y la de `n`, uno.',
      cifras: [
        {
          nombre: 'Con un millón de datos',
          valor: 'unos 17 minutos',
          categoria: 'ilustracion',
          matiz: 'a mil millones de pasos por segundo',
        },
      ],
    },
    {
      id: 'ordenes/dos-elevado-a-n',
      padre: 'ordenes',
      nombre: '2ⁿ',
      categoria: 'ilustracion',
      queEs: 'Probar todas las combinaciones. Con cada dato nuevo hay el doble.',
      porQue: 'En las otras torres, doblar los datos añade un trozo. En esta se dobla la altura entera.',
      detalle: [
        'Con 50 datos mide 15 centímetros y son trece días. Con 100 ya no cabe en el papel. Con mil mediría 3 metros y con un millón, 3 kilómetros.',
      ],
      cifras: [
        {
          nombre: 'Con 50 datos',
          valor: '313 horas',
          categoria: 'ilustracion',
          matiz: 'a mil millones de pasos por segundo',
        },
        {
          nombre: 'Con 100 datos',
          valor: 'cuatrocientos mil millones de siglos',
          categoria: 'ilustracion',
          matiz: 'a mil millones de pasos por segundo',
        },
      ],
    },
    {
      id: 'regla',
      padre: null,
      nombre: 'La regla',
      categoria: 'ilustracion',
      queEs: 'El papel del fondo, con rayas a la misma distancia. Es una escala logarítmica.',
      porQue:
        'En una regla corriente, con un milímetro por paso, la torre de `n²` con un millón de datos mediría mil millones de metros y la de `n log n` no se vería a su lado.',
      sinElla: 'Las torres serían cinco bloques de papel sin nada que decir.',
    },
    {
      id: 'regla/decena',
      padre: 'regla',
      nombre: 'Una raya',
      categoria: 'ilustracion',
      queEs: 'Diez veces más pasos que la de debajo. Cada tres rayas son mil veces.',
      porQue: 'Así caben en 24 centímetros desde un paso hasta un uno con veinticuatro ceros detrás.',
      familia: { cuantas: 23, seDistinguenPor: 'su altura, de 10¹ a 10²³' },
    },
    {
      id: 'plazos',
      padre: null,
      nombre: 'Los plazos',
      categoria: 'ilustracion',
      queEs:
        'Tres hilos tensos por delante de las torres, a la altura de lo que se puede hacer en un segundo, en un día y en un siglo.',
      porQue:
        'Un número de pasos no dice si vas a esperar. Un plazo, sí. La torre que lo pasa no llega a tiempo.',
    },
    {
      id: 'plazos/segundo',
      padre: 'plazos',
      nombre: 'Un segundo',
      categoria: 'ilustracion',
      queEs: 'Mil millones de pasos, a 9 centímetros de altura.',
      porQue: 'Es lo que alguien espera delante de la pantalla sin irse a otra cosa.',
    },
    {
      id: 'plazos/dia',
      padre: 'plazos',
      nombre: 'Un día',
      categoria: 'ilustracion',
      queEs: 'A casi 14 centímetros. Entre un segundo y un día no llega a haber cinco rayas.',
      porQue: 'Es lo que se deja un programa trabajando hasta mañana.',
    },
    {
      id: 'plazos/siglo',
      padre: 'plazos',
      nombre: 'Un siglo',
      categoria: 'ilustracion',
      queEs: 'A 18 centímetros y medio.',
      porQue: 'Por encima de aquí da igual cuánto más arriba. Nadie va a ver el resultado.',
    },
    {
      id: 'maquina',
      padre: null,
      nombre: 'La máquina',
      categoria: 'ilustracion',
      queEs: 'Cuántos pasos da por segundo. La de partida, mil millones. La otra, mil veces más.',
      porQue: 'Comprar una máquina mejor es lo primero que se piensa cuando un programa tarda.',
      sinElla: 'No habría manera de pasar de pasos a tiempo.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'datos',
      hacia: 'ordenes',
      explicacion: 'Al cambiar `n`, las cinco torres cambian de altura, y no lo hacen igual.',
    },
    {
      tipo: 'necesita',
      desde: 'ordenes',
      hacia: 'datos',
      explicacion: 'Sin saber cuántos datos hay no se puede contar ningún paso.',
    },
    {
      tipo: 'necesita',
      desde: 'ordenes',
      hacia: 'regla',
      explicacion: 'La altura solo quiere decir algo comparada con las rayas.',
    },
    {
      tipo: 'necesita',
      desde: 'plazos',
      hacia: 'maquina',
      explicacion: 'En un segundo caben más o menos pasos según lo rápida que sea.',
    },
    {
      tipo: 'controla',
      desde: 'maquina',
      hacia: 'plazos',
      explicacion:
        'Con una máquina mil veces más rápida, los tres plazos suben tres rayas. Las torres se quedan donde estaban.',
    },
    {
      tipo: 'describe',
      desde: 'regla/decena',
      hacia: 'plazos/segundo',
      explicacion: 'La novena raya es 10⁹, los pasos que da en un segundo la máquina de partida.',
    },
    {
      tipo: 'compite',
      desde: 'ordenes/n-cuadrado',
      hacia: 'ordenes/n-log-n',
      explicacion:
        'Las dos son maneras de ordenar. Con un millón de datos las separan casi cinco rayas, que son cincuenta mil veces.',
    },
    {
      tipo: 'compite',
      desde: 'ordenes/n',
      hacia: 'ordenes/log-n',
      explicacion: 'Las dos son maneras de buscar. La baja exige que la lista esté ordenada.',
    },
    {
      tipo: 'precede',
      desde: 'plazos/segundo',
      hacia: 'plazos/dia',
      explicacion: 'Un día son 86 400 segundos, casi cinco rayas más arriba.',
    },
    {
      tipo: 'precede',
      desde: 'plazos/dia',
      hacia: 'plazos/siglo',
      explicacion: 'Un siglo son 36 525 días, cuatro rayas y media más.',
    },
    {
      tipo: 'compite',
      desde: 'ordenes/dos-elevado-a-n',
      hacia: 'plazos/siglo',
      explicacion: 'Con 61 datos la torre todavía queda por debajo del siglo. Con 62 lo pasa.',
    },
  ],
  recorridos: [
    {
      id: 'de-diez-a-un-millon',
      titulo: 'De diez datos a un millón',
      pasos: [
        {
          pieza: 'datos',
          texto:
            'Con 10 datos, la torre más alta mide 3 centímetros. Son 1024 pasos, una millonésima de segundo.',
        },
        { pieza: 'ordenes/n-cuadrado', texto: 'Con 100, la de `n²` mide 4. Diez mil pasos no son nada.' },
        {
          pieza: 'ordenes/dos-elevado-a-n',
          texto: 'Con esos mismos 100, la de `2ⁿ` ha pasado los tres plazos y se sale del papel.',
        },
        {
          pieza: 'ordenes/n-log-n',
          texto:
            'Con un millón, la de `n log n` mide algo más de 7 centímetros y sigue por debajo del segundo.',
        },
        {
          pieza: 'plazos/segundo',
          texto: 'La de `n²` lo pasa por tres rayas. Tres rayas son mil veces, así que son mil segundos.',
        },
        {
          pieza: 'ordenes/log-n',
          texto: 'La de `log n` ha subido menos de un centímetro desde el principio.',
        },
      ],
    },
    {
      id: 'una-maquina-mil-veces-mejor',
      titulo: 'Cambiar de máquina o cambiar de algoritmo',
      pasos: [
        {
          pieza: 'maquina',
          texto: 'Una máquina mil veces más rápida hace en un segundo lo que antes en mil.',
        },
        { pieza: 'plazos', texto: 'Los tres plazos suben tres rayas.' },
        {
          pieza: 'ordenes/n-cuadrado',
          texto: 'Con un millón de datos, la torre de `n²` ya cabe debajo del segundo, justa.',
        },
        {
          pieza: 'ordenes/dos-elevado-a-n',
          texto: 'En la de `2ⁿ`, tres rayas son diez datos más. Donde llegaba a 50 ahora llega a 60.',
        },
        {
          pieza: 'ordenes/n-log-n',
          texto:
            'Con la máquina vieja y esta torre en lugar de la de `n²`, se habrían ganado casi cinco rayas sin comprar nada.',
        },
      ],
    },
  ],
};

export default lamina;
