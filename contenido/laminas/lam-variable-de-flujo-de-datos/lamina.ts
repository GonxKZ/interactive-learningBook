import type { Lamina } from '#dominio/anatomia/lamina.ts';

const VAN_ROY = '09-2009-van-roy-programming-paradigms-for-dummies';
const primitivas = { recurso: VAN_ROY, lugar: '§6.2, pp. 37 y 38' };

const lamina: Lamina = {
  id: 'lam-variable-de-flujo-de-datos',
  titulo: 'Una variable a la que se espera',
  pregunta: '¿Qué le pasa a quien lee una variable antes de que tenga valor?',
  omite: [
    'Solo hay una variable y tres hilos. En un programa hay muchas, y el que da valor a una suele estar esperando a otras.',
    'No se ve cómo se para y se despierta un hilo, que es cosa del sistema operativo.',
  ],
  fuentes: [primitivas],
  piezas: [
    {
      id: 'variable',
      padre: null,
      nombre: 'La variable',
      ingles: 'dataflow variable',
      categoria: 'ilustracion',
      queEs: 'Un sitio que empieza vacío y se llena una sola vez.',
      porQue: 'Como no cambia después, da igual cuándo se lea: quien la lee ve siempre lo mismo.',
      termino: 'variable-de-flujo-de-datos',
      cita: primitivas,
    },
    {
      id: 'hueco',
      padre: 'variable',
      nombre: 'El hueco del valor',
      categoria: 'ilustracion',
      queEs: 'Donde irá el 200. Hasta entonces no hay un 0 ni nada que se pueda confundir con un dato.',
      porQue: 'Con un 0 dentro, un hilo que llegara antes calcularía con él sin enterarse.',
    },
    {
      id: 'aviso',
      padre: 'variable',
      nombre: 'El aviso',
      ingles: 'event',
      categoria: 'ilustracion',
      queEs: 'Una señal que dice si ya hay valor. En Python es un `Event`.',
      porQue: 'Es lo que miran los que esperan. Se levanta una vez y no se vuelve a bajar.',
      sinElla: 'Un hilo tendría que mirar el hueco una y otra vez, gastando procesador.',
    },
    {
      id: 'quien-da',
      padre: null,
      nombre: 'Quien da el valor',
      ingles: 'producer',
      categoria: 'ilustracion',
      queEs: 'Un hilo que calcula el 200, lo deja en el hueco y levanta el aviso.',
      porQue: 'Primero el valor y después el aviso. Al revés, alguien podría leer un hueco vacío.',
      sinElla: 'Los que esperan no despertarían nunca.',
      cita: { recurso: VAN_ROY, lugar: '§6.2, p. 38, operación «Bind»' },
    },
    {
      id: 'quien-llega-antes',
      padre: null,
      nombre: 'Quien llega antes',
      categoria: 'ilustracion',
      queEs: 'Un hilo que ha leído la variable cuando aún estaba vacía. Está parado.',
      porQue: 'No puede seguir sin el dato, y mientras espera no gasta procesador. Sí conserva su pila.',
      cita: { recurso: VAN_ROY, lugar: '§6.2, p. 38, operación «Wait»' },
    },
    {
      id: 'quien-llega-despues',
      padre: null,
      nombre: 'Quien llega después',
      categoria: 'ilustracion',
      queEs: 'Un hilo que lee cuando ya hay valor. Lo coge y sigue sin pararse.',
      porQue: 'Para él es una variable corriente.',
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'quien-da', hacia: 'hueco', explicacion: 'El valor, una sola vez.' },
    { tipo: 'controla', desde: 'quien-da', hacia: 'aviso', explicacion: 'Lo levanta al terminar.' },
    {
      tipo: 'espera',
      desde: 'quien-llega-antes',
      hacia: 'aviso',
      explicacion: 'Se queda parado hasta que se levante.',
    },
    {
      tipo: 'alimenta',
      desde: 'hueco',
      hacia: 'quien-llega-antes',
      explicacion: 'El mismo valor que ve el otro, solo que más tarde.',
    },
    {
      tipo: 'alimenta',
      desde: 'hueco',
      hacia: 'quien-llega-despues',
      explicacion: 'El valor, en el momento.',
    },
    { tipo: 'protege', desde: 'aviso', hacia: 'hueco', explicacion: 'Nadie lee antes de tiempo.' },
  ],
  recorridos: [
    {
      id: 'un-valor-y-dos-lectores',
      titulo: 'Un valor, un lector impaciente y otro tardío',
      pasos: [
        { pieza: 'hueco', texto: 'La variable acaba de nacer. No hay nada dentro.' },
        { pieza: 'quien-llega-antes', texto: 'Un hilo la lee para sumar. No hay valor, y se para.' },
        { pieza: 'quien-da', texto: 'Otro termina su cuenta y deja un 200 en el hueco.' },
        { pieza: 'aviso', texto: 'Levanta el aviso, y el que esperaba despierta con el 200 en la mano.' },
        { pieza: 'quien-llega-despues', texto: 'El tercero llega ahora. Lee 200 y ni siquiera se detiene.' },
      ],
    },
  ],
};

export default lamina;
