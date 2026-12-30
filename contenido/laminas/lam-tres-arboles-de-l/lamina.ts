import type { Lamina } from '#dominio/anatomia/lamina.ts';

const NYSTROM = '15_lib_2014_nystrom_gpp_bytecode';
const ABI = '06-2026-itanium-cxx-abi';
const CPP = '07-spec-2023-wg21-cpp23-n4950';

const lamina: Lamina = {
  id: 'lam-tres-arboles-de-l',
  titulo: '`(1 + 2) * (3 - 4)` guardado de tres maneras',
  pregunta: '¿Cuánta memoria ocupa la misma cuenta y cuántas direcciones hay que seguir para hacerla?',
  omite: [
    'Los números tienen también su tabla, con su propia `evalua`. No se dibuja, y sus ocho bytes sí.',
    'El asignador añade a cada petición su propia cabecera. Los bytes son los que se piden.',
    'En el dibujo los nodos salen cerca unos de otros. Donde caen de verdad depende de cuándo se crearon.',
    'Un lenguaje de verdad guarda además en cada nodo el tipo y la línea del texto de la que sale.',
  ],
  fuentes: [
    { recurso: NYSTROM, lugar: '«The Interpreter pattern»' },
    { recurso: ABI, lugar: '§2.5.2' },
    { recurso: CPP, lugar: '§7.6.1.3, párr. 7' },
    { recurso: CPP, lugar: '§22.6.3.6, párr. 2' },
    { recurso: CPP, lugar: '§22.6.7, párr. 7' },
  ],
  piezas: [
    {
      id: 'objetos',
      padre: null,
      nombre: 'Con objetos',
      categoria: 'implementacion',
      queEs: 'Siete objetos, cada uno pedido aparte.',
      porQue: 'Es lo que sale de escribir una clase por cada cosa que puede haber en una cuenta.',
      sinElla: 'No habría con qué comparar.',
      cifras: [
        { nombre: 'Peticiones de memoria', valor: '7', categoria: 'implementacion' },
        { nombre: 'Bytes pedidos', valor: '160', categoria: 'implementacion' },
      ],
      termino: 'interpreter',
    },
    {
      id: 'objetos/signo',
      padre: 'objetos',
      nombre: 'Un signo',
      categoria: 'implementacion',
      queEs: '32 bytes. La dirección de su tabla, el signo y las direcciones de sus dos lados.',
      porQue: 'Pregunta a los de debajo y hace la cuenta.',
      sinElla: 'Los números estarían sueltos y no habría nada que calcular.',
      cifras: [
        { nombre: 'Dirección de la tabla', valor: '8 bytes', categoria: 'implementacion' },
        { nombre: 'El signo y su relleno', valor: '8 bytes', categoria: 'implementacion' },
        { nombre: 'Los dos lados', valor: '16 bytes', categoria: 'implementacion' },
      ],
    },
    {
      id: 'objetos/numero',
      padre: 'objetos',
      nombre: 'Un número',
      categoria: 'implementacion',
      queEs: '16 bytes. La mitad es la dirección de la tabla.',
      porQue: 'Es donde se acaba el árbol.',
      sinElla: 'Se bajaría para siempre.',
      cifras: [
        { nombre: 'Dirección de la tabla', valor: '8 bytes', categoria: 'implementacion' },
        { nombre: 'El número', valor: '8 bytes', categoria: 'implementacion' },
      ],
    },
    {
      id: 'objetos/tabla',
      padre: 'objetos',
      nombre: 'La tabla de `Binaria`',
      categoria: 'implementacion',
      queEs: 'Una para todos los signos, con la dirección de su `evalua`.',
      porQue: 'Con ella se llega a la función que toca sin preguntar de qué clase es el nodo.',
      sinElla: 'Habría que llevar una marca y mirarla.',
    },
    {
      id: 'variante',
      padre: null,
      nombre: 'Con `std::variant`',
      categoria: 'implementacion',
      queEs: 'Los mismos siete nodos, todos del mismo tamaño.',
      porQue: 'La lista de lo que puede ser un nodo está escrita en el tipo, y no hacen falta tablas.',
      sinElla: 'Solo quedarían los extremos.',
      cifras: [
        { nombre: 'Peticiones de memoria', valor: '7', categoria: 'implementacion' },
        { nombre: 'Bytes pedidos', valor: '224', categoria: 'implementacion' },
      ],
    },
    {
      id: 'variante/nodo',
      padre: 'variante',
      nombre: 'Un nodo',
      categoria: 'implementacion',
      queEs: '32 bytes, sea lo que sea. Caben las dos direcciones de un signo.',
      porQue: 'Un nodo puede pasar de una cosa a otra, así que su sitio tiene que dar para la mayor.',
      sinElla: 'No habría dónde guardar nada.',
      cabida: [{ cuantos: 32, de: 'bytes' }],
    },
    {
      id: 'variante/marca',
      padre: 'variante',
      nombre: 'La marca',
      categoria: 'implementacion',
      queEs: 'Un byte que dice cuál de las tres cosas hay.',
      porQue: '`std::visit` la mira para saber a qué función llamar.',
      sinElla: 'La letra de un signo se podría leer como un número, y daría uno que es casi 0.',
      cabida: [{ cuantos: 1, de: 'bytes' }],
    },
    {
      id: 'variante/hueco',
      padre: 'variante',
      nombre: 'Lo que un número no usa',
      categoria: 'implementacion',
      queEs: 'De los 32 bytes, un número gasta 8 y la marca 1.',
      porQue: 'Los otros están por si el nodo fuera un signo.',
      sinElla: 'Los números ocuparían menos y no cabría un signo en su sitio.',
      cabida: [{ cuantos: 23, de: 'bytes' }],
    },
    {
      id: 'array',
      padre: null,
      nombre: 'En un array',
      categoria: 'implementacion',
      queEs: 'Los siete nodos seguidos, en 112 bytes y con una petición.',
      porQue: 'Están en el orden en que se calculan.',
      sinElla: 'Solo quedarían las dos maneras con direcciones.',
      cifras: [
        { nombre: 'Peticiones de memoria', valor: '1', categoria: 'implementacion' },
        { nombre: 'Bytes pedidos', valor: '112', categoria: 'implementacion' },
      ],
    },
    {
      id: 'array/numero',
      padre: 'array',
      nombre: 'Un número, en el sitio 0',
      categoria: 'implementacion',
      queEs: '16 bytes, con la letra que dice que es un número y su valor.',
      porQue: 'Va antes que el signo que lo usa.',
      sinElla: 'El signo no encontraría su lado izquierdo.',
      cabida: [{ cuantos: 16, de: 'bytes' }],
    },
    {
      id: 'array/signo',
      padre: 'array',
      nombre: 'Un signo, en el sitio 2',
      categoria: 'implementacion',
      queEs:
        'Guarda en qué sitio está su lado izquierdo, el 0. El derecho es siempre el de justo antes, el 1.',
      porQue: 'Cuando le toca, sus dos lados ya están calculados.',
      sinElla: 'Sería una lista de números.',
      cabida: [{ cuantos: 16, de: 'bytes' }],
    },
    {
      id: 'array/raiz',
      padre: 'array',
      nombre: 'El último, en el sitio 6',
      categoria: 'implementacion',
      queEs: 'La multiplicación. Su lado izquierdo está en el 2.',
      porQue: 'Todo lo demás va antes, y lo que salga aquí es lo que vale la expresión.',
      sinElla: 'Habría dos cuentas sueltas.',
      cabida: [{ cuantos: 16, de: 'bytes' }],
    },
    {
      id: 'array/resultados',
      padre: 'array',
      nombre: 'Lo que va saliendo',
      categoria: 'implementacion',
      queEs: 'Otro array, con 8 bytes por nodo.',
      porQue: 'Cada signo lee aquí lo de sus lados.',
      sinElla: 'Habría que volver a calcularlos.',
      cabida: [{ cuantos: 56, de: 'bytes' }],
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'objetos/signo',
      hacia: 'objetos/numero',
      explicacion: 'Guarda dónde está cada uno de sus dos lados.',
    },
    { tipo: 'apunta', desde: 'objetos/signo', hacia: 'objetos/tabla', explicacion: 'Sus primeros 8 bytes.' },
    {
      tipo: 'controla',
      desde: 'variante/marca',
      hacia: 'variante/nodo',
      explicacion: 'Dice cómo hay que leer los otros bytes.',
    },
    {
      tipo: 'controla',
      desde: 'variante/marca',
      hacia: 'variante/hueco',
      explicacion: 'Si dice que hay un número, esos bytes no se leen.',
    },
    {
      tipo: 'precede',
      desde: 'array/numero',
      hacia: 'array/signo',
      explicacion: 'Los lados van siempre antes.',
    },
    {
      tipo: 'precede',
      desde: 'array/signo',
      hacia: 'array/raiz',
      explicacion: 'El de la suma se calcula antes que el de la multiplicación.',
    },
    { tipo: 'alimenta', desde: 'array/numero', hacia: 'array/resultados', explicacion: 'Deja ahí su valor.' },
    {
      tipo: 'alimenta',
      desde: 'array/resultados',
      hacia: 'array/raiz',
      explicacion: 'Lee el sitio 2 y el sitio 5.',
    },
    {
      tipo: 'equivale',
      desde: 'objetos',
      hacia: 'variante',
      explicacion: 'Es el mismo árbol y da lo mismo.',
    },
    { tipo: 'equivale', desde: 'variante', hacia: 'array', explicacion: 'También, bit a bit.' },
  ],
  recorridos: [
    {
      id: 'de-llamada-en-llamada',
      titulo: 'Preguntar cuánto vale, de objeto en objeto',
      pasos: [
        {
          pieza: 'objetos/signo',
          texto: 'Se le pregunta al de arriba. Sabe que hay que multiplicar, y no sabe qué números.',
        },
        {
          pieza: 'objetos/tabla',
          texto:
            'Va a su izquierda y encuentra un nodo. Con esta tabla se llega a la función que le toca, y a la suma también le faltan los dos números.',
        },
        {
          pieza: 'objetos/signo',
          texto: 'El 1 no tiene a quién preguntar, así que contesta. La suma ya tiene la mitad.',
        },
        { pieza: 'objetos/signo', texto: 'El 2 contesta 2, y ya se puede sumar.' },
        {
          pieza: 'objetos/signo',
          texto: 'La suma ha contestado 3. La multiplicación lo apunta y pregunta a su derecha.',
        },
        {
          pieza: 'objetos/signo',
          texto: 'Por ese lado ha pasado lo mismo con el 3 y el 4, y ha vuelto un −1. Salen −3.',
        },
      ],
    },
    {
      id: 'de-izquierda-a-derecha',
      titulo: 'Calcularlo todo, en el array',
      pasos: [
        { pieza: 'array/numero', texto: 'El sitio 0 es un número. Se apunta un 1. El sitio 1, un 2.' },
        {
          pieza: 'array/signo',
          texto: 'El sitio 2 es un signo más. Coge el resultado del 0 y el del 1, y apunta un 3.',
        },
        { pieza: 'array/resultados', texto: 'Los sitios 3, 4 y 5 dejan 3, 4 y −1.' },
        { pieza: 'array/raiz', texto: 'El último multiplica el 3 por el −1. Salen −3.' },
      ],
    },
    {
      id: 'todo-sumas',
      titulo: '`1 + 2 + 3 + 4`, y todos los signos esperando',
      pasos: [
        {
          pieza: 'objetos/signo',
          texto:
            'El último signo pregunta al de en medio, y ese al primero. Esperan los tres a la vez. Con medio millón de unos esperarían casi medio millón, y no caben.',
        },
        {
          pieza: 'array',
          texto:
            'Aquí no espera ninguno. Cada signo lee lo que salió dos sitios antes y lo de justo antes. Da igual que sean tres o medio millón.',
        },
      ],
    },
    {
      id: 'la-suma-ya-hecha',
      titulo: 'Un 3 donde había un 1 + 2',
      pasos: [
        {
          pieza: 'objetos/numero',
          texto:
            'Se pide un número aparte y la multiplicación pasa a señalarlo. Los tres de antes se devuelven.',
        },
        {
          pieza: 'variante/nodo',
          texto:
            'Aquí el signo se convierte en un 3 sin moverse de su sitio. Cambia su marca y le sobran 23 bytes.',
        },
        {
          pieza: 'array',
          texto:
            'En el array sobran dos sitios. Lo de detrás se corre, y donde ponía 3 y 2 hay que poner 1 y 0.',
        },
      ],
    },
    {
      id: 'otro-numero',
      titulo: 'Un 5 donde había un 4',
      pasos: [
        {
          pieza: 'objetos/numero',
          texto:
            'Se escribe en su objeto y ya está. Para saber lo que sale ahora hay que preguntar otra vez a los siete.',
        },
        {
          pieza: 'array/resultados',
          texto: 'Aquí lo de antes sigue escrito. Los cuatro primeros valen, y se rehacen los otros tres.',
        },
      ],
    },
    {
      id: 'leido-otro-dia',
      titulo: 'Guardado en un archivo y leído al día siguiente',
      pasos: [
        {
          pieza: 'objetos/signo',
          texto:
            'Los bytes son los mismos y han caído en otro sitio. Las direcciones señalan adonde estaban ayer.',
        },
        {
          pieza: 'array/signo',
          texto:
            'El array también ha caído en otro sitio. El signo más dice 0, y el 0 sigue siendo el primero.',
        },
      ],
    },
    {
      id: 'sin-mirar-la-marca',
      titulo: 'Un número leído como si fuera un signo, y al revés',
      pasos: [
        {
          pieza: 'variante/marca',
          texto: 'En la del 1 pone que es un número. Se leen los 8 primeros bytes y los demás ni se miran.',
        },
        {
          pieza: 'variante/hueco',
          texto:
            'Sin mirarla, los 16 bytes de en medio podrían ser dos direcciones. No llevan a ninguna parte, y el programa se para.',
        },
        {
          pieza: 'variante/nodo',
          texto:
            'Leer la suma como un número es peor. Sus 8 primeros bytes dan un número que es casi 0, y la cuenta sigue adelante.',
        },
      ],
    },
    {
      id: 'el-signo-antes-de-tiempo',
      titulo: 'El signo más, un sitio antes',
      pasos: [
        {
          pieza: 'array/signo',
          texto: 'Su lado derecho es siempre el de justo antes, y ahora ahí está el 1. Hace 1 + 1.',
        },
        {
          pieza: 'array/raiz',
          texto: 'Los demás hacen bien lo suyo y sale −2. Tenían que ser −3.',
        },
      ],
    },
  ],
};

export default lamina;
