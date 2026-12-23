import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N3220 = '04-especificacion-2024-wg14-c23-n3220';
const DEFINICION = { recurso: N3220, lugar: '§3.5.3' };

const LINEAS = `comportamiento, al usar una construcción
no portable o errónea del programa o datos erróneos,
para el que este documento no impone requisitos
`;

const en = (linea: number, columna: number, columnaFinal: number) =>
  [{ linea, columna, lineaFinal: linea, columnaFinal }] as const;

const diseccion: Diseccion = {
  id: 'dis-definicion-de-indefinido',
  titulo: 'La definición, trozo a trozo',
  pregunta: '¿Qué dice la norma cuando dice que algo es indefinido?',
  gramatica: 'txt',
  texto: LINEAS,
  seLee:
    'Comportamiento, al usar una construcción no portable o errónea del programa o datos erróneos, para el que este documento no impone requisitos. La traducción es nuestra.',
  tramos: {
    usar: en(1, 17, 41),
    construccion: en(2, 1, 35),
    'construccion/no-portable': en(2, 1, 12),
    'construccion/erronea': en(2, 15, 22),
    datos: en(2, 38, 52),
    documento: en(3, 13, 27),
    requisitos: en(3, 28, 48),
  },
  piezas: [
    {
      id: 'usar',
      padre: null,
      nombre: 'Al usarla',
      categoria: 'norma',
      queEs: 'Casi siempre quiere decir que se ejecute.',
      porQue:
        'Una división entre 0 en una rama a la que no se llega nunca no estropea nada. Por eso el compilador no la puede tratar como un error al compilar. Hay excepciones, como una comilla sin cerrar.',
      sinElla: 'Bastaría con que estuviera escrita.',
      cita: DEFINICION,
    },
    {
      id: 'construccion',
      padre: null,
      nombre: 'La construcción',
      categoria: 'norma',
      queEs: 'Lo que el programa hace mal, o lo que hace a la manera de una sola máquina.',
      porQue: 'La norma mete los dos casos en el mismo saco.',
      cita: DEFINICION,
    },
    {
      id: 'construccion/no-portable',
      padre: 'construccion',
      nombre: 'No portable',
      categoria: 'norma',
      queEs: 'Algo que un sistema concreto sí define, y los demás no.',
      porQue:
        'Aquí caben las extensiones. Convertir un puntero a función en uno a datos no está en C, y hay sistemas que lo permiten y lo documentan.',
      cita: { recurso: N3220, lugar: 'anexo J.5.8' },
    },
    {
      id: 'construccion/erronea',
      padre: 'construccion',
      nombre: 'Errónea',
      categoria: 'norma',
      queEs: 'Un fallo del programa, como leer una variable que ya no existe.',
      porQue: 'Casi todos los casos de la lista son de estos.',
      cita: { recurso: N3220, lugar: 'anexo J.2' },
    },
    {
      id: 'datos',
      padre: null,
      nombre: 'Datos erróneos',
      categoria: 'norma',
      queEs: 'Un divisor que resulta ser 0, o un número demasiado grande.',
      porQue: 'La misma línea puede estar bien con unos datos y salirse con otros.',
      sinElla: 'Un programa sería indefinido o no lo sería, sin mirar qué se le da.',
      cita: DEFINICION,
    },
    {
      id: 'documento',
      padre: null,
      nombre: 'Este documento',
      categoria: 'norma',
      queEs: 'La norma de C.',
      porQue:
        'Otro documento puede decir lo que pasa. Con `-fwrapv`, el manual de GCC promete que la suma da la vuelta.',
      sinElla: 'No quedaría sitio para las opciones del compilador.',
      cita: { recurso: '06-2026-gcc-using-gnu-compiler-collection', lugar: '§3.18, «-fwrapv»' },
    },
    {
      id: 'requisitos',
      padre: null,
      nombre: 'No impone requisitos',
      categoria: 'norma',
      queEs: 'Ni sobre el resultado, ni sobre avisar, ni sobre pararse.',
      porQue: 'Quien compila puede olvidarse de ese caso y atender solo a los demás.',
      sinElla: 'Sería uno de los otros dos, no especificado o definido por la implementación.',
      termino: 'comportamiento-indefinido',
      cita: DEFINICION,
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'usar',
      hacia: 'construccion',
      explicacion: 'Solo cuenta si la ejecución pasa por ahí.',
    },
    {
      tipo: 'controla',
      desde: 'datos',
      hacia: 'requisitos',
      explicacion: 'Con unos datos hay requisitos, y con otros no.',
    },
    {
      tipo: 'describe',
      desde: 'documento',
      hacia: 'requisitos',
      explicacion: 'Los que faltan son los de la norma. El compilador puede ponerse los suyos.',
    },
    {
      tipo: 'describe',
      desde: 'construccion/no-portable',
      hacia: 'documento',
      explicacion: 'Fuera de la norma, un sistema puede haberla definido.',
    },
    {
      tipo: 'alimenta',
      desde: 'construccion/erronea',
      hacia: 'requisitos',
      explicacion: 'Un error al que se llega basta para quedarse sin requisitos.',
    },
  ],
  recorridos: [
    {
      id: 'lo-que-se-suele-saltar',
      titulo: 'Los trozos que se suelen pasar por alto',
      pasos: [
        { pieza: 'usar', texto: 'Hay que llegar a hacerlo.' },
        { pieza: 'datos', texto: 'Y puede que solo se haga con algunos datos.' },
        { pieza: 'construccion/no-portable', texto: 'No hace falta que sea un fallo.' },
        { pieza: 'documento', texto: 'Quien calla es la norma. El manual del compilador puede hablar.' },
        { pieza: 'requisitos', texto: 'Y si nadie ha dicho nada, cualquier cosa vale.' },
      ],
    },
  ],
  fuentes: [DEFINICION],
};

export default diseccion;
