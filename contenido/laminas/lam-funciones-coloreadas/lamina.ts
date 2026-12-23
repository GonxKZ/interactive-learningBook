import type { Lamina } from '#dominio/anatomia/lamina.ts';

const PEP = { recurso: '09-2015-pep-0492-coroutines-async-await', lugar: '«Await Expression»' };
const LOOM = {
  recurso: '09-2020-pressler-state-of-loom-part1',
  lugar: '«Propping Threads Up by Missing Their Point»',
};

const lamina: Lamina = {
  id: 'lam-funciones-coloreadas',
  titulo: 'Hasta dónde llega un `async`',
  pregunta: 'Una función del fondo pasa a esperar a la red. ¿Cuáles de las demás hay que cambiar?',
  omite: [
    'Es una tienda inventada con siete funciones. En un programa de verdad hay cientos por el camino.',
    'Se puede escapar mandando la función a otro hilo, y tiene su propio precio. Está en el capítulo.',
  ],
  fuentes: [PEP, LOOM],
  piezas: [
    {
      id: 'bucle',
      padre: null,
      nombre: 'El bucle de eventos',
      ingles: 'event loop',
      categoria: 'ilustracion',
      queEs: 'Quien hace seguir a las que se paran.',
      porQue: 'Cualquier cadena de `await` tiene que acabar en él.',
      termino: 'bucle-de-eventos',
    },
    {
      id: 'pagina',
      padre: null,
      nombre: '`pagina`',
      categoria: 'ilustracion',
      queEs: 'Escribe la página de la compra. Llama a `total`.',
      porQue: 'Cambia porque `total` ha cambiado, aunque ella no toque la red.',
    },
    {
      id: 'total',
      padre: null,
      nombre: '`total`',
      categoria: 'ilustracion',
      queEs: 'Suma los precios de una lista.',
      porQue: 'Tiene que poder pararse mientras `precio` espera, así que pasa a ser `async`.',
      sinElla: 'Con `total` corriente, la suma recibiría corutinas en lugar de números.',
      cita: PEP,
    },
    {
      id: 'precio',
      padre: null,
      nombre: '`precio`',
      categoria: 'ilustracion',
      queEs: 'Antes miraba una tabla y ahora pregunta a otro servidor.',
      porQue: 'Es la única que tenía que cambiar. Las demás cambian por ella.',
    },
    {
      id: 'iva',
      padre: null,
      nombre: '`iva`',
      categoria: 'ilustracion',
      queEs: 'Multiplica un número. La llaman `total` y el informe.',
      porQue: 'No espera nada, y una corriente se puede llamar desde cualquiera de las dos clases.',
      sinElla: 'Cada una tendría que hacer la cuenta por su lado.',
    },
    {
      id: 'informe',
      padre: null,
      nombre: '`informe`',
      categoria: 'ilustracion',
      queEs: 'Un programa aparte, de noche, que también usa `total` y no tiene bucle.',
      porQue: 'Puede seguir siendo corriente si arranca un bucle con `asyncio.run` y espera a que acabe.',
    },
    {
      id: 'sorted',
      padre: null,
      nombre: '`sorted`',
      categoria: 'implementacion',
      queEs: 'Ordena la lista por precio con la función que se le da.',
      porQue: 'No es nuestra y no sabe esperar. Hay que pedir los precios antes y dárselos ya hechos.',
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'bucle', hacia: 'pagina', explicacion: 'La pone en marcha y la hace seguir.' },
    { tipo: 'espera', desde: 'pagina', hacia: 'total', explicacion: 'Con `await`. Las dos son `async`.' },
    { tipo: 'espera', desde: 'total', hacia: 'precio', explicacion: 'Con `await`. Aquí empezó el cambio.' },
    { tipo: 'necesita', desde: 'total', hacia: 'iva', explicacion: 'Una llamada corriente, que no cambia.' },
    {
      tipo: 'necesita',
      desde: 'informe',
      hacia: 'total',
      explicacion: 'Con `asyncio.run`, porque no es `async`.',
    },
    { tipo: 'necesita', desde: 'informe', hacia: 'iva', explicacion: 'Una llamada corriente.' },
    {
      tipo: 'compite',
      desde: 'sorted',
      hacia: 'precio',
      explicacion: 'Recibiría corutinas, y no se pueden comparar.',
    },
  ],
  recorridos: [
    {
      id: 'el-cambio',
      titulo: 'Cómo sube el cambio',
      pasos: [
        { pieza: 'precio', texto: 'Pasa a esperar a la red y se declara `async`.' },
        { pieza: 'total', texto: 'La usa, así que necesita `await`, y para eso tiene que ser `async`.' },
        { pieza: 'pagina', texto: 'Usa `total`, y le pasa lo mismo.' },
        { pieza: 'bucle', texto: 'Aquí se acaba. El bucle ya sabía esperar.' },
        { pieza: 'informe', texto: 'No está debajo del bucle. Pone en marcha uno y se queda como estaba.' },
        { pieza: 'iva', texto: 'No espera a nadie y no se entera de nada.' },
        { pieza: 'sorted', texto: 'No se puede cambiar. Hay que rodearla.' },
      ],
    },
  ],
};

export default lamina;
