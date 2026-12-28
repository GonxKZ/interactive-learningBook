import type { Lamina } from '#dominio/anatomia/lamina.ts';

const VAN_ROY = '09-2009-van-roy-programming-paradigms-for-dummies';
const primitivas = { recurso: VAN_ROY, lugar: '§6.2, pp. 37 y 38' };
const AVISAR = '03-libro-2023-ostep-30-threads-cv';
const BLOQUEOS = '03-libro-2023-ostep-32-threads-bugs';

const lamina: Lamina = {
  id: 'lam-variable-de-flujo-de-datos',
  titulo: 'Una variable a la que se espera',
  pregunta: '¿Qué le pasa a quien lee una variable antes de que tenga valor?',
  omite: [
    'En el programa del capítulo cada hilo es una sola línea. Aquí está partida en una por lectura, para que se vea en cuál se para.',
    'No se ve cómo duerme el sistema a un hilo ni cómo lo despierta.',
  ],
  fuentes: [primitivas, { recurso: AVISAR, lugar: 'pp. 1 y 2' }, { recurso: BLOQUEOS, lugar: 'p. 7' }],
  piezas: [
    {
      id: 'variable',
      padre: null,
      nombre: 'La variable `base`',
      ingles: 'dataflow variable',
      categoria: 'ilustracion',
      queEs: 'Un sitio con nombre que empieza vacío y se llena una sola vez.',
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
      id: 'hilo-suma',
      padre: null,
      nombre: 'El hilo que suma',
      categoria: 'ilustracion',
      queEs: 'Lee `base` y después `impuesto`, y deja la suma en `total`.',
      porQue:
        'Si lee una que está vacía se para, y mientras espera no gasta procesador. Sí conserva su pila.',
      termino: 'hilo',
      capitulo: 'hilos',
      cita: { recurso: VAN_ROY, lugar: '§6.2, p. 38, operación «Wait»' },
    },
    {
      id: 'espera',
      padre: null,
      nombre: 'A quién espera cada uno',
      categoria: 'ilustracion',
      queEs: 'Un cordel de cada hilo parado a la bandera que tiene que subir para que siga.',
      porQue: 'Si siguiéndolos se vuelve al principio, ninguno de los que están en la vuelta puede avanzar.',
      termino: 'interbloqueo',
      capitulo: 'patologias-concurrentes',
      cita: { recurso: BLOQUEOS, lugar: 'p. 7' },
    },
    {
      id: 'aviso',
      padre: 'variable',
      nombre: 'La bandera',
      ingles: 'event',
      categoria: 'ilustracion',
      queEs: 'Dice si ya hay valor. En Python es un `Event`.',
      porQue: 'Es lo que miran los que esperan. Se levanta una vez y no se vuelve a bajar.',
      sinElla: 'Un hilo tendría que mirar el hueco una y otra vez, gastando procesador.',
      capitulo: 'esperar-y-avisar',
      cita: { recurso: AVISAR, lugar: 'pp. 1 y 2' },
    },
    {
      id: 'hilo-base',
      padre: null,
      nombre: 'El hilo que da el valor',
      ingles: 'producer',
      categoria: 'ilustracion',
      queEs: 'No espera a nadie. Deja el 200 en el hueco y sube la bandera.',
      porQue: 'Primero el valor y después la bandera. Al revés, alguien podría leer un hueco vacío.',
      sinElla: 'Los que esperan no despertarían nunca.',
      cita: { recurso: VAN_ROY, lugar: '§6.2, p. 38, operación «Bind»' },
    },
    {
      id: 'turno',
      padre: 'variable',
      nombre: 'El turno para dar el valor',
      ingles: 'lock',
      categoria: 'ilustracion',
      queEs: 'Una ficha que coge quien va a dar el valor. En Python es un `Lock`.',
      porQue: 'Mirar si ya hay valor y ponerlo son dos pasos, y entre los dos no puede colarse otro.',
      termino: 'mutex',
      capitulo: 'exclusion-mutua',
    },
    {
      id: 'hilo-impuesto',
      padre: null,
      nombre: 'El hilo del impuesto',
      categoria: 'ilustracion',
      queEs: 'Espera a `base`, calcula el 21 % y da valor a `impuesto`.',
      porQue: 'Para `suma` es quien da un valor, y para `base`, uno de los que lo leen.',
    },
    {
      id: 'variable-impuesto',
      padre: null,
      nombre: 'La variable `impuesto`',
      categoria: 'ilustracion',
      queEs: 'Guarda lo que hace falta a mitad de camino.',
      porQue: 'No sabe cuántos quedan por leerla, así que conserva su valor mientras alguien pueda.',
      capitulo: 'recolectar-basura',
    },
    {
      id: 'variable-total',
      padre: null,
      nombre: 'La variable `total`',
      categoria: 'ilustracion',
      queEs: 'La última que se llena. Es la que quería quien llamó.',
      porQue: 'Se puede entregar antes de que tenga valor, y quien la reciba esperará si la lee pronto.',
      termino: 'futuro',
      capitulo: 'asincronia',
    },
    {
      id: 'principal',
      padre: null,
      nombre: 'El programa principal',
      categoria: 'ilustracion',
      queEs: 'Arranca los tres hilos, lee `total` y lo imprime.',
      porQue: 'Espera al dato y no a que acaben los hilos.',
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'hilo-base', hacia: 'hueco', explicacion: 'El 200, una sola vez.' },
    { tipo: 'controla', desde: 'hilo-base', hacia: 'aviso', explicacion: 'La sube al terminar.' },
    { tipo: 'alimenta', desde: 'hueco', hacia: 'hilo-impuesto', explicacion: 'El 200.' },
    { tipo: 'alimenta', desde: 'hueco', hacia: 'hilo-suma', explicacion: 'El mismo 200, antes o después.' },
    {
      tipo: 'espera',
      desde: 'hilo-suma',
      hacia: 'aviso',
      explicacion: 'Se queda parado hasta que suba.',
    },
    { tipo: 'espera', desde: 'hilo-impuesto', hacia: 'aviso', explicacion: 'Igual que `suma`.' },
    {
      tipo: 'describe',
      desde: 'espera',
      hacia: 'hilo-suma',
      explicacion: 'Dice qué bandera tiene que subir para que siga.',
    },
    { tipo: 'protege', desde: 'aviso', hacia: 'hueco', explicacion: 'Nadie lee antes de tiempo.' },
    { tipo: 'protege', desde: 'turno', hacia: 'hueco', explicacion: 'Solo escribe uno.' },
    { tipo: 'alimenta', desde: 'hilo-impuesto', hacia: 'variable-impuesto', explicacion: 'El 42.' },
    { tipo: 'alimenta', desde: 'variable-impuesto', hacia: 'hilo-suma', explicacion: 'El 42.' },
    { tipo: 'alimenta', desde: 'hilo-suma', hacia: 'variable-total', explicacion: 'El 242.' },
    { tipo: 'alimenta', desde: 'variable-total', hacia: 'principal', explicacion: 'El 242.' },
  ],
  recorridos: [
    {
      id: 'suma-la-primera',
      titulo: 'La suma llega antes que los datos',
      pasos: [
        {
          pieza: 'hilo-suma',
          texto: 'Arranca `suma` y lee `base`. No tiene valor, así que se para en esa línea.',
        },
        { pieza: 'hilo-impuesto', texto: 'Arranca `impuesto`, lee `base` y se para también. Ya son dos.' },
        { pieza: 'principal', texto: 'El programa principal arranca `base` y pide `total`. Tampoco está.' },
        {
          pieza: 'hueco',
          texto: '`base` deja un 200 en el hueco. Los que esperan todavía no se han enterado.',
        },
        { pieza: 'aviso', texto: 'Sube la bandera. Despiertan los dos, y cada uno se lleva un 200.' },
        { pieza: 'hilo-suma', texto: '`suma` pide ahora el impuesto, que no está hecho. Se para otra vez.' },
        { pieza: 'hilo-impuesto', texto: '200 × 21 entre 100 son 42. `impuesto` lo da, y `suma` despierta.' },
        { pieza: 'variable-total', texto: '200 + 42 = 242. Es lo que `suma` deja en `total`.' },
        { pieza: 'principal', texto: 'Despierta el programa principal e imprime 242.' },
      ],
    },
    {
      id: 'suma-la-ultima',
      titulo: 'La suma llega cuando ya está todo',
      pasos: [
        {
          pieza: 'hilo-base',
          texto: 'Esta vez arranca antes `base`. Da su 200, y no hay nadie esperándolo.',
        },
        {
          pieza: 'hilo-impuesto',
          texto: '`impuesto` ve la bandera arriba y coge el 200 sin pararse. Da 42.',
        },
        {
          pieza: 'hilo-suma',
          texto: '`suma` encuentra los dos valores puestos. Da 242 y no ha esperado ni una vez.',
        },
        { pieza: 'principal', texto: 'Sale 242, igual que antes.' },
      ],
    },
    {
      id: 'con-un-cero',
      titulo: 'Con un 0 en cada hueco, y sin esperar',
      pasos: [
        { pieza: 'hueco', texto: 'Quita la bandera y pon un 0 en el hueco. Es una variable corriente.' },
        {
          pieza: 'hilo-suma',
          texto: '`suma` llega la primera, lee 0 y 0, y da un 0. Nada le ha dicho que era pronto.',
        },
        { pieza: 'hilo-impuesto', texto: '`impuesto` también lee un 0, y su 21 % es 0.' },
        { pieza: 'principal', texto: 'El programa imprime 0, sin ningún error.' },
        { pieza: 'hilo-base', texto: 'Ahora llega el 200, y ya no lo va a leer nadie.' },
      ],
    },
    {
      id: 'mirar-sin-parar',
      titulo: 'Sin bandera, mirando una y otra vez',
      pasos: [
        {
          pieza: 'variable',
          texto: 'Quita la bandera y deja el hueco vacío. Para saber si hay valor hay que mirarlo.',
        },
        {
          pieza: 'hilo-suma',
          texto: '`suma` mira, no hay nada y vuelve a mirar. Tiene un procesador ocupado en eso.',
        },
        {
          pieza: 'hueco',
          texto: 'Cuando llega el 200 lo ve. Todo lo que ha mirado antes no ha servido de nada.',
        },
      ],
    },
    {
      id: 'la-bandera-antes',
      titulo: 'La bandera sube antes que el valor',
      pasos: [
        { pieza: 'aviso', texto: 'Suponte que `base` sube la bandera y deja el valor un poco después.' },
        {
          pieza: 'hilo-impuesto',
          texto: '`impuesto` despierta enseguida, mira el hueco y no hay nada. Falla.',
        },
        {
          pieza: 'hilo-suma',
          texto: '`suma` tarda más en despertar y sí ve el 200. Ahora espera a un impuesto que no llegará.',
        },
      ],
    },
    {
      id: 'dos-valores',
      titulo: 'Dos hilos quieren dar valor a la misma',
      pasos: [
        {
          pieza: 'hilo-base',
          texto:
            '`base` va a dar 200 y el programa principal, 300. Solo hay una ficha, y la ha cogido `base`.',
        },
        {
          pieza: 'hueco',
          texto: 'Con la ficha en la mano ve la bandera abajo. Deja su 200, la sube y devuelve la ficha.',
        },
        {
          pieza: 'principal',
          texto: 'Ahora la coge el programa principal, ve la bandera arriba y no escribe. Recibe un error.',
        },
      ],
    },
    {
      id: 'sin-el-turno',
      titulo: 'Los mismos dos, sin el turno',
      pasos: [
        {
          pieza: 'hilo-base',
          texto:
            '`base` y el programa principal miran la bandera a la vez. Está abajo, y los dos creen que les toca.',
        },
        { pieza: 'hilo-impuesto', texto: '`base` da 200. `impuesto` despierta, se lo lleva y da 42.' },
        { pieza: 'hueco', texto: 'El programa principal ya había mirado. Escribe su 300 encima.' },
        { pieza: 'hilo-suma', texto: '`suma` llega ahora y lee 300. Con el impuesto de 200, le salen 342.' },
      ],
    },
    {
      id: 'base-falla',
      titulo: 'El hilo que tenía que dar el valor falla',
      pasos: [
        {
          pieza: 'hilo-base',
          texto: '`base` iba a leer el precio de un archivo que no está. Se acaba sin dar nada.',
        },
        {
          pieza: 'hueco',
          texto:
            'Los otros esperarían siempre. Para evitarlo se deja el error en el hueco y se sube la bandera.',
        },
        {
          pieza: 'hilo-suma',
          texto:
            '`impuesto` y `suma` despiertan, ven que no es un número y pasan el error en lugar de su resultado.',
        },
        {
          pieza: 'principal',
          texto: 'Así llega hasta quien pidió la cuenta, que se entera de lo que ha pasado.',
        },
      ],
    },
    {
      id: 'se-esperan',
      titulo: 'Dos hilos que se esperan el uno al otro',
      pasos: [
        {
          pieza: 'hilo-base',
          texto: 'Cambia `base` para que salga del impuesto. Lee `impuesto`, que está vacía, y se para.',
        },
        { pieza: 'hilo-impuesto', texto: '`impuesto` necesita `base`. Se para también.' },
        {
          pieza: 'espera',
          texto: 'Los demás esperan detrás. Sigue el cordel de `base` y volverás a `base`.',
        },
      ],
    },
  ],
};

export default lamina;
