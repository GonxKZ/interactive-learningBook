import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const NYSTROM: Cita = {
  recurso: '06-2021-nystrom-crafting-interpreters-06-parsing-expressions',
  lugar: '§6.2.1',
};
const PRATT: Cita = { recurso: '06-1973-pratt-top-down-operator-precedence', lugar: '§3' };
const FORD: Cita = { recurso: '06-2004-ford-parsing-expression-grammars', lugar: 'pág. 1 y 2' };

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
    cita: NYSTROM,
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

const pratt: readonly Pieza[] = [
  {
    id: 'pratt',
    padre: null,
    nombre: 'El método de Pratt',
    ingles: 'operator precedence parsing',
    categoria: 'implementacion',
    queEs: 'Una sola función, `expresion`, con el mínimo que tiene que atraer un operador para entrar.',
    porQue: 'Un número suelto se lee con una llamada, haya los operadores que haya.',
    detalle: ['Aquí se llama tres veces, con 0, con 61 y con 71.'],
    cita: PRATT,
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
    cita: PRATT,
  },
  {
    id: 'compara-por',
    padre: 'pratt',
    nombre: 'El asterisco, 70 contra 61',
    ingles: 'left binding power',
    categoria: 'implementacion',
    queEs: 'Dentro de esa llamada aparece `*`, que atrae con 70. Como es más que 61, entra.',
    porQue: 'Es la comparación que da la `G` al producto y no a la resta.',
    cita: PRATT,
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
    cita: FORD,
  },
  {
    id: 'apunte-producto',
    padre: 'peg',
    nombre: 'Un apunte, `producto` desde la letra 7',
    ingles: 'memo table entry',
    categoria: 'implementacion',
    queEs: 'Dice que desde la `G` hay un producto y que llega hasta el final.',
    porQue: 'Si otra regla lo vuelve a pedir en esa letra, ya está hecho.',
    sinElla: 'Con paréntesis dentro de paréntesis, el trabajo se multiplicaría en cada uno.',
    cita: FORD,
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
    ...pratt,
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
        { pieza: 'texto', texto: 'La primera ficha es `p`.' },
        {
          pieza: 'niveles',
          texto:
            'Se baja de `expresion` a `primario`, diez llamadas, y allí se lee la `p`. `sufijo` le añade el `.vy`.',
        },
        {
          pieza: 'nodo-campo',
          texto: 'Las funciones van volviendo. A ninguna le interesa el menos hasta llegar a `suma`.',
        },
        { pieza: 'llamada-suma', texto: 'Pasa el menos y llama a `producto` para el lado derecho.' },
        {
          pieza: 'llamada-producto',
          texto: 'Lee la `G`, ve que detrás hay un asterisco y lee también `dt`.',
        },
        { pieza: 'nodo-resta', texto: '`suma` recibe el producto hecho y crea la resta.' },
      ],
    },
    {
      id: 'con-fuerzas',
      titulo: 'Con el método de Pratt',
      pasos: [
        {
          pieza: 'pratt',
          texto: '`expresion(0)` lee `p.vy` y se encuentra el menos. Atrae con 60, y entra.',
        },
        { pieza: 'minimo-61', texto: 'El menos pide su lado derecho con 61. Se lee la `G`.' },
        { pieza: 'compara-por', texto: 'Detrás hay un asterisco. 70 es más que 61, así que se la lleva él.' },
        { pieza: 'nodo-producto', texto: 'Se lee `dt` con 71 y sale el producto.' },
        { pieza: 'arbol', texto: 'El menos lo recibe entero, y el árbol está acabado.' },
      ],
    },
    {
      id: 'con-apuntes',
      titulo: 'Con la PEG',
      pasos: [
        { pieza: 'peg', texto: 'La regla `suma` prueba un `producto` en la letra 0 y llega hasta la 5.' },
        {
          pieza: 'apunte-producto',
          texto: 'Pasa el menos y prueba otro `producto` en la letra 7. Llega hasta la 13 y se apunta.',
        },
        { pieza: 'nodo-producto', texto: 'De ese trozo sale el producto.' },
        { pieza: 'nodo-resta', texto: 'La `suma` está hecha de los dos trozos, y es la resta.' },
      ],
    },
  ],
  omite: [
    'Las reglas de la PEG que no salen en el texto, como la de los nombres y la de los espacios.',
    'La línea y la columna que lleva cada nodo.',
  ],
  fuentes: [NYSTROM, PRATT, FORD],
};

export default lamina;
