import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const texto = `layout(location = 0) in vec3 posicion;
layout(location = 1) in vec4 color;
uniform mat4 modelo, vista, proyeccion;
out vec4 tinte;
void main() {
    tinte = color;
    gl_Position = proyeccion * vista * modelo * vec4(posicion, 1);
}
`;

const diseccion: Diseccion = {
  id: 'dis-sombreador-de-vertices',
  titulo: 'Un programa que se ejecuta una vez por vértice',
  pregunta: '¿De dónde sale cada dato y a dónde va?',
  gramatica: 'cpp',
  texto: texto,
  seLee:
    'Para cada vértice, coge su posición y su color. Pasa el color como está. Pon la posición en el mundo, mírala desde la cámara, aplícale la perspectiva y deja el resultado para quien recorta.',
  tramos: {
    entra: [
      { linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 39 },
      { linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 36 },
    ],
    'entra/lugar': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 21 }],
    'entra/tipo': [{ linea: 1, columna: 22, lineaFinal: 1, columnaFinal: 38 }],
    uniforme: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 40 }],
    sale: [{ linea: 4, columna: 1, lineaFinal: 4, columnaFinal: 16 }],
    copia: [{ linea: 6, columna: 5, lineaFinal: 6, columnaFinal: 19 }],
    sitio: [{ linea: 7, columna: 5, lineaFinal: 7, columnaFinal: 67 }],
    'sitio/destino': [{ linea: 7, columna: 5, lineaFinal: 7, columnaFinal: 16 }],
    'sitio/matrices': [{ linea: 7, columna: 19, lineaFinal: 7, columnaFinal: 46 }],
    'sitio/cuatro': [{ linea: 7, columna: 49, lineaFinal: 7, columnaFinal: 66 }],
  },
  piezas: [
    {
      id: 'entra',
      padre: null,
      nombre: 'Lo que llega del búfer',
      categoria: 'norma',
      queEs: 'Los datos del vértice que toca. Hay uno por cada atributo que se ha descrito fuera.',
      porQue: 'El programa no va a buscarlos. Cuando empieza ya los tiene puestos.',
      sinElla: 'Todas las ejecuciones harían lo mismo, porque nada distinguiría un vértice de otro.',
      cita: { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 6, p. 48' },
    },
    {
      id: 'entra/lugar',
      padre: 'entra',
      nombre: '`layout(location = 0)`',
      categoria: 'norma',
      queEs:
        'El número del atributo. Es el mismo que se dio al describir los bytes con `glVertexAttribPointer`.',
      porQue: 'Une las dos descripciones, la de fuera y la de dentro.',
      sinElla: 'El enlazador repartiría los números por su cuenta, y habría que preguntárselos.',
      cita: { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 6, p. 48' },
    },
    {
      id: 'entra/tipo',
      padre: 'entra',
      nombre: '`in vec3 posicion`',
      categoria: 'norma',
      queEs: 'Tres números con decimales que solo se pueden leer.',
      porQue:
        'En el búfer había tres `float`. El color son cuatro bytes y aquí llega como cuatro decimales de 0 a 1.',
      sinElla: 'No habría dónde poner el vértice.',
      cita: { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 6, p. 48' },
    },
    {
      id: 'uniforme',
      padre: null,
      nombre: 'Lo que es igual para todos',
      categoria: 'norma',
      queEs: 'Tres matrices de cuatro por cuatro que el programa de la CPU deja puestas antes de dibujar.',
      porQue:
        'Cambian de una llamada a otra y no de un vértice a otro. Guardarlas en cada vértice sería repetir 192 bytes.',
      sinElla: 'El objeto se quedaría siempre en el mismo sitio.',
      cita: { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 9, pp. 87 y 88' },
    },
    {
      id: 'sale',
      padre: null,
      nombre: 'Lo que se manda al fragmento',
      categoria: 'norma',
      queEs:
        'Un valor por vértice. El rasterizador mezcla los de los tres vértices, y cada fragmento recibe su mezcla con el mismo nombre.',
      porQue: 'Es la única manera de que algo del vértice llegue hasta los píxeles.',
      sinElla: 'El triángulo tendría un color liso.',
      cita: { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 6, pp. 49 y 50' },
    },
    {
      id: 'copia',
      padre: null,
      nombre: '`tinte = color`',
      categoria: 'ilustracion',
      queEs: 'Pasa el color sin tocarlo.',
      porQue: 'El sombreador de fragmentos no puede leer los atributos del vértice.',
      sinElla: '`tinte` se quedaría sin valor, y el color de los píxeles podría ser cualquiera.',
    },
    {
      id: 'sitio',
      padre: null,
      nombre: 'Dónde cae el vértice',
      categoria: 'ilustracion',
      queEs: 'La línea que lleva el punto desde el objeto hasta el espacio de recorte.',
      porQue: 'Todo sombreador de vértices tiene que decirlo. Lo demás es opcional.',
      sinElla: 'El rasterizador no sabría qué píxeles buscar.',
      cita: { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 9, p. 87' },
    },
    {
      id: 'sitio/destino',
      padre: 'sitio',
      nombre: '`gl_Position`',
      categoria: 'norma',
      queEs: 'Una variable que ya existe, con cuatro números. De ella lee la etapa que recorta.',
      porQue: 'La siguiente etapa es un circuito, y tiene que saber dónde mirar.',
      sinElla: 'No se dibujaría nada de provecho.',
      cita: { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 9, p. 84' },
    },
    {
      id: 'sitio/matrices',
      padre: 'sitio',
      nombre: 'Tres matrices en fila',
      categoria: 'norma',
      queEs:
        'Se aplican de derecha a izquierda. Primero la que pone el objeto en el mundo, luego la que lo mira desde la cámara y al final la de la perspectiva.',
      porQue:
        'Cada una la sabe alguien distinto. La del objeto, quien lo mueve; las otras dos, la cámara. Si se multiplican antes en la CPU, cada vértice cuesta una sola multiplicación.',
      casos: [
        {
          cuando: 'Se escriben al revés',
          pasa: 'El vértice acaba en cualquier parte, porque se le aplica la perspectiva antes de ponerlo en su sitio.',
        },
      ],
      sinElla: 'Se verían las coordenadas del objeto tal cual, como si la pantalla fuera de −1 a 1.',
      cita: { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 9, p. 87' },
    },
    {
      id: 'sitio/cuatro',
      padre: 'sitio',
      nombre: '`vec4(posicion, 1)`',
      categoria: 'norma',
      queEs: 'La posición con un cuarto número, un 1.',
      porQue:
        'Con el 1, la cuarta columna de la matriz se suma entera, y ahí está el desplazamiento. Con un 0 no se movería.',
      casos: [
        {
          cuando: 'Lo que se transforma es una dirección, y no un punto',
          pasa: 'Se pone un 0, porque mover una dirección no la cambia.',
        },
      ],
      sinElla: 'Un `vec3` no se puede multiplicar por una matriz de cuatro por cuatro, y no compilaría.',
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'entra', hacia: 'sitio', explicacion: 'La posición es lo que se mueve.' },
    { tipo: 'alimenta', desde: 'entra', hacia: 'copia', explicacion: 'El color es lo que se copia.' },
    {
      tipo: 'alimenta',
      desde: 'uniforme',
      hacia: 'sitio/matrices',
      explicacion: 'Las tres matrices, iguales para todos los vértices.',
    },
    {
      tipo: 'alimenta',
      desde: 'copia',
      hacia: 'sale',
      explicacion: 'Lo que se escribe aquí es lo que se mezcla después.',
    },
    {
      tipo: 'necesita',
      desde: 'sitio/cuatro',
      hacia: 'sitio/matrices',
      explicacion: 'El 1 hace que la matriz también desplace.',
    },
    {
      tipo: 'necesita',
      desde: 'sitio/destino',
      hacia: 'sitio',
      explicacion: 'Es donde se deja el resultado.',
    },
    {
      tipo: 'describe',
      desde: 'entra/lugar',
      hacia: 'entra/tipo',
      explicacion: 'Dice de qué atributo sale este valor.',
    },
  ],
  recorridos: [
    {
      id: 'el-camino-de-la-posicion',
      titulo: 'La posición, del búfer a la pantalla',
      pasos: [
        { pieza: 'entra/lugar', texto: 'El atributo 0, tres `float` del búfer.' },
        { pieza: 'sitio/cuatro', texto: 'Se le añade un 1.' },
        { pieza: 'sitio/matrices', texto: 'Tres productos, de derecha a izquierda.' },
        { pieza: 'sitio/destino', texto: 'Queda en el espacio de recorte.' },
      ],
    },
    {
      id: 'el-camino-del-color',
      titulo: 'El color, del búfer al píxel',
      pasos: [
        { pieza: 'entra', texto: 'El atributo 1, cuatro bytes que llegan como decimales.' },
        { pieza: 'copia', texto: 'Se copia sin más.' },
        { pieza: 'sale', texto: 'El rasterizador mezcla los tres, y cada píxel recibe el suyo.' },
      ],
    },
  ],
  fuentes: [{ recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'caps. 5, 6 y 9' }],
};

export default diseccion;
