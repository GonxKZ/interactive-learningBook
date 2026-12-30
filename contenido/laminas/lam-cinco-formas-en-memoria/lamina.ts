import type { Lamina } from '#dominio/anatomia/lamina.ts';

const lamina: Lamina = {
  id: 'lam-cinco-formas-en-memoria',
  titulo: 'El mismo humo, guardado de cinco maneras',
  pregunta: '¿Dónde está lo que hace falta para moverlo?',
  omite: [
    'Los tamaños son los de los programas de esta página con GCC 15 en una máquina de 64 bits.',
    'De las tres primeras formas se dibuja una partícula sola. El objeto siguiente puede estar en cualquier parte, y la fila siguiente va justo detrás.',
    'De cada array y de cada columna se ve un trozo, y faltan los que el movimiento no toca.',
    'El vector de punteros de los objetos, con 8 bytes por partícula, no se dibuja.',
    'El bloque «color» son dos números de cuatro bytes, el color y la edad.',
  ],
  fuentes: [
    { recurso: '15_lib_2014_nystrom_gpp_component', lugar: '«Keep in Mind»' },
    { recurso: '15_pap_2018_nikolov_oop_is_dead_long_live_dod_cppcon', lugar: 'pp. 28-31' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§22.6.3.6, §22.6.5 y §22.6.7' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§5.3.10.5.4' },
  ],
  piezas: [
    {
      id: 'objeto',
      padre: null,
      nombre: 'Un humo, suelto',
      categoria: 'abi',
      queEs: 'Los 56 bytes de un objeto `Humo`, pedido él solo al montón.',
      porQue: 'Así puede haber objetos de tamaños distintos, y cada uno sabe moverse.',
      detalle: ['Con lo que apunta el montón, del principio de uno al del siguiente hay 64 bytes.'],
      sinElla: 'No habría nada que recorrer.',
      ocupa: { regla: 'bytes del objeto', desde: 0, hasta: 55 },
      cifras: [{ nombre: 'Lo que se lee para moverlo', valor: '36 de 56 bytes', categoria: 'abi' }],
      termino: 'aos',
    },
    {
      id: 'objeto/tabla',
      padre: 'objeto',
      nombre: 'Dónde está su tabla virtual',
      categoria: 'abi',
      queEs: 'La dirección de la tabla con las funciones de `Humo`.',
      porQue: 'Quien lo mueve solo sabe que es una partícula, y por aquí se entera de lo demás.',
      sinElla: 'No se podría llamar a su `actualizar`.',
      ocupa: { regla: 'bytes del objeto', desde: 0, hasta: 7 },
      termino: 'vtable',
    },
    {
      id: 'objeto/id',
      padre: 'objeto',
      nombre: 'Quién es',
      categoria: 'abi',
      queEs: 'Un número de 4 bytes.',
      porQue: 'Hace falta para comparar unos programas con otros, porque cada uno las guarda en un orden.',
      sinElla: 'No se podría calcular la huella.',
      ocupa: { regla: 'bytes del objeto', desde: 8, hasta: 11 },
    },
    {
      id: 'objeto/movimiento',
      padre: 'objeto',
      nombre: 'Lo que usa el movimiento',
      categoria: 'abi',
      queEs: 'Siete `float`: la posición, la velocidad, lo que la empujan y el brillo.',
      porQue: 'Son los datos de verdad del bucle.',
      sinElla: 'No habría nada que mover.',
      ocupa: { regla: 'bytes del objeto', desde: 12, hasta: 39 },
    },
    {
      id: 'objeto/dibujo',
      padre: 'objeto',
      nombre: 'El color y la edad',
      categoria: 'abi',
      queEs: 'Dos números que solo lee quien pinta.',
      porQue: 'Están aquí porque son de esta partícula, y viajan a la caché con lo demás.',
      sinElla: 'El movimiento no lo notaría.',
      ocupa: { regla: 'bytes del objeto', desde: 40, hasta: 47 },
    },
    {
      id: 'objeto/volumen',
      padre: 'objeto',
      nombre: 'Lo que solo tiene el humo',
      categoria: 'abi',
      queEs: 'Dos `float` que dicen cuánto abulta.',
      porQue: 'Cada clase añade lo suyo detrás de lo que tienen todas.',
      sinElla: 'No se podría pintar como humo.',
      ocupa: { regla: 'bytes del objeto', desde: 48, hasta: 55 },
    },
    {
      id: 'fila',
      padre: null,
      nombre: 'El mismo humo, en una fila',
      categoria: 'abi',
      queEs: 'Los 60 bytes de un elemento del vector, igual de largo para las tres clases.',
      porQue: 'Si todos miden lo mismo pueden ir seguidos, y el siguiente está 60 más allá.',
      sinElla: 'Habría que volver a pedirlos sueltos.',
      ocupa: { regla: 'bytes de la fila', desde: 0, hasta: 59 },
    },
    {
      id: 'fila/datos',
      padre: 'fila',
      nombre: 'Lo que tienen todas',
      categoria: 'abi',
      queEs: 'El identificador, los siete `float`, el color y la edad.',
      porQue: 'Son los mismos cuarenta bytes que dentro del objeto.',
      sinElla: 'No habría partícula.',
      ocupa: { regla: 'bytes de la fila', desde: 0, hasta: 39 },
    },
    {
      id: 'fila/clase',
      padre: 'fila',
      nombre: 'El número de la clase',
      categoria: 'abi',
      queEs: 'Un byte con un 1, y tres de relleno.',
      porQue:
        'Es el índice en la tabla de funciones. Lo que va detrás necesita empezar en un múltiplo de cuatro.',
      sinElla: 'No se sabría a qué función llamar.',
      ocupa: { regla: 'bytes de la fila', desde: 40, hasta: 43 },
      termino: 'tabla-de-funciones',
    },
    {
      id: 'fila/union',
      padre: 'fila',
      nombre: 'Sitio para lo de cualquiera',
      categoria: 'abi',
      queEs: 'Una unión de 16 bytes, que es lo que ocupa lo suyo de la metralla.',
      porQue: 'No se sabe qué clase irá en cada sitio, así que se deja para la mayor.',
      sinElla: 'Las filas no medirían lo mismo.',
      ocupa: { regla: 'bytes de la fila', desde: 44, hasta: 59 },
      termino: 'union',
    },
    {
      id: 'fila/union/volumen',
      padre: 'fila/union',
      nombre: 'El volumen del humo',
      categoria: 'abi',
      queEs: 'Los dos `float` del humo.',
      porQue: 'Usa la primera mitad de la unión.',
      sinElla: 'No se podría pintar como humo.',
      ocupa: { regla: 'bytes de la fila', desde: 44, hasta: 51 },
    },
    {
      id: 'fila/union/sobra',
      padre: 'fila/union',
      nombre: 'Lo que sobra',
      categoria: 'abi',
      queEs: 'Ocho bytes que en un humo no usa nadie.',
      porQue: 'En un trozo de metralla sí se usan.',
      sinElla: 'Un trozo de metralla no cabría.',
      ocupa: { regla: 'bytes de la fila', desde: 52, hasta: 59 },
    },
    {
      id: 'variant',
      padre: null,
      nombre: 'El mismo humo, en un variant',
      categoria: 'abi',
      queEs: 'Los 60 bytes de un `std::variant` con tres alternativas.',
      porQue: 'Guarda una cualquiera de las tres, y el compilador sabe cuáles son.',
      sinElla: 'Habría que llevar el número a mano.',
      ocupa: { regla: 'bytes del variant', desde: 0, hasta: 59 },
      termino: 'union-discriminada',
    },
    {
      id: 'variant/humo',
      padre: 'variant',
      nombre: 'La alternativa que hay',
      categoria: 'abi',
      queEs: 'Un `Una<HUMO, 2>` entero, desde el primer byte.',
      porQue: '`std::visit` se lo pasa a la lambda por referencia.',
      sinElla: 'El variant estaría vacío, y no puede estarlo salvo que falle una copia.',
      ocupa: { regla: 'bytes del variant', desde: 0, hasta: 47 },
    },
    {
      id: 'variant/sobra',
      padre: 'variant',
      nombre: 'Hasta la mayor',
      categoria: 'abi',
      queEs: 'Ocho bytes que en un humo no usa nadie.',
      porQue: 'La alternativa más grande mide 56.',
      sinElla: 'No cabría un trozo de metralla.',
      ocupa: { regla: 'bytes del variant', desde: 48, hasta: 55 },
    },
    {
      id: 'variant/indice',
      padre: 'variant',
      nombre: 'Cuál de las tres',
      categoria: 'implementacion',
      queEs: 'Un byte con un 1, y tres de relleno.',
      porQue: 'Es lo que compara `std::visit` antes de elegir las cuentas.',
      detalle: ['En libstdc++ va detrás. La norma no dice dónde tiene que estar.'],
      sinElla: 'No se sabría qué hay dentro.',
      ocupa: { regla: 'bytes del variant', desde: 56, hasta: 59 },
    },
    {
      id: 'arrays',
      padre: null,
      nombre: 'El mismo humo, en trozos',
      categoria: 'abi',
      queEs: 'Un número en cada array del humo, siempre en el mismo sitio de cada uno.',
      porQue: 'El bucle lee entera la línea que se trae, porque es todo del mismo campo.',
      detalle: ['El identificador, el color y la edad tienen también el suyo, y el movimiento no los toca.'],
      sinElla: 'Habría que traer cada partícula completa.',
      cifras: [
        { nombre: 'Lo que se lee para moverlo', valor: '28 bytes, sin nada en medio', categoria: 'abi' },
      ],
      termino: 'soa',
    },
    {
      id: 'arrays/x',
      padre: 'arrays',
      nombre: 'Una línea del array x',
      categoria: 'abi',
      queEs: '64 bytes con la `x` de 16 humos.',
      porQue: 'Al leer el primero vienen los quince siguientes.',
      sinElla: 'No se sabría dónde está ninguno.',
      termino: 'linea-de-cache',
      cabida: [{ cuantos: 16, de: 'humos' }],
    },
    {
      id: 'arrays/x/este',
      padre: 'arrays/x',
      nombre: 'La x de este humo',
      categoria: 'abi',
      queEs: 'Cuatro bytes.',
      porQue:
        'Su sitio en el array es quién es. No hace falta guardar la clase, porque en este array solo hay humo.',
      sinElla: 'Este humo no estaría en ninguna parte.',
      ocupa: { regla: 'bytes de la línea', desde: 20, hasta: 23 },
    },
    {
      id: 'arrays/otros',
      padre: 'arrays',
      nombre: 'Los otros seis',
      categoria: 'abi',
      queEs: '`y`, `vx`, `vy`, los dos empujones y el brillo, cada uno en su array.',
      porQue: 'Hacen falta los siete, así que el bucle lee de siete sitios a la vez.',
      sinElla: 'No se podría mover.',
    },
    {
      id: 'ecs',
      padre: null,
      nombre: 'El mismo humo, por componentes',
      categoria: 'abi',
      queEs: 'Una fila repartida entre las columnas de la tabla del humo.',
      porQue: 'Cada sistema lee solo las columnas que pide.',
      sinElla: 'Haría falta una clase para el humo.',
      termino: 'componente',
    },
    {
      id: 'ecs/posicion',
      padre: 'ecs',
      nombre: 'La posición',
      categoria: 'abi',
      queEs: 'Dos `float` juntos.',
      porQue: 'Quien necesita `x` necesita también `y`, y van en la misma línea.',
      sinElla: 'No habría dónde pintarla.',
      cabida: [{ cuantos: 8, de: 'humos por línea' }],
    },
    {
      id: 'ecs/velocidad',
      padre: 'ecs',
      nombre: 'La velocidad',
      categoria: 'abi',
      queEs: 'Otros dos `float`. La escribe el sistema de caer y la vuelven a leer los demás.',
      porQue: 'Es por donde se comunican los sistemas.',
      sinElla: 'No se movería.',
    },
    {
      id: 'ecs/freno',
      padre: 'ecs',
      nombre: 'El freno',
      categoria: 'abi',
      queEs: 'Un `float` por humo, con el mismo número en todos.',
      porQue: 'Que esta columna exista es lo que hace que el humo se frene.',
      detalle: ['En la tabla de las chispas está vacía.'],
      sinElla: 'Se movería como una chispa que sube.',
    },
    {
      id: 'ecs/entidad',
      padre: 'ecs',
      nombre: 'Qué entidad es',
      categoria: 'abi',
      queEs: 'Un número de 4 bytes.',
      porQue: 'La fila puede cambiar de sitio, y este número no.',
      sinElla: 'No se podría encontrar a nadie desde fuera.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'fila/clase',
      hacia: 'fila/union',
      explicacion: 'Dice cuál de las tres cosas hay que leer.',
    },
    {
      tipo: 'controla',
      desde: 'variant/indice',
      hacia: 'variant/humo',
      explicacion: 'Dice qué alternativa está guardada.',
    },
    {
      tipo: 'equivale',
      desde: 'objeto/movimiento',
      hacia: 'fila/datos',
      explicacion: 'Son los mismos siete números, con los mismos bits.',
    },
    {
      tipo: 'equivale',
      desde: 'objeto/movimiento',
      hacia: 'arrays/otros',
      explicacion: 'Lo mismo, repartido entre los arrays.',
    },
    {
      tipo: 'equivale',
      desde: 'fila/clase',
      hacia: 'variant/indice',
      explicacion: 'Los dos son un 1. Uno lo escribe quien programa, y el otro, la biblioteca.',
    },
    {
      tipo: 'compite',
      desde: 'objeto/dibujo',
      hacia: 'objeto/movimiento',
      explicacion: 'Viaja en la misma línea sin que nadie lo haya pedido.',
    },
    {
      tipo: 'alimenta',
      desde: 'ecs/velocidad',
      hacia: 'ecs/posicion',
      explicacion: 'El sistema de avanzar lee una y cambia la otra.',
    },
    {
      tipo: 'controla',
      desde: 'ecs/freno',
      hacia: 'ecs/velocidad',
      explicacion: 'El sistema de frenar la multiplica por este número.',
    },
    {
      tipo: 'equivale',
      desde: 'objeto/tabla',
      hacia: 'fila/clase',
      explicacion: 'Los dos dicen qué clase es. Uno es una dirección de 8 bytes y el otro, un número de uno.',
    },
    {
      tipo: 'equivale',
      desde: 'objeto/id',
      hacia: 'ecs/entidad',
      explicacion: 'Es el mismo número. En el objeto lo identifica, y en el ECS es la entidad.',
    },
    {
      tipo: 'equivale',
      desde: 'objeto/volumen',
      hacia: 'fila/union/volumen',
      explicacion: 'Los mismos dos números. En el objeto no llevan nada detrás.',
    },
    {
      tipo: 'compite',
      desde: 'fila/union/volumen',
      hacia: 'fila/union/sobra',
      explicacion: 'Comparten los 16 bytes de la unión, y el humo solo usa la mitad.',
    },
    {
      tipo: 'equivale',
      desde: 'fila/union/sobra',
      hacia: 'variant/sobra',
      explicacion: 'Los mismos ocho bytes de más, por la misma razón.',
    },
    {
      tipo: 'necesita',
      desde: 'arrays/x/este',
      hacia: 'arrays/otros',
      explicacion: 'Para moverlo hacen falta los otros seis, en el mismo sitio de sus arrays.',
    },
  ],
  recorridos: [
    {
      id: 'de-la-suelta-a-la-repartida',
      titulo: 'Lo que hace falta para mover un humo',
      pasos: [
        {
          pieza: 'objeto/tabla',
          texto: 'En el objeto hay que empezar por aquí. La tabla lleva a la función del humo.',
        },
        {
          pieza: 'objeto/movimiento',
          texto: 'Después están los siete números, y al lado, lo que no hace falta.',
        },
        { pieza: 'fila/clase', texto: 'En la fila lo dice un número, que elige la función en una tabla.' },
        {
          pieza: 'fila/union/sobra',
          texto: 'A cambio de que todas midan igual, a este humo le sobran ocho bytes.',
        },
        {
          pieza: 'variant/indice',
          texto:
            'En el variant hay otro número, y con él se elige entre tres cuentas que ya están en el bucle.',
        },
        {
          pieza: 'arrays/x/este',
          texto:
            'Aquí cada número va a su array, y no se pregunta nada. Está con los humos, así que es humo.',
        },
        { pieza: 'arrays/x', texto: 'En la línea que se trae para él vienen otros quince.' },
        {
          pieza: 'ecs/freno',
          texto:
            'En el ECS tampoco se pregunta. Se frena porque su tabla tiene esta columna. La de las chispas está vacía.',
        },
      ],
    },
    {
      id: 'una-fila-para-las-tres',
      titulo: 'Una chispa, un humo y un trozo de metralla en el mismo sitio',
      pasos: [
        {
          pieza: 'fila/clase',
          texto:
            'Primero, una chispa. El número es un 0 y el hilo va a su clase. De suyo solo tiene la estela, 4 bytes, y sobran 12.',
        },
        {
          pieza: 'fila/union/volumen',
          texto:
            'En el mismo sitio, un humo. El número pasa a ser un 1, y su bulto empieza en el byte 44, donde estaba la estela. Sobran 8.',
        },
        {
          pieza: 'fila/union',
          texto:
            'Ahora, un trozo de metralla. Sus cuatro números llenan los 16 bytes. Por él miden 60 las tres.',
        },
        {
          pieza: 'variant/humo',
          texto:
            'La misma metralla en el variant llega justo hasta el byte 56, donde está el número. El 2 lo ha escrito la biblioteca.',
        },
      ],
    },
    {
      id: 'un-tres-en-la-tabla',
      titulo: 'El número de la clase, mal escrito',
      pasos: [
        {
          pieza: 'fila/clase',
          texto: 'La tabla tiene tres funciones, la 0, la 1 y la 2. Con un 1 se salta a la del humo.',
        },
        {
          pieza: 'fila/clase',
          texto:
            'Alguien escribe un 3. La tabla se ha acabado, y el programa toma por una dirección lo que haya detrás y salta a ella.',
        },
        {
          pieza: 'fila/clase',
          texto:
            'Un 2 sí está en la tabla, y es la metralla. Los datos siguen siendo los de un humo, pero desde ahora cae y rebota como ella, y nada avisa.',
        },
        {
          pieza: 'variant/indice',
          texto:
            'En el variant ese número lo pone la biblioteca al guardar el humo. Quien programa no puede escribirlo.',
        },
        {
          pieza: 'objeto/tabla',
          texto: 'Y en el objeto no hay número. Hay una dirección, y la ha puesto el constructor.',
        },
      ],
    },
    {
      id: 'lo-que-se-lee',
      titulo: 'Qué hay que leer para moverlo',
      pasos: [
        {
          pieza: 'objeto/movimiento',
          texto:
            'Del objeto, 36 bytes de 56: los siete números y dónde está la tabla. El resto se queda abajo, y casi siempre viene en la misma línea.',
        },
        {
          pieza: 'fila/datos',
          texto: 'De la fila, 29 de 60. Son los siete números y el byte que dice la clase.',
        },
        {
          pieza: 'arrays/otros',
          texto:
            'De los arrays, 28. No viene nada que no se use, porque detrás de cada número está el del humo siguiente.',
        },
        {
          pieza: 'ecs/velocidad',
          texto:
            'Del ECS, 40. A los siete números se suman el peso, el rebote y el freno, que en las otras formas eran constantes. Solo el identificador se queda abajo.',
        },
      ],
    },
    {
      id: 'un-fotograma-del-ecs',
      titulo: 'Un fotograma, sistema a sistema',
      pasos: [
        {
          pieza: 'ecs',
          texto:
            'Este humo está a 2 del suelo y sube a 1 por segundo. No lo empuja nadie. Cada fotograma dura 1/128 de segundo.',
        },
        {
          pieza: 'ecs/velocidad',
          texto:
            'Caer lee el empuje, que es 0, y el peso, que es −0,5. La velocidad pasa a 1 + 0,5/128, que son 1,0039, y se queda escrita en su columna.',
        },
        {
          pieza: 'ecs/freno',
          texto: 'Frenar lee el freno, 127/128, y multiplica la velocidad por él. Quedan 0,9961.',
        },
        {
          pieza: 'ecs/posicion',
          texto:
            'Avanzar vuelve a leer la velocidad y cambia la posición. Está a 2 + 0,9961/128, que son 2,0078.',
        },
        {
          pieza: 'ecs',
          texto:
            'Rebotar mira si se ha salido de la pecera. Sigue dentro, así que solo le baja el brillo, de 1 a 0,9922.',
        },
      ],
    },
    {
      id: 'se-apaga-un-humo',
      titulo: 'Se apaga un humo',
      pasos: [
        {
          pieza: 'ecs/entidad',
          texto: 'El primero de la tabla es la entidad 7, y el último, la 12.',
        },
        {
          pieza: 'ecs',
          texto:
            'Se apaga la 7 y deja un hueco en cada columna. Los bucles van de seguido y no saben saltárselo.',
        },
        {
          pieza: 'ecs/entidad',
          texto:
            'El último se muda al hueco, columna por columna. La 12 está ahora en la primera fila, y la tabla tiene una menos.',
        },
      ],
    },
    {
      id: 'olvidar-un-array',
      titulo: 'Se apaga un humo y se olvida un array',
      pasos: [
        {
          pieza: 'arrays/x/este',
          texto:
            'Quedan siete humos, del 0 al 6. Se apaga el 5, y para que no haya huecos el último tiene que ocupar su puesto en todos los arrays.',
        },
        {
          pieza: 'arrays/otros',
          texto:
            'Se ha mudado en todos menos en el de las alturas. El humo que hay en el puesto 5 tiene las velocidades del 6 y la altura del que se ha apagado.',
        },
        {
          pieza: 'arrays/otros',
          texto:
            'Nace el 7. En los demás arrays le toca el puesto 6, pero en el de las alturas ya hay siete, y la suya cae en el siguiente. Se pinta a la altura del 6, y cada uno que nazca, a la del anterior.',
        },
      ],
    },
  ],
};

export default lamina;
