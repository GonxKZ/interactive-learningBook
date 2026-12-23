import type { Lamina } from '#dominio/anatomia/lamina.ts';

const nvidia = { recurso: '17-2026-nvidia-floating-point-13-5', lugar: '§2.3' };
const kahan = (lugar: string) => ({ recurso: 'kahan-1997-ieee754-status', lugar });
const observado = (nombre: string, valor: string) =>
  ({ nombre, valor, categoria: 'observacion', matiz: 'con x = 1,0008' }) as const;

const lamina: Lamina = {
  id: 'lam-un-redondeo-o-dos',
  titulo: 'x · x − 1 por dos caminos',
  pregunta: '¿Qué se pierde al redondear el producto antes de restar?',
  omite: [
    'Es una sola cuenta, con x = 1,0008 en `float`. Con otra x, los bits son otros y puede no haber ninguna diferencia.',
    'No se ve cómo multiplica ni cómo suma el circuito. Solo qué cifras guarda en cada momento.',
    'Los ceros con los que el `float` rellena el final no están dibujados.',
  ],
  fuentes: [nvidia, kahan('p. 5')],
  piezas: [
    {
      id: 'x',
      padre: null,
      nombre: 'x',
      categoria: 'observacion',
      queEs: 'El `float` más cercano a 1,0008. Es el dato, y los dos caminos empiezan con él.',
      porQue:
        'Con un número tan cerca de 1, casi todo x² es el 1 que luego se resta. Queda poco, y se nota lo que falta.',
      sinElla: 'No hay nada que multiplicar.',
      cifras: [observado('Vale', '1,000800013542…')],
      cita: nvidia,
    },
    {
      id: 'producto',
      padre: null,
      nombre: 'El producto entero',
      ingles: 'exact product',
      categoria: 'norma',
      queEs: 'x² con todas sus cifras, 47 en binario.',
      porQue:
        'Al multiplicar dos números de 24 cifras salen 47 o 48. El circuito las calcula todas en los dos casos.',
      sinElla: 'No habría qué redondear ni a qué restarle 1.',
      cabida: [{ cuantos: 47, de: 'cifras binarias' }],
      cifras: [observado('Vale', '1,00160066710…')],
    },
    {
      id: 'sobrantes',
      padre: 'producto',
      nombre: 'Las que no caben',
      categoria: 'norma',
      queEs: 'Las 23 últimas. Un `float` guarda 24 cifras y no tiene sitio para ellas.',
      porQue:
        'Al lado del 1 de delante no se notan. Después de restarlo, son 23 de las 37 cifras que quedan.',
      sinElla: 'El resultado se queda con 14 cifras buenas.',
    },
    {
      id: 'redondeado',
      padre: null,
      nombre: 'El producto redondeado',
      categoria: 'norma',
      queEs: 'Lo que entrega la instrucción de multiplicar, que es un `float`.',
      porQue: 'El producto tiene 47 cifras y en un `float` caben 24.',
      sinElla: 'La resta tendría las 47 cifras, que es lo que consigue la FMA.',
      detalle: ['Aquí el error es de 4,4 · 10⁻⁸, menos de media ulp. Por sí solo es un redondeo perfecto.'],
      termino: 'redondeo',
    },
    {
      id: 'dos-redondeos',
      padre: null,
      nombre: 'Con dos instrucciones',
      categoria: 'norma',
      queEs: 'El producto redondeado menos 1. La resta es exacta y solo quedan 14 cifras.',
      porQue: 'La resta no se equivoca. Pone a la vista el error que traía el producto.',
      detalle: ['El `float` tiene sitio para diez cifras más, y las rellena con ceros.'],
      cifras: [observado('Sale', '0,0016006231')],
      termino: 'cancelacion-catastrofica',
    },
    {
      id: 'fma',
      padre: null,
      nombre: 'Con una FMA',
      ingles: 'fused multiply-add',
      categoria: 'norma',
      queEs: 'El producto entero menos 1, redondeado al final.',
      porQue:
        'Cuando llega el redondeo, el 1 de delante ya no está y las 24 cifras se gastan en lo que importa.',
      detalle: ['Es el `float` más cercano al resultado exacto. Más no se puede pedir.'],
      cifras: [observado('Sale', '0,0016006671')],
      termino: 'fma',
      cita: nvidia,
    },
    {
      id: 'uno',
      padre: null,
      nombre: 'El 1 que se resta',
      categoria: 'ilustracion',
      queEs: 'Se lleva la primera cifra, la única de las diez primeras que no es un cero.',
      porQue:
        'Las nueve cifras que van detrás del 1 son ceros. Al quitarlo, el número empieza diez lugares más allá.',
      sinElla: 'Los dos caminos darían lo mismo hasta la última cifra del `float`.',
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'x', hacia: 'producto', explicacion: 'Entra dos veces, una por cada factor.' },
    {
      tipo: 'transforma',
      desde: 'producto',
      hacia: 'redondeado',
      explicacion: 'Se queda con las 24 primeras cifras. La siguiente es un 0, así que no hay que subir.',
    },
    {
      tipo: 'alimenta',
      desde: 'redondeado',
      hacia: 'dos-redondeos',
      explicacion: 'Le llegan 24 cifras y diez de ellas se van con la resta.',
    },
    {
      tipo: 'alimenta',
      desde: 'producto',
      hacia: 'fma',
      explicacion: 'Le llega entero, sin pasar por un registro.',
    },
    {
      tipo: 'invalida',
      desde: 'uno',
      hacia: 'redondeado',
      explicacion:
        'Borra las diez primeras, que estaban bien. Las 14 que quedan también, pero detrás de ellas ya no hay nada.',
    },
    {
      tipo: 'necesita',
      desde: 'fma',
      hacia: 'sobrantes',
      explicacion: 'De ahí salen las diez últimas de sus 24 cifras, ya redondeadas.',
    },
    {
      tipo: 'alimenta',
      desde: 'uno',
      hacia: 'fma',
      explicacion: 'Se resta antes de redondear.',
    },
  ],
  recorridos: [
    {
      id: 'con-y-sin-fma',
      titulo: 'El mismo cálculo con dos instrucciones y con una',
      pasos: [
        { pieza: 'x', texto: 'En los dos caminos se parte de 1,0008.' },
        {
          pieza: 'producto',
          texto: 'Su cuadrado tiene 47 cifras binarias. Cada taco es una: el alto, un 1, y el bajo, un 0.',
        },
        {
          pieza: 'redondeado',
          texto: 'La instrucción de multiplicar entrega 24, las que caben. Las otras 23 se van.',
        },
        {
          pieza: 'dos-redondeos',
          texto:
            'Se resta el 1 y desaparecen las diez primeras. Quedan 14 cifras, y el `float` se completa con ceros.',
        },
        { pieza: 'sobrantes', texto: 'Con la FMA no se tira nada. El producto llega entero a la resta.' },
        { pieza: 'uno', texto: 'Al quitar el 1 quedan 37 cifras.' },
        {
          pieza: 'fma',
          texto:
            'Ahora sí se redondea, una vez, y caben 24. Las diez últimas salen de las que el otro camino había perdido. Detrás venía un 1, así que se redondea hacia arriba y `…1001` pasa a `…1010`.',
        },
      ],
    },
    {
      id: 'un-numero-menos-el-mismo',
      titulo: 'Cuando x · x − x · x no da cero',
      pasos: [
        { pieza: 'producto', texto: 'El programa calcula dos productos, que son el mismo.' },
        { pieza: 'redondeado', texto: 'El segundo se guarda redondeado.' },
        {
          pieza: 'sobrantes',
          texto:
            'El primero llega entero a la resta, porque el compilador ha decidido usarlo en una FMA. No todos lo hacen.',
        },
        {
          pieza: 'fma',
          texto:
            'Al restar uno de otro queda lo que se cayó al redondear, 4,4 · 10⁻⁸. Con dos instrucciones saldría 0. Con otra x puede salir negativo, y su raíz cuadrada es un `NaN`.',
        },
      ],
    },
  ],
};

export default lamina;
