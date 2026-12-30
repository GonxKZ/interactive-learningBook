import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const MOLLER = {
  recurso: '06-2026-moller-schwartzbach-static-program-analysis',
  lugar: '§5.4, pág. 63',
};

const LINEAS = `sale(mira)  = entra(vuelta) ∪ entra(fin)
entra(mira) = (sale(mira) \\ {%4})
              ∪ {i.cuenta, i.limite}
`;

/** Un tramo dentro de una línea, desde una columna hasta la que va detrás de la última. */
const en = (linea: number, columna: number, columnaFinal: number) =>
  ({ linea, columna, lineaFinal: linea, columnaFinal }) as const;

const diseccion: Diseccion = {
  id: 'dis-ecuacion-de-una-cabecera',
  titulo: 'La ecuación de la cabecera de un bucle',
  pregunta: '¿De dónde sale cada trozo de la ecuación de `para.1.mira`?',
  gramatica: 'txt',
  texto: LINEAS,
  seLee:
    'Lo vivo al salir de mira es lo vivo al entrar en vuelta junto con lo vivo al entrar en fin. Lo vivo al entrar en mira es lo vivo al salir, sin la cuenta de en medio, junto con la cuenta y el límite.',
  tramos: {
    sale: [en(1, 1, 41)],
    'sale/vuelta': [en(1, 15, 28)],
    'sale/junta': [en(1, 29, 30)],
    'sale/fin': [en(1, 31, 41)],
    entra: [en(2, 1, 34), en(3, 15, 37)],
    'entra/pasa': [en(2, 16, 26)],
    'entra/quita': [en(2, 27, 33)],
    'entra/lee': [en(3, 17, 37)],
  },
  piezas: [
    {
      id: 'sale',
      padre: null,
      nombre: 'Al salir',
      categoria: 'implementacion',
      queEs: 'Lo que hace falta conservar después de la última línea del bloque.',
      porQue: 'Desde aquí se puede ir a dos sitios, y no se sabe a cuál.',
      sinElla: 'La ecuación de abajo no tendría de qué partir.',
      cita: MOLLER,
    },
    {
      id: 'sale/vuelta',
      padre: 'sale',
      nombre: 'Lo que pide el cuerpo',
      categoria: 'implementacion',
      queEs: 'Las vivas al entrar en `para.1.vuelta`.',
      porQue: 'Es a donde se va si quedan números.',
      detalle: ['Depende a su vez de `entra(mira)`, porque el cuerpo vuelve a la cabecera.'],
    },
    {
      id: 'sale/junta',
      padre: 'sale',
      nombre: 'Juntar',
      ingles: 'join',
      categoria: 'implementacion',
      queEs: 'La unión. Se queda con las que estén en cualquiera de los dos.',
      porQue: 'Basta con que un camino lea la variable para que haya que guardarla.',
      sinElla:
        'Con la intersección solo quedaría `s`, y el cuerpo se encontraría sin la cuenta y sin el límite.',
    },
    {
      id: 'sale/fin',
      padre: 'sale',
      nombre: 'Lo que pide el final',
      categoria: 'implementacion',
      queEs: 'Las vivas al entrar en `para.1.fin`, que son `s` y ninguna más.',
      porQue: 'Es a donde se va cuando no quedan números.',
    },
    {
      id: 'entra',
      padre: null,
      nombre: 'Al entrar',
      categoria: 'implementacion',
      termino: 'variable-viva',
      queEs: 'Lo que tiene que haber guardado cuando se llega a la primera línea del bloque.',
      porQue: 'Es lo que leerán las ecuaciones de `entrada` y del cuerpo.',
      sinElla: 'No se sabría qué tienen que dejar listo los que saltan aquí.',
      cita: MOLLER,
    },
    {
      id: 'entra/pasa',
      padre: 'entra',
      nombre: 'Lo que solo pasa',
      categoria: 'implementacion',
      queEs: 'Lo que hace falta detrás y este bloque no toca.',
      porQue: '`s` está aquí. La cabecera no la lee, y tiene que seguir estando cuando acabe.',
    },
    {
      id: 'entra/quita',
      padre: 'entra',
      nombre: 'Lo que escribe',
      categoria: 'implementacion',
      queEs: '`%4`, el resultado de la comparación. Se quita.',
      porQue: 'Lo que hubiera antes en ella no lo va a leer nadie, porque aquí recibe otro valor.',
      sinElla: 'Una variable que se escribe en cada vuelta parecería viva antes de escribirla.',
    },
    {
      id: 'entra/lee',
      padre: 'entra',
      nombre: 'Lo que lee',
      categoria: 'implementacion',
      queEs: 'La cuenta y el límite, que son lo que compara.',
      porQue:
        'Se añaden al final, después de quitar. Si el bloque leyera una variable y luego la escribiera, tendría que quedarse.',
      sinElla: 'El límite no estaría vivo en ningún sitio, y su registro se podría usar para otra cosa.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'sale',
      hacia: 'entra/pasa',
      explicacion: 'Lo que sale de la primera ecuación entra en la segunda.',
    },
    {
      tipo: 'alimenta',
      desde: 'sale/vuelta',
      hacia: 'sale/junta',
      explicacion: 'Un lado.',
    },
    { tipo: 'alimenta', desde: 'sale/fin', hacia: 'sale/junta', explicacion: 'El otro.' },
    {
      tipo: 'precede',
      desde: 'entra/quita',
      hacia: 'entra/lee',
      explicacion: 'Primero se quita lo que se escribe y después se añade lo que se lee.',
    },
  ],
  recorridos: [
    {
      id: 'primera-vuelta',
      titulo: 'Con los conjuntos de la primera vuelta',
      pasos: [
        { pieza: 'sale/vuelta', texto: 'Al cuerpo ya le ha tocado. De momento pide `i.cuenta` y `s`.' },
        { pieza: 'sale/fin', texto: 'El final pide `s`.' },
        { pieza: 'sale/junta', texto: 'Juntas son `i.cuenta` y `s`.' },
        { pieza: 'entra/quita', texto: '`%4` no estaba. No hay nada que quitar.' },
        { pieza: 'entra/lee', texto: 'Se añade `i.limite`, y `i.cuenta` ya estaba. Quedan tres.' },
      ],
    },
  ],
  fuentes: [MOLLER],
};

export default diseccion;
