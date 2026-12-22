import type { Lamina } from '#dominio/anatomia/lamina.ts';

const arm = (lugar: string) => ({ recurso: 'arm-2010-cortex-m4-dgug', lugar });

/** Las instrucciones, los registros y las direcciones son los de ejemplos/interrupciones/en-cortex-m4/contar.c. */
const lamina: Lamina = {
  id: 'lam-carrera-con-un-manejador',
  titulo: 'Una suma con alguien en medio',
  pregunta: '¿Adónde va la suma del manejador cuando desaparece?',
  omite: [
    'Las instrucciones son las que genera Clang 21 con `-O2` para este programa. Otro compilador puede usar otros registros o poner otras en medio.',
    'Del programa faltan las dos instrucciones que ponen en R1 la dirección de `total`, y la de volver. R1 tampoco se dibuja.',
    'Con la puerta cerrada, Clang genera otras instrucciones y usa otros registros. Aquí se cuenta con las mismas.',
    'De las ocho palabras que se apilan solo se ve R0, que es la que importa aquí.',
    'Las fichas que lleva cada número dicen quién hizo cada suma: redondas las del programa y cuadradas las del manejador. En la memoria y en los registros solo hay un número. El sitio y el tamaño de cada cosa también son ilustración.',
    'La ficha que se cae de `total` es la suma que se pierde. Se dibuja al lado para que se note que falta. En el chip no queda en ningún sitio.',
    'Se dibuja una suma. En el programa del principio hay doscientos millones, y cada una tiene el mismo hueco.',
  ],
  fuentes: [
    arm('§2.3.7, p. 2-25 a 2-28'),
    { recurso: 'brown-2016-discovering-stm32', lugar: 'p. 153 y 154' },
  ],
  piezas: [
    {
      id: 'total',
      padre: null,
      nombre: '`total`, en la memoria',
      categoria: 'observacion',
      queEs: 'La variable en la que suman los dos.',
      porQue:
        'El manejador y el programa no se llaman el uno al otro. Una variable es lo único que comparten.',
      sinElla: 'No hay nada que compartir, ni nada que perder.',
      cifras: [
        {
          nombre: 'Dirección',
          valor: '0x20000000',
          categoria: 'observacion',
          matiz: 'en el programa de este capítulo',
        },
      ],
      termino: 'volatile',
    },
    {
      id: 'programa',
      padre: null,
      nombre: 'El programa',
      categoria: 'observacion',
      queEs: '`total = total + 1` dentro de `main`, que son varias instrucciones.',
      porQue:
        'El Cortex-M4 no suma en la memoria. Hay que traer el número, sumar en un registro y devolverlo.',
      termino: 'leer-modificar-escribir',
    },
    {
      id: 'leer',
      padre: 'programa',
      nombre: '`ldr r0, [r1]`',
      categoria: 'observacion',
      queEs: 'Trae a R0 lo que hay en `total`.',
      porQue: 'Para sumar hace falta el número en un registro.',
      sinElla: 'No hay qué sumar.',
    },
    {
      id: 'sumar',
      padre: 'programa',
      nombre: '`adds r2, r0, #1`',
      categoria: 'observacion',
      queEs: 'Suma 1 a la copia y deja el resultado en R2. La memoria no se entera.',
      porQue: 'Es la suma que pedía el programa.',
      sinElla: 'Se escribiría el mismo número que se leyó.',
    },
    {
      id: 'escribir',
      padre: 'programa',
      nombre: '`str r2, [r1]`',
      categoria: 'observacion',
      queEs: 'Guarda R2 en `total`, haya lo que haya.',
      porQue: 'El resultado tiene que volver a la variable.',
      sinElla: 'La suma se quedaría en el registro.',
      detalle: ['No mira qué hay en la memoria antes de escribir. Lo que hubiera, se pierde.'],
    },
    {
      id: 'copia',
      padre: null,
      nombre: 'La copia, en R0',
      categoria: 'observacion',
      queEs: 'El valor que tenía `total` cuando el programa lo leyó.',
      porQue: 'Desde que se lee hasta que se escribe, el programa trabaja con ella.',
      sinElla: 'La suma no tendría de dónde partir.',
      detalle: [
        'Si entra el manejador, el procesador la guarda en la pila y luego la devuelve como estaba. Hace bien su trabajo. Lo que devuelve es el número viejo.',
      ],
    },
    {
      id: 'hueco',
      padre: null,
      nombre: 'El hueco',
      ingles: 'race window',
      categoria: 'ilustracion',
      queEs: 'El rato que va desde que el programa lee hasta que escribe.',
      porQue: 'La memoria y la copia pueden dejar de coincidir, y el programa sigue adelante con la copia.',
      cifras: [
        {
          nombre: 'Sitios donde cae mal',
          valor: '3 de 7',
          categoria: 'observacion',
          matiz: 'antes de `adds`, de `movs` y de `str`',
        },
      ],
    },
    {
      id: 'manejador',
      padre: null,
      nombre: 'El manejador',
      categoria: 'observacion',
      queEs: '`SysTick_Handler`, que hace la misma suma con sus propias instrucciones.',
      porQue: 'Tiene que contar, y solo puede dejar la cuenta en una variable que vea el programa.',
      termino: 'manejador-de-interrupcion',
    },
    {
      id: 'suma-del-manejador',
      padre: 'manejador',
      nombre: 'Leer, sumar y escribir',
      categoria: 'observacion',
      queEs: '`ldr`, `adds` y `str`, seguidas y sin que nadie se cuele.',
      porQue: 'Son los mismos tres pasos. A él no le pasa nada porque el programa está parado.',
      sinElla: 'El manejador entraría y saldría sin dejar rastro.',
    },
    {
      id: 'puerta',
      padre: null,
      nombre: 'La puerta, PRIMASK',
      categoria: 'implementacion',
      queEs: 'El bit que deja fuera a las interrupciones mientras vale 1.',
      porQue: 'Si nadie puede entrar en el hueco, da igual lo ancho que sea.',
      termino: 'seccion-critica',
      cita: arm('p. 2-8'),
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'total',
      hacia: 'leer',
      explicacion: 'Sale el número que hay en ese momento.',
    },
    { tipo: 'transforma', desde: 'leer', hacia: 'copia', explicacion: 'Lo leído queda en R0.' },
    {
      tipo: 'alimenta',
      desde: 'copia',
      hacia: 'sumar',
      explicacion: 'Se suma a la copia, sin volver a mirar la memoria.',
    },
    {
      tipo: 'precede',
      desde: 'sumar',
      hacia: 'escribir',
      explicacion: 'R2 lleva el resultado de una a otra.',
    },
    {
      tipo: 'invalida',
      desde: 'escribir',
      hacia: 'total',
      explicacion: 'Tapa lo que hubiera con su propio resultado.',
    },
    { tipo: 'posee', desde: 'programa', hacia: 'hueco', explicacion: 'Está entre dos de sus instrucciones.' },
    {
      tipo: 'invalida',
      desde: 'suma-del-manejador',
      hacia: 'copia',
      explicacion: 'Si entra en el hueco, la copia se queda vieja y nadie avisa al programa.',
    },
    {
      tipo: 'alimenta',
      desde: 'suma-del-manejador',
      hacia: 'total',
      explicacion: 'Deja la cuenta con uno más.',
    },
    {
      tipo: 'protege',
      desde: 'puerta',
      hacia: 'hueco',
      explicacion: 'Cerrada, el manejador espera a que el programa haya escrito.',
    },
  ],
  recorridos: [
    {
      id: 'en-medio',
      titulo: 'Entra después de leer',
      pasos: [
        { pieza: 'leer', texto: '`total` vale 0 y ese 0 llega a R0.' },
        { pieza: 'hueco', texto: 'Aquí llega el aviso. R0 va a la pila con otras siete palabras.' },
        { pieza: 'suma-del-manejador', texto: 'Lee 0, suma y escribe 1.' },
        { pieza: 'total', texto: 'En la memoria hay un 1.' },
        { pieza: 'copia', texto: 'El programa recupera su R0, que vale 0.' },
        { pieza: 'sumar', texto: '0 más 1, 1.' },
        {
          pieza: 'escribir',
          texto:
            'Escribe un 1 donde ya había un 1, y la suma del manejador se pierde. Se han hecho dos y se nota una.',
        },
      ],
    },
    {
      id: 'antes',
      titulo: 'Entra antes de leer',
      pasos: [
        { pieza: 'suma-del-manejador', texto: 'Lee 0 y escribe 1.' },
        { pieza: 'leer', texto: 'El programa lee ese 1.' },
        { pieza: 'sumar', texto: 'Suma y tiene 2.' },
        { pieza: 'escribir', texto: 'Escribe 2. Están las dos sumas.' },
      ],
    },
    {
      id: 'puerta-cerrada',
      titulo: 'Con la puerta cerrada',
      pasos: [
        { pieza: 'puerta', texto: 'El programa la cierra antes de leer.' },
        { pieza: 'leer', texto: 'Lee 0.' },
        { pieza: 'hueco', texto: 'Llega el aviso y se queda apuntado fuera.' },
        { pieza: 'escribir', texto: 'El programa escribe 1.' },
        { pieza: 'puerta', texto: 'Abre.' },
        { pieza: 'suma-del-manejador', texto: 'Ahora entra, lee 1 y escribe 2.' },
      ],
    },
  ],
};

export default lamina;
