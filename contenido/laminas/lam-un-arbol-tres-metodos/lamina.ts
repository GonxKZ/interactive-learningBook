import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const nystrom = (lugar: string): Cita => ({
  recurso: '06-2021-nystrom-crafting-interpreters-06-parsing-expressions',
  lugar,
});
const pratt = (lugar: string): Cita => ({
  recurso: '06-1973-pratt-top-down-operator-precedence',
  lugar,
});
const ford = (lugar: string): Cita => ({
  recurso: '06-2004-ford-parsing-expression-grammars',
  lugar,
});
const MOGENSEN: Cita = {
  recurso: '06-2010-mogensen-basics-of-compiler-design',
  lugar: '§3.4, pág. 63 a 65',
};
const NYSTROM_17: Cita = {
  recurso: '06-2021-nystrom-crafting-interpreters-17-compiling-expressions',
  lugar: '§17.5',
};
const C23: Cita = { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§5.2.5.2, pág. 22' };

const niveles: readonly Pieza[] = [
  {
    id: 'niveles',
    padre: null,
    nombre: 'Una función por escalón',
    ingles: 'recursive descent',
    categoria: 'implementacion',
    termino: 'descenso-recursivo',
    queEs: 'Diez funciones, de `expresion` a `primario`. Para esta línea se hacen 17 llamadas.',
    porQue: 'Cada una copia una regla de la gramática, y se escriben casi sin pensar.',
    detalle: ['Diez de las 17 llamadas son para leer la `p`.'],
    cita: nystrom('§6.2.1'),
  },
  {
    id: 'llamada-suma',
    padre: 'niveles',
    nombre: '`suma`',
    categoria: 'implementacion',
    queEs: 'Lee un `producto`, ve el menos y lee otro. Como detrás ya no hay más signos suyos, acaba.',
    porQue: 'Es la que crea el nodo de la resta.',
    sinElla: 'El menos se quedaría sin leer.',
  },
  {
    id: 'llamada-producto',
    padre: 'niveles',
    nombre: 'La segunda llamada a `producto`',
    categoria: 'implementacion',
    queEs: 'Empieza en la `G` y lee hasta el final, con el asterisco incluido.',
    porQue: 'Está debajo de `suma`, así que devuelve el producto ya hecho.',
    sinElla: 'La resta se quedaría solo con la `G`.',
  },
];

const deFuerzas: readonly Pieza[] = [
  {
    id: 'pratt',
    padre: null,
    nombre: 'El método de Pratt',
    ingles: 'operator precedence parsing',
    categoria: 'implementacion',
    queEs: 'Una sola función, `expresion`, con el mínimo que tiene que atraer un operador para entrar.',
    porQue: 'Un número suelto se lee con una llamada, haya los operadores que haya.',
    detalle: ['Aquí se llama tres veces, con 0, con 61 y con 71.'],
    cita: pratt('§3'),
  },
  {
    id: 'minimo-61',
    padre: 'pratt',
    nombre: '`expresion(61)`',
    ingles: 'right binding power',
    categoria: 'implementacion',
    queEs: 'La llamada que hace el menos para leer su lado derecho. El menos atrae con 60, y pide uno más.',
    porQue: 'Con 61, otro menos se quedaría fuera y la resta se agruparía por la izquierda.',
    sinElla: 'No se sabría dónde acaba el lado derecho.',
    cita: pratt('§3'),
  },
  {
    id: 'compara-por',
    padre: 'pratt',
    nombre: 'El asterisco, 70 contra 61',
    ingles: 'left binding power',
    categoria: 'implementacion',
    queEs: 'Dentro de esa llamada aparece `*`, que atrae con 70. Como es más que 61, entra.',
    porQue: 'Es la comparación que da la `G` al producto y no a la resta.',
    cita: pratt('§3'),
  },
];

const peg: readonly Pieza[] = [
  {
    id: 'peg',
    padre: null,
    nombre: 'La PEG con memoria',
    ingles: 'packrat parser',
    categoria: 'implementacion',
    queEs: 'Prueba las formas de cada regla en orden, letra a letra. Empieza 36 reglas en esta línea.',
    porQue: 'No le hacen falta las fichas, y puede volver atrás sin repetir trabajo.',
    detalle: ['De las 36, muchas son reglas pequeñas, como la de los espacios.'],
    cita: ford('pág. 1 y 2'),
  },
  {
    id: 'apunte-producto',
    padre: 'peg',
    nombre: 'Un apunte, `producto` desde la letra 7',
    ingles: 'memo table entry',
    categoria: 'implementacion',
    queEs: 'Dice que desde la `G` hay un producto y que llega hasta el final.',
    porQue: 'Si otra regla lo vuelve a pedir en esa letra, ya está hecho.',
    sinElla:
      'Con reglas que tengan dos formas que empiezan igual, cada paréntesis multiplicaría el trabajo por ocho.',
    cita: ford('pág. 1 y 2'),
  },
];

const arbol: readonly Pieza[] = [
  {
    id: 'arbol',
    padre: null,
    nombre: 'El árbol',
    ingles: 'abstract syntax tree',
    categoria: 'implementacion',
    termino: 'arbol-de-sintaxis-abstracta',
    queEs: 'Seis nodos. Es el mismo con los tres métodos.',
    porQue: 'Es lo que usan las etapas siguientes, que no saben con qué método se ha leído.',
  },
  {
    id: 'nodo-resta',
    padre: 'arbol',
    nombre: 'La resta',
    categoria: 'implementacion',
    queEs: 'La raíz. A la izquierda tiene `p.vy` y a la derecha el producto.',
    porQue: 'Es lo último que se calcula, así que está arriba del todo.',
    sinElla: 'Quedarían dos trozos sueltos.',
  },
  {
    id: 'nodo-campo',
    padre: 'arbol',
    nombre: 'El campo `vy`',
    categoria: 'implementacion',
    queEs: 'Tiene un solo hijo, la variable `p`.',
    porQue: 'El punto atrae más que cualquier operador, y por eso `p.vy` llega entero a la resta.',
    sinElla: 'La resta no tendría lado izquierdo.',
  },
  {
    id: 'nodo-producto',
    padre: 'arbol',
    nombre: 'El producto',
    categoria: 'implementacion',
    queEs: 'Tiene debajo a `G` y a `dt`.',
    porQue: 'Atrae más que la resta y se queda con la `G`, que estaba entre los dos.',
    sinElla: 'La cuenta sería `(p.vy - G) * dt`, que es otra.',
  },
];

const lamina: Lamina = {
  id: 'lam-un-arbol-tres-metodos',
  titulo: '`p.vy - G * dt` leída de tres maneras',
  pregunta: '¿Qué hace cada método para saber que la `G` es del producto y no de la resta?',
  piezas: [
    {
      id: 'texto',
      padre: null,
      nombre: '`p.vy - G * dt`',
      ingles: 'source text',
      categoria: 'implementacion',
      termino: 'codigo-fuente',
      queEs: 'Trece caracteres, que son siete fichas.',
      porQue: 'Es la velocidad de una partícula después de que la gravedad actúe un momento.',
    },
    ...niveles,
    ...deFuerzas,
    ...peg,
    ...arbol,
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'texto',
      hacia: 'niveles',
      explicacion: 'Llega partido en siete fichas.',
    },
    { tipo: 'alimenta', desde: 'texto', hacia: 'pratt', explicacion: 'Las mismas siete fichas.' },
    { tipo: 'alimenta', desde: 'texto', hacia: 'peg', explicacion: 'Letra a letra, sin partir.' },
    {
      tipo: 'necesita',
      desde: 'llamada-suma',
      hacia: 'llamada-producto',
      explicacion: 'No crea la resta hasta que tiene su lado derecho.',
    },
    {
      tipo: 'controla',
      desde: 'minimo-61',
      hacia: 'compara-por',
      explicacion: 'El 61 es el número con el que se compara el asterisco.',
    },
    {
      tipo: 'transforma',
      desde: 'llamada-suma',
      hacia: 'nodo-resta',
      explicacion: 'Al leer el segundo producto crea el nodo con los dos.',
    },
    {
      tipo: 'transforma',
      desde: 'compara-por',
      hacia: 'nodo-producto',
      explicacion: 'Como el asterisco entra, la `G` pasa a ser su lado izquierdo.',
    },
    {
      tipo: 'transforma',
      desde: 'apunte-producto',
      hacia: 'nodo-producto',
      explicacion: 'El trozo que va de la `G` al final es el producto.',
    },
    {
      tipo: 'necesita',
      desde: 'nodo-resta',
      hacia: 'nodo-campo',
      explicacion: 'Es su lado izquierdo.',
    },
    {
      tipo: 'necesita',
      desde: 'nodo-resta',
      hacia: 'nodo-producto',
      explicacion: 'Es su lado derecho.',
    },
  ],
  recorridos: [
    {
      id: 'por-escalones',
      titulo: 'Con una función por escalón',
      pasos: [
        { pieza: 'texto', texto: 'La primera ficha es `p`, y se llama a la función de arriba, `expresion`.' },
        {
          pieza: 'niveles',
          texto:
            'El operador que venga detrás puede ser de cualquiera, así que cada función llama a la de abajo. Son diez llamadas para leer la `p`.',
        },
        {
          pieza: 'nodo-campo',
          texto:
            '`primario` ya ha vuelto. `sufijo` ve un punto, que es suyo, y pone el campo `vy` encima de la `p`.',
        },
        {
          pieza: 'llamada-suma',
          texto:
            'Siguen volviendo hasta dar con la dueña del menos, que es `suma`. Lo pasa y pide el lado derecho.',
        },
        {
          pieza: 'llamada-producto',
          texto:
            '`producto` y las de debajo leen la `G`. Detrás viene un asterisco, que es de `producto`, así que todavía no devuelve nada.',
        },
        { pieza: 'nodo-producto', texto: 'Lee `dt` y junta los dos lados. Van 17 llamadas.' },
        {
          pieza: 'nodo-resta',
          texto: '`suma` recibe el producto hecho, lo pone a la derecha de su menos y acaba.',
        },
      ],
    },
    {
      id: 'con-fuerzas',
      titulo: 'Con el método de Pratt',
      pasos: [
        {
          pieza: 'pratt',
          texto:
            '`expresion(0)` lee `p.vy` y mira lo que viene. El menos atrae con 60, que pasa de 0, y entra.',
        },
        {
          pieza: 'minimo-61',
          texto: 'El menos pide su lado derecho con `expresion(61)`, y esa llamada lee la `G`.',
        },
        {
          pieza: 'compara-por',
          texto: 'Detrás viene el asterisco, con 70. Pasa la raya del 61, así que entra y la `G` es suya.',
        },
        {
          pieza: 'nodo-producto',
          texto: 'El asterisco pide su lado derecho con 71. Se lee `dt` y sale el producto.',
        },
        {
          pieza: 'nodo-resta',
          texto: 'La línea se ha acabado. El producto vuelve al menos, que lo pone a su derecha.',
        },
      ],
    },
    {
      id: 'con-apuntes',
      titulo: 'Con la PEG',
      pasos: [
        {
          pieza: 'peg',
          texto: 'La regla `suma` prueba un `producto` en la letra 0. Encaja hasta la 5, y se apunta.',
        },
        {
          pieza: 'apunte-producto',
          texto:
            'El menos encaja en la 5. En la 7 se prueba otro `producto`, que llega hasta el final con el asterisco dentro.',
        },
        { pieza: 'nodo-producto', texto: 'Ese trozo, de la `G` a `dt`, es el producto del árbol.' },
        {
          pieza: 'peg',
          texto:
            'Con un trozo, el menos y el otro trozo, `suma` encaja de la 0 a la 13, que es la línea entera.',
        },
        { pieza: 'nodo-resta', texto: 'La `suma` es la resta, con un hijo por cada trozo.' },
      ],
    },
    {
      id: 'hacer-la-cuenta',
      titulo: 'La cuenta, de abajo arriba',
      pasos: [
        {
          pieza: 'arbol',
          texto:
            '`p.vy` y `G` valen 10, y `dt` vale 0,1. La resta no puede empezar, porque le falta el lado derecho.',
        },
        { pieza: 'nodo-producto', texto: 'El producto sí tiene sus dos lados. 10 por 0,1 da 1.' },
        { pieza: 'nodo-resta', texto: 'Ahora los tiene la resta. 10 menos 1 da 9.' },
      ],
    },
    {
      id: 'un-nombre-solo',
      titulo: 'Una `p` y nada más',
      pasos: [
        {
          pieza: 'niveles',
          texto: 'Se hacen las mismas diez llamadas, y a la vuelta ninguna encuentra un operador suyo.',
        },
        {
          pieza: 'pratt',
          texto: 'Hay una sola llamada. Lee la `p`, ve que detrás no viene ningún operador y la devuelve.',
        },
        { pieza: 'peg', texto: 'Aquí se empiezan 14 reglas para leer una letra.' },
      ],
    },
    {
      id: 'dos-restas',
      titulo: 'Dos restas seguidas',
      pasos: [
        {
          pieza: 'llamada-suma',
          texto: '`suma` ha leído la `a`, el menos y la `b`, y ya tiene una resta.',
        },
        {
          pieza: 'llamada-suma',
          texto: 'Viene otro menos, que también es suyo. Da otra vuelta y lee la `c`.',
        },
        {
          pieza: 'nodo-resta',
          texto: 'La resta que ya tenía pasa a ser el lado izquierdo de la nueva, que se le pone encima.',
        },
        { pieza: 'arbol', texto: 'Con 10, 2 y 5 sale primero 8, y después 3.' },
      ],
    },
    {
      id: 'el-segundo-menos',
      titulo: 'El segundo menos no llega',
      pasos: [
        {
          pieza: 'minimo-61',
          texto: 'En `a - b - c`, el primer menos ha pedido su lado derecho con 61, y se ha leído la `b`.',
        },
        {
          pieza: 'minimo-61',
          texto: 'El segundo atrae con 60 y no llega a la raya. La llamada acaba y devuelve la `b` sola.',
        },
        {
          pieza: 'pratt',
          texto: 'La primera resta está hecha. Ahora mira el segundo menos `expresion(0)`, y ahí sí entra.',
        },
        {
          pieza: 'nodo-resta',
          texto: 'Se lee la `c`, y la resta de antes queda a la izquierda de la nueva.',
        },
      ],
    },
    {
      id: 'si-pidiera-60',
      titulo: 'Un menos que pide 60',
      pasos: [
        { pieza: 'minimo-61', texto: 'Sin el uno de más, la raya queda en el 60.' },
        { pieza: 'minimo-61', texto: 'El segundo menos llega justo, y eso basta para entrar.' },
        { pieza: 'arbol', texto: 'Ahora la `b` es suya, y se resta primero lo de la derecha.' },
        { pieza: 'nodo-resta', texto: '2 menos 5 da −3, y 10 menos −3 da 13. Antes salía 3.' },
      ],
    },
    {
      id: 'escalones-cambiados',
      titulo: '`suma` debajo de `producto`',
      pasos: [
        {
          pieza: 'niveles',
          texto: 'Los dos escalones cambian de sitio. `producto` llama a `suma`, y no al revés.',
        },
        {
          pieza: 'llamada-suma',
          texto:
            'Como está más abajo, `suma` ve el menos antes que nadie. Se queda con la `G` y devuelve la resta hecha.',
        },
        {
          pieza: 'llamada-producto',
          texto: 'Cuando `producto` encuentra el asterisco, lo que tiene a la izquierda es la resta entera.',
        },
        { pieza: 'arbol', texto: 'Con 10, 10 y 0,1 ya no sale 9. Sale 0.' },
      ],
    },
    {
      id: 'un-asterisco-flojo',
      titulo: 'Un asterisco que atrae con 50',
      pasos: [
        { pieza: 'compara-por', texto: 'Con 50 no llega a la raya del 61, y la `G` se la queda el menos.' },
        {
          pieza: 'pratt',
          texto: 'Lo vuelve a mirar `expresion(0)`, y ahí sí entra. A su izquierda ya está la resta entera.',
        },
        {
          pieza: 'nodo-producto',
          texto: 'Sale el árbol de `(p.vy - G) * dt`, y nadie ha escrito esos paréntesis.',
        },
      ],
    },
    {
      id: 'con-parentesis',
      titulo: 'La misma línea con paréntesis',
      pasos: [
        {
          pieza: 'niveles',
          texto:
            '`primario` encuentra un paréntesis y llama a `expresion`. Se empieza otra vez por arriba, con diez llamadas esperando.',
        },
        {
          pieza: 'nodo-resta',
          texto: 'Dentro solo está `p.vy - G`. Al llegar al `)`, `primario` devuelve la resta ya hecha.',
        },
        {
          pieza: 'llamada-producto',
          texto:
            'El asterisco lo ve la primera llamada a `producto`, que seguía a medias. A su izquierda tiene la resta.',
        },
        {
          pieza: 'pratt',
          texto: 'Con el método de Pratt pasa lo mismo. El paréntesis vuelve a pedir desde 0.',
        },
        {
          pieza: 'arbol',
          texto:
            'Los paréntesis no están en el árbol. Ya no hacen falta, porque la forma dice lo mismo que ellos.',
        },
      ],
    },
    {
      id: 'dos-menos-seguidos',
      titulo: 'Un menos detrás de otro',
      pasos: [
        { pieza: 'texto', texto: 'En `p.vy - -G` hay dos menos, y solo el primero es una resta.' },
        {
          pieza: 'niveles',
          texto:
            '`suma` se lleva el primero. El segundo lo encuentra `unario`, que mira si un valor empieza por un menos.',
        },
        {
          pieza: 'pratt',
          texto: 'Al principio de una expresión, el menos no se compara con nadie. Pide su operando con 80.',
        },
        { pieza: 'arbol', texto: 'Uno tiene dos hijos y el otro, uno solo. 10 menos −10 da 20.' },
      ],
    },
    {
      id: 'falta-un-lado',
      titulo: 'Falta un lado',
      pasos: [
        {
          pieza: 'niveles',
          texto:
            'Detrás del menos se baja hasta `primario`, y allí hay un asterisco. Ninguna expresión empieza así.',
        },
        {
          pieza: 'pratt',
          texto: '`expresion(61)` tampoco sabe empezar por un asterisco.',
        },
        {
          pieza: 'arbol',
          texto:
            'Los dos se paran ahí y no dan ningún árbol. Dicen que en la columna 8 falta una expresión y hay un `*`.',
        },
        {
          pieza: 'peg',
          texto:
            'En la letra 7 no encaja nada. `suma` se conforma con lo que tenía y da por buena la `p.vy`.',
        },
      ],
    },
    {
      id: 'falta-el-operador',
      titulo: 'Falta el operador',
      pasos: [
        {
          pieza: 'niveles',
          texto:
            'Detrás de la `G` viene `dt`, que no es de ninguna función. Vuelven todas, y queda texto sin leer.',
        },
        {
          pieza: 'pratt',
          texto: '`dt` no está en la tabla de los operadores, así que ninguna de las llamadas sigue.',
        },
        {
          pieza: 'arbol',
          texto:
            'El árbol de `p.vy - G` ya estaba hecho, pero la línea no se ha acabado. Los dos lo tiran y avisan.',
        },
        { pieza: 'peg', texto: 'La PEG llega hasta la 9 y da un árbol. De lo que sobra no dice nada.' },
      ],
    },
    {
      id: 'la-misma-pregunta',
      titulo: 'Preguntar dos veces lo mismo',
      pasos: [
        {
          pieza: 'peg',
          texto:
            'Esta vez hay dos formas. La primera pide una `suma`, un signo de comparar y otra `suma`. La `suma` ya la tiene.',
        },
        {
          pieza: 'peg',
          texto: 'En la 13 no hay ningún signo de comparar. La forma entera falla y se vuelve a la letra 0.',
        },
        {
          pieza: 'peg',
          texto:
            'La segunda forma pide la misma `suma` en la misma letra. Está apuntada, y se salta a la 13 sin leer nada.',
        },
      ],
    },
  ],
  omite: [
    'Las reglas de la PEG que no salen en el texto, como la de los nombres y la de los espacios.',
    'La línea y la columna que lleva cada nodo.',
    'Lo que mide de verdad el uno de más de `expresion(61)`, que se ha dibujado tres veces más ancho para que se vea.',
  ],
  fuentes: [nystrom('§6.2.1 y §6.3.3'), NYSTROM_17, pratt('§3 y §4'), ford('pág. 1, 2 y 4'), MOGENSEN, C23],
};

export default lamina;
