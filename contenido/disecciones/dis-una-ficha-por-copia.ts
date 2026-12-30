import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const VRIES = '15_lib_2020_de_vries_learnopengl_complete_book';

const texto = `glBindBuffer(GL_ARRAY_BUFFER, bosque);
glEnableVertexAttribArray(1);
glVertexAttribPointer(1, 4, GL_FLOAT, GL_FALSE, 16, nullptr);
glVertexAttribDivisor(1, 1);

glDrawElementsInstanced(GL_TRIANGLES, 384, GL_UNSIGNED_INT, nullptr, 10000);
`;

const diseccion: Diseccion = {
  id: 'dis-una-ficha-por-copia',
  titulo: 'Diez mil árboles en una llamada',
  pregunta: '¿Cómo sabe la GPU que cada árbol va en un sitio distinto?',
  gramatica: 'cpp',
  texto,
  seLee:
    'El atributo 1 sale del búfer del bosque, cuatro números cada 16 bytes, y pasa al siguiente con cada copia. Dibuja 384 índices, 10 000 veces.',
  tramos: {
    bufer: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 39 }],
    sitio: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 30 }],
    forma: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 62 }],
    'forma/cuantos': [{ linea: 3, columna: 26, lineaFinal: 3, columnaFinal: 37 }],
    'forma/crudo': [{ linea: 3, columna: 39, lineaFinal: 3, columnaFinal: 47 }],
    'forma/paso': [{ linea: 3, columna: 49, lineaFinal: 3, columnaFinal: 51 }],
    'forma/primero': [{ linea: 3, columna: 53, lineaFinal: 3, columnaFinal: 60 }],
    divisor: [{ linea: 4, columna: 1, lineaFinal: 4, columnaFinal: 29 }],
    'divisor/uno': [{ linea: 4, columna: 26, lineaFinal: 4, columnaFinal: 27 }],
    dibuja: [{ linea: 6, columna: 1, lineaFinal: 6, columnaFinal: 77 }],
    'dibuja/indices': [{ linea: 6, columna: 39, lineaFinal: 6, columnaFinal: 42 }],
    'dibuja/copias': [{ linea: 6, columna: 70, lineaFinal: 6, columnaFinal: 75 }],
  },
  piezas: [
    {
      id: 'bufer',
      padre: null,
      nombre: 'Lo propio de cada árbol',
      categoria: 'ilustracion',
      queEs:
        'Un búfer de la GPU con 10 000 fichas de 16 bytes, donde está cada árbol, cuánto gira y lo alto que es.',
      porQue: 'Se manda una vez. Mientras los árboles no se muevan, no hay que volver a tocarlo.',
      cifras: [{ nombre: 'Todas las fichas', valor: '160 000 bytes', categoria: 'ilustracion' }],
      sinElla: 'La GPU no sabría dónde poner cada copia.',
    },
    {
      id: 'sitio',
      padre: null,
      nombre: 'El atributo 1',
      categoria: 'norma',
      queEs: 'Enciende el segundo dato que recibe el sombreador. El 0 es la posición del vértice.',
      porQue: 'Apagado, el sombreador recibiría el mismo valor fijo en todas las copias.',
      sinElla: 'Los 10 000 árboles saldrían en el mismo sitio.',
    },
    {
      id: 'forma',
      padre: null,
      nombre: 'Cómo está puesto',
      categoria: 'norma',
      queEs: 'Dice de dónde sale el atributo 1, con qué tipo y cada cuántos bytes.',
      porQue: 'El búfer son bytes. La GPU no conoce la estructura `Copia` de C++.',
      sinElla: 'No habría manera de leer las fichas.',
    },
    {
      id: 'forma/cuantos',
      padre: 'forma',
      nombre: 'Cuatro números',
      categoria: 'norma',
      queEs: 'Dos para el sitio, uno para el giro y otro para el alto.',
      porQue: 'En el sombreador llegan juntos, como un `vec4`.',
      sinElla: 'Llegaría un solo número.',
    },
    {
      id: 'forma/crudo',
      padre: 'forma',
      nombre: 'Tal como están',
      categoria: 'norma',
      queEs: 'No se reparten entre 0 y 1.',
      porQue:
        'Eso se pide cuando los datos son enteros, como los colores de un byte. Con `GL_FLOAT` no hace nada.',
    },
    {
      id: 'forma/paso',
      padre: 'forma',
      nombre: 'De una ficha a la siguiente',
      categoria: 'norma',
      queEs: '16 bytes. En el programa es `sizeof(Copia)`.',
      porQue: 'Permite que en la ficha haya más cosas que no lee este atributo.',
      sinElla: 'No se sabría dónde empieza la segunda.',
    },
    {
      id: 'forma/primero',
      padre: 'forma',
      nombre: 'Dónde empieza la primera',
      categoria: 'norma',
      queEs: 'Al principio del búfer que se eligió en la primera línea.',
      porQue: 'Tiene tipo de puntero por historia. Con un búfer elegido, es una distancia en bytes.',
      sinElla: 'Habría que empezar siempre por el byte 0.',
    },
    {
      id: 'divisor',
      padre: null,
      nombre: 'Cada cuánto se cambia de ficha',
      categoria: 'norma',
      queEs: 'Un atributo avanza con cada vértice. Con esta línea, el 1 avanza con cada copia.',
      porQue: 'Es lo que distingue los datos del árbol de los de sus vértices.',
      sinElla: 'Cada vértice cogería la ficha de un árbol distinto.',
    },
    {
      id: 'divisor/uno',
      padre: 'divisor',
      nombre: 'Una ficha por copia',
      categoria: 'norma',
      queEs:
        'Con un 2, dos árboles seguidos usarían la misma. Con un 0 se vuelve a lo normal, una por vértice.',
      porQue: 'Aquí no hay dos árboles iguales.',
      sinElla: 'Se quedaría en 0.',
    },
    {
      id: 'dibuja',
      padre: null,
      nombre: 'Una llamada',
      categoria: 'norma',
      queEs: 'Dibuja la malla entera, luego otra vez y así 10 000 veces.',
      porQue: 'La CPU prepara una orden en lugar de 10 000.',
      sinElla: 'No se dibujaría nada.',
    },
    {
      id: 'dibuja/indices',
      padre: 'dibuja',
      nombre: 'Los índices de un árbol',
      categoria: 'ilustracion',
      queEs: '384, que son 128 triángulos.',
      porQue: 'La malla está una sola vez en la memoria.',
      sinElla: 'No se sabría dónde acaba una copia.',
    },
    {
      id: 'dibuja/copias',
      padre: 'dibuja',
      nombre: 'Las copias',
      categoria: 'ilustracion',
      queEs: 'Cuántas veces se repite.',
      porQue:
        'Si sobran las del final, basta con poner un número más pequeño. Por eso lo que no se ve se quita dejando juntas las fichas que quedan.',
      sinElla: 'Se dibujaría un solo árbol.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'bufer',
      hacia: 'forma',
      explicacion: 'La forma se refiere al búfer que esté elegido en ese momento.',
    },
    {
      tipo: 'necesita',
      desde: 'forma',
      hacia: 'bufer',
      explicacion: 'Sin un búfer elegido no hay de dónde leer.',
    },
    {
      tipo: 'describe',
      desde: 'forma',
      hacia: 'sitio',
      explicacion: 'Dice de dónde sale lo que recibe ese atributo.',
    },
    {
      tipo: 'controla',
      desde: 'divisor',
      hacia: 'sitio',
      explicacion: 'Hace que avance con las copias y no con los vértices.',
    },
    {
      tipo: 'controla',
      desde: 'divisor/uno',
      hacia: 'bufer',
      explicacion: 'Con cada copia nueva se pasa a la ficha siguiente.',
    },
    {
      tipo: 'describe',
      desde: 'forma/cuantos',
      hacia: 'bufer',
      explicacion: 'Cada ficha son estos cuatro números.',
    },
    { tipo: 'describe', desde: 'forma/crudo', hacia: 'forma/cuantos', explicacion: 'Llegan sin tocar.' },
    { tipo: 'describe', desde: 'forma/paso', hacia: 'bufer', explicacion: 'Las fichas van cada 16 bytes.' },
    {
      tipo: 'describe',
      desde: 'forma/primero',
      hacia: 'bufer',
      explicacion: 'La primera está al principio.',
    },
    {
      tipo: 'necesita',
      desde: 'dibuja',
      hacia: 'sitio',
      explicacion: 'El sombreador usa el atributo 1 para colocar cada copia.',
    },
    {
      tipo: 'necesita',
      desde: 'dibuja/copias',
      hacia: 'divisor',
      explicacion: 'Repetir la malla solo sirve si algo cambia de una vez a otra.',
    },
    { tipo: 'describe', desde: 'dibuja/indices', hacia: 'dibuja', explicacion: 'Lo que se repite.' },
  ],
  recorridos: [
    {
      id: 'el-arbol-siguiente',
      titulo: 'Qué pasa al llegar al segundo árbol',
      pasos: [
        {
          pieza: 'dibuja',
          texto: 'La GPU ha acabado los 384 índices del primero y vuelve a empezar la malla.',
        },
        { pieza: 'divisor', texto: 'Ha cambiado de copia, así que el atributo 1 avanza una ficha.' },
        { pieza: 'forma/paso', texto: 'La siguiente está 16 bytes más allá.' },
        {
          pieza: 'forma/cuantos',
          texto: 'Lee cuatro números, y los vértices de esta copia los reciben todos iguales.',
        },
        { pieza: 'dibuja/copias', texto: 'Así hasta que se han hecho 10 000.' },
      ],
    },
  ],
  fuentes: [{ recurso: VRIES, lugar: 'cap. 31, pp. 257–260' }],
};

export default diseccion;
