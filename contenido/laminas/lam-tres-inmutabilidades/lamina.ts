import type { Lamina } from '#dominio/anatomia/lamina.ts';

const FINAL = { recurso: '09-2026-jls27', lugar: '§4.12.4, p. 103' };
const DATOS = { recurso: '08-guide-2026-python-datamodel', lugar: '§3.1' };
const TIPOS = { recurso: '09-2026-python-library-stdtypes', lugar: '«Common Sequence Operations»' };
const OKASAKI = {
  recurso: '09-1996-okasaki-purely-functional-data-structures-thesis',
  lugar: 'p. 2',
};
const MIT = { recurso: 'mit-6851-lec1', lugar: '§2.2, p. 2' };
const JAVASCRIPT = {
  recurso: '05-2020-wirfsbrock-eich-hopl4-javascript-first-20-years',
  lugar: 'p. 111',
};

const lamina: Lamina = {
  id: 'lam-tres-inmutabilidades',
  titulo: 'Tres cosas a las que se llama inmutable',
  pregunta: '¿Con cuál de las tres habría conservado Ana su 7?',
  omite: [
    'Las chinchetas son cosa del dibujo, y dicen qué no se puede cambiar. En la memoria no hay nada que se les parezca.',
    'Los números y el texto «3B» también son objetos aparte, y lo que hay en cada hueco es su dirección. Aquí van escritos dentro, porque no cambian nunca.',
    'Los objetos no llevan dibujadas sus cabeceras.',
    'Rust tiene su propia respuesta. Si la variable es la dueña de la lista, sin `mut` no se puede cambiar ni el nombre ni la lista.',
  ],
  fuentes: [FINAL, DATOS, TIPOS, OKASAKI, MIT, JAVASCRIPT],
  piezas: [
    {
      id: 'nombre',
      padre: null,
      nombre: 'Un nombre fijo',
      ingles: 'final',
      categoria: 'norma',
      queEs: 'Una variable `final` de Java. Se le da un valor una vez, y ya no se le puede dar otro.',
      porQue: 'Quien lee el programa sabe que ese nombre no cambia de objeto a mitad de la función.',
      cita: FINAL,
    },
    {
      id: 'lista',
      padre: null,
      nombre: 'La lista que señala',
      categoria: 'ilustracion',
      queEs: 'Un `ArrayList` corriente, con cinco notas. Se pueden cambiar, quitar y ordenar.',
      porQue: '`final` habla de la flecha. De lo que hay al final de la flecha no dice nada.',
    },
    {
      id: 'clase',
      padre: null,
      nombre: 'Un nombre que se puede mudar',
      categoria: 'ilustracion',
      queEs: 'Una variable de Python. Guarda la dirección de la tupla, y se le puede dar otra.',
      porQue: 'Si el objeto no cambia, para tener otra cosa hay que señalar a otro objeto.',
    },
    {
      id: 'objeto',
      padre: null,
      nombre: 'Un objeto que no cambia',
      categoria: 'ilustracion',
      queEs: 'Una tupla de Python con dos huecos. Lo que hay en ellos se decide al crearla.',
      porQue: 'Se puede dar a cualquiera sin miedo a que la cambie.',
      termino: 'inmutabilidad',
      cita: DATOS,
    },
    {
      id: 'dentro',
      padre: null,
      nombre: 'La lista de dentro',
      categoria: 'ilustracion',
      queEs: 'Una lista a la que señala uno de los huecos de la tupla.',
      porQue: 'La tupla guarda su dirección, y la dirección no cambia aunque la lista crezca.',
      sinElla: 'Con números y textos en los huecos, la tupla no cambiaría de ninguna manera.',
    },
    {
      id: 'version-vieja',
      padre: null,
      nombre: 'La versión de antes',
      categoria: 'ilustracion',
      queEs: 'Un nombre que sigue señalando al primer nodo de la lista tal como estaba.',
      porQue: 'Se puede seguir usando después del cambio.',
      cita: OKASAKI,
      termino: 'estructura-persistente',
    },
    {
      id: 'version-nueva',
      padre: null,
      nombre: 'La versión de ahora',
      categoria: 'ilustracion',
      queEs: 'Otro nombre, y los nodos que ha habido que hacer para el cambio.',
      porQue: 'Cambiar algo consiste en crear esta y no tocar la otra.',
      cita: OKASAKI,
    },
    {
      id: 'comun',
      padre: null,
      nombre: 'Lo que comparten',
      categoria: 'ilustracion',
      queEs: 'Los nodos a los que se llega desde los dos nombres.',
      porQue: 'Son iguales en las dos versiones, y nadie los va a cambiar.',
      sinElla: 'Cada versión sería una copia completa.',
      termino: 'comparticion-estructural',
    },
  ],
  relaciones: [
    { tipo: 'apunta', desde: 'nombre', hacia: 'lista', explicacion: 'Esta flecha no se puede mover.' },
    { tipo: 'apunta', desde: 'clase', hacia: 'objeto', explicacion: 'Esta sí, aunque la tupla no cambie.' },
    { tipo: 'apunta', desde: 'objeto', hacia: 'dentro', explicacion: 'Es fija, y la lista cambia igual.' },
    { tipo: 'apunta', desde: 'version-vieja', hacia: 'comun', explicacion: 'Por aquí se llega a los cinco.' },
    { tipo: 'apunta', desde: 'version-nueva', hacia: 'comun', explicacion: 'Y por aquí, a los mismos.' },
    {
      tipo: 'precede',
      desde: 'version-vieja',
      hacia: 'version-nueva',
      explicacion: 'Se hace a partir de ella.',
    },
  ],
  recorridos: [
    {
      id: 'ordenar-en-las-tres',
      titulo: 'Ordenar las notas en las tres',
      pasos: [
        {
          pieza: 'nombre',
          texto: 'Con el nombre fijo, la lista se ordena igual. Donde Ana tenía un 7 hay un 4.',
        },
        {
          pieza: 'objeto',
          texto: 'La tupla se queda como estaba, y la lista que lleva dentro se ordena. Otro 4 para Ana.',
        },
        {
          pieza: 'version-nueva',
          texto:
            'Aquí se hacen cinco nodos nuevos, ya en orden. Los de antes no se tocan, y en ellos Ana sigue teniendo un 7.',
        },
      ],
    },
    {
      id: 'otra-lista-para-el-nombre',
      titulo: 'Darle otra lista al nombre fijo',
      pasos: [
        {
          pieza: 'nombre',
          texto: 'Hay otra lista, la de junio, y en el programa se escribe `notas = junio`.',
        },
        { pieza: 'nombre', texto: 'El compilador lo rechaza, y el programa no llega a ponerse en marcha.' },
        {
          pieza: 'lista',
          texto:
            'Sin `final`, la flecha se va a la de junio. La otra lista sigue como estaba, y ya no la señala nadie.',
        },
      ],
    },
    {
      id: 'la-funcion-ordena',
      titulo: 'Que la ordene una función',
      pasos: [
        {
          pieza: 'lista',
          texto: '`mediana` recibe la dirección de la lista y la guarda en un nombre suyo, `n`.',
        },
        { pieza: 'lista', texto: 'La ordena por ese nombre, que lleva a la misma lista que el otro.' },
        {
          pieza: 'nombre',
          texto: 'La función termina y su `n` desaparece. Por `notas` se encuentra la lista ya ordenada.',
        },
      ],
    },
    {
      id: 'ordenar-una-copia',
      titulo: 'Ordenar una copia',
      pasos: [
        { pieza: 'lista', texto: 'Antes de ordenar, se hace otra lista con las mismas cinco notas.' },
        { pieza: 'lista', texto: 'Se ordena la copia, y a la de Ana no le pasa nada.' },
        { pieza: 'lista', texto: 'La mediana ya se sabe, y la copia sobra.' },
      ],
    },
    {
      id: 'sumar-desde-el-hueco',
      titulo: 'Escribir `clase[1] += [6]`',
      pasos: [
        { pieza: 'dentro', texto: 'Primero se alarga la lista, que lo admite, y entra un 6.' },
        {
          pieza: 'objeto',
          texto:
            'Después toca guardar la dirección de la lista en el hueco. La tupla no deja, y salta un error con el 6 ya puesto.',
        },
      ],
    },
    {
      id: 'ordenarla-por-fuera',
      titulo: 'Ordenarla sin pasar por la tupla',
      pasos: [
        {
          pieza: 'dentro',
          texto: 'La lista se hizo antes que la tupla, y la variable `notas` tiene todavía su dirección.',
        },
        {
          pieza: 'dentro',
          texto: '`notas.sort()` la ordena. La clase ha cambiado, y en esa línea ni se la nombra.',
        },
      ],
    },
    {
      id: 'notas-en-otra-tupla',
      titulo: 'Poner las notas en otra tupla',
      pasos: [
        {
          pieza: 'dentro',
          texto: 'Al crear la clase, se copian las notas en una tupla. Ahora están todas sujetas.',
        },
        { pieza: 'dentro', texto: '`clase[1].sort()` da un error, porque las tuplas no saben ordenarse.' },
      ],
    },
    {
      id: 'una-tupla-mas-larga',
      titulo: 'Añadirle algo a la tupla',
      pasos: [
        {
          pieza: 'objeto',
          texto: '`clase += (22,)` no da ningún error. Python hace otra tupla, con un hueco más.',
        },
        { pieza: 'objeto', texto: 'Es el nombre el que se muda. La tupla de antes no ha cambiado.' },
        {
          pieza: 'dentro',
          texto: 'La de antes se libera. La lista se queda, porque la nueva lleva su dirección.',
        },
      ],
    },
    {
      id: 'una-nota-mas',
      titulo: 'Añadir una nota',
      pasos: [
        {
          pieza: 'version-nueva',
          texto: 'Hay una sola versión, y los dos nombres señalan a su primer nodo.',
        },
        {
          pieza: 'version-nueva',
          texto: 'Para añadir un 6 se hace un nodo que lo lleva y que señala al de Ana.',
        },
        {
          pieza: 'version-nueva',
          texto: '`ahora` pasa a señalar al 6. Los otros cinco nodos son de las dos.',
        },
      ],
    },
    {
      id: 'corregir-la-tercera',
      titulo: 'Cambiar la nota de Eva',
      pasos: [
        {
          pieza: 'version-nueva',
          texto: 'Eva tenía un 9 y le han subido a un 10. En su nodo no se escribe, y se hace otro.',
        },
        {
          pieza: 'version-nueva',
          texto:
            'El 4 señala al nodo viejo, así que tampoco sirve. Y el 7 señala a ese 4. Hay que hacer otros dos.',
        },
        {
          pieza: 'version-nueva',
          texto: '`ahora` señala al 7 nuevo. El 5 y el 8, que van detrás de Eva, los usan las dos.',
        },
      ],
    },
    {
      id: 'deshacer',
      titulo: 'Deshacer el cambio',
      pasos: [
        {
          pieza: 'version-nueva',
          texto: '`ahora` vuelve a señalar al 7, y ya está. La versión de antes seguía entera.',
        },
        { pieza: 'version-nueva', texto: 'Al 6 no lo señala ningún nombre, y se libera.' },
      ],
    },
    {
      id: 'soltar-la-de-antes',
      titulo: 'Soltar la versión de antes',
      pasos: [
        {
          pieza: 'comun',
          texto: 'Ya no hay ningún `antes`. Al 7, al 4 y al 9 viejos no se llega desde ninguna parte.',
        },
        {
          pieza: 'comun',
          texto: 'Se liberan esos tres. El 5 y el 8 se quedan, porque se llega a ellos desde el 10.',
        },
      ],
    },
    {
      id: 'dos-siguientes',
      titulo: 'Dos versiones a partir de la misma',
      pasos: [
        { pieza: 'version-nueva', texto: 'De la lista de cinco sale una versión con un 6 delante.' },
        {
          pieza: 'version-nueva',
          texto: 'Y de la misma lista sale otra con un 10. Las dos señalan al nodo de Ana.',
        },
      ],
    },
    {
      id: 'dos-hilos-a-la-vez',
      titulo: 'Dos hilos a la vez',
      pasos: [
        {
          pieza: 'version-nueva',
          texto:
            'Dos hilos han leído `ahora` y parten de la misma lista. Uno le pone un 6 delante, y el otro, un 10.',
        },
        { pieza: 'version-nueva', texto: 'El primero guarda en `ahora` la dirección de su 6.' },
        {
          pieza: 'version-nueva',
          texto:
            'El segundo guarda la de su 10 encima. Al 6 ya no lo señala nadie, y se ha perdido una nota.',
        },
      ],
    },
    {
      id: 'mirar-antes-de-guardar',
      titulo: 'Mirar antes de guardar',
      pasos: [
        {
          pieza: 'version-nueva',
          texto:
            'Al segundo hilo le toca guardar, y mira si `ahora` sigue en el 7. El otro lo ha llevado a su 6.',
        },
        {
          pieza: 'version-nueva',
          texto:
            'Su 10 señala al 7 y no le vale. Hace otro que señala al 6, lo guarda, y están las dos notas.',
        },
      ],
    },
    {
      id: 'escribir-en-un-nodo',
      titulo: 'Escribir en un nodo que es de las dos',
      pasos: [
        { pieza: 'comun', texto: 'Si los nodos fuesen listas corrientes, nada impediría escribir en ellos.' },
        {
          pieza: 'version-nueva',
          texto: 'Alguien pone un 4 donde había un 7, y las dos versiones han cambiado a la vez.',
        },
      ],
    },
  ],
};

export default lamina;
