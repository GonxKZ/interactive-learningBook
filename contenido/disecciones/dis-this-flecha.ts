import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `template <typename T>
struct Hija : Base<T> {
    void saludar() { this->avisar(); }
};
`;

const diseccion: Diseccion = {
  id: 'dis-this-flecha',
  titulo: 'Una flecha para mirar en la base',
  pregunta: '¿Qué cambia por escribir `this->` delante?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Hija de T hereda de Base de T. Saludar llama al método avisar del propio objeto, que está en la base.',
  tramos: {
    hueco: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 21 }],
    base: [{ linea: 2, columna: 15, lineaFinal: 2, columnaFinal: 22 }],
    metodo: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 19 }],
    llamada: [{ linea: 3, columna: 22, lineaFinal: 3, columnaFinal: 36 }],
    'llamada/this': [{ linea: 3, columna: 22, lineaFinal: 3, columnaFinal: 28 }],
    'llamada/nombre': [{ linea: 3, columna: 28, lineaFinal: 3, columnaFinal: 34 }],
  },
  piezas: [
    {
      id: 'hueco',
      padre: null,
      nombre: '`typename T`',
      categoria: 'norma',
      queEs: 'El hueco.',
      porQue: 'La clase base cambia con él.',
      sinElla: 'Se sabría cuál es la base al leer `Hija`, y no haría falta la flecha.',
      termino: 'parametro-de-plantilla',
    },
    {
      id: 'base',
      padre: null,
      nombre: '`Base<T>`',
      categoria: 'norma',
      queEs: 'La clase de la que hereda.',
      porQue: 'Depende de `T`. Para algún tipo puede haber una `Base` escrita aparte, con otros métodos.',
      sinElla: '`avisar` no estaría en el objeto.',
      termino: 'clase-base',
      cita: { recurso: N4950, lugar: '§13.8.3.2, párr. 3' },
    },
    {
      id: 'metodo',
      padre: null,
      nombre: '`void saludar()`',
      categoria: 'norma',
      queEs: 'El método que llama.',
      porQue: 'Se lee antes de saber qué es `T`, y solo se rellena si alguien lo usa.',
      termino: 'metodo',
    },
    {
      id: 'llamada',
      padre: null,
      nombre: '`this->avisar()`',
      categoria: 'norma',
      queEs: 'Una llamada a un método del propio objeto.',
      porQue: 'Hace lo mismo que `avisar()` en una clase corriente.',
    },
    {
      id: 'llamada/this',
      padre: 'llamada',
      nombre: '`this->`',
      categoria: 'norma',
      queEs: 'El objeto en el que se ha llamado a `saludar`.',
      porQue:
        'Su tipo es `Hija<T>`, que depende de `T`, y por eso lo que venga detrás se busca al rellenar la plantilla.',
      sinElla: 'Se buscaría al leerla, y sin mirar en `Base<T>`.',
      termino: 'puntero-this',
      cita: { recurso: N4950, lugar: '§13.8.3.3, párr. 2' },
    },
    {
      id: 'llamada/nombre',
      padre: 'llamada',
      nombre: '`avisar`',
      categoria: 'norma',
      queEs: 'El método que se busca.',
      porQue: 'Se encuentra en la base cuando ya se sabe cuál es.',
      termino: 'nombre-dependiente',
      cita: { recurso: N4950, lugar: '§13.8.3.2, párr. 5.4' },
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'hueco',
      hacia: 'base',
      explicacion: 'Dice de cuál de todas las bases se trata.',
    },
    { tipo: 'necesita', desde: 'llamada/nombre', hacia: 'base', explicacion: 'Está declarado allí.' },
    {
      tipo: 'controla',
      desde: 'llamada/this',
      hacia: 'llamada/nombre',
      explicacion: 'Deja la búsqueda para cuando se conozca `T`.',
    },
    { tipo: 'describe', desde: 'metodo', hacia: 'llamada', explicacion: 'La llamada es su cuerpo.' },
  ],
  recorridos: [
    {
      id: 'al-leer',
      titulo: 'Al leer la plantilla',
      pasos: [
        { pieza: 'hueco', texto: 'No se sabe qué es `T`.' },
        { pieza: 'base', texto: 'Así que tampoco qué hay en la base.' },
        { pieza: 'llamada/this', texto: 'La flecha dice que se busque en el objeto.' },
        { pieza: 'llamada/nombre', texto: 'Y la búsqueda se deja para después.' },
      ],
    },
    {
      id: 'al-rellenar',
      titulo: 'Al rellenarla con `int`',
      pasos: [
        { pieza: 'hueco', texto: '`T` es `int`.' },
        { pieza: 'base', texto: 'La base es `Base<int>`, y ya se puede mirar.' },
        { pieza: 'llamada/nombre', texto: '`avisar` está ahí.' },
        { pieza: 'llamada', texto: 'Y se llama.' },
      ],
    },
  ],
  fuentes: [
    { recurso: N4950, lugar: '§13.8.3.2, párrs. 3 y 5' },
    { recurso: N4950, lugar: '§13.8.3.3, párr. 2' },
  ],
};

export default diseccion;
