import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const PFENNING: Cita = {
  recurso: '06-2014-cmu-15411-pfenning-04-liveness-analysis',
  lugar: '§4, págs. L4.4 a L4.6',
};
const MOLLER: Cita = {
  recurso: '06-2026-moller-schwartzbach-static-program-analysis',
  lugar: '§5.4, pág. 63',
};

const EN_LA_REPRESENTACION = 'las cuentas de en medio, `%4` y `%6`, no se apuntan';

/** Un bloque con su ecuación y lo que sale en cada vuelta. */
const bloque = (
  id: string,
  nombre: string,
  queEs: string,
  porQue: string,
  ecuacion: { readonly queEs: string; readonly porQue: string },
  vivas: { readonly queEs: string; readonly porQue: string; readonly vueltas: readonly [string, string] },
): readonly Pieza[] => [
  {
    id,
    padre: null,
    nombre,
    categoria: 'implementacion',
    termino: 'bloque-basico',
    queEs,
    porQue,
    sinElla: 'El grafo tendría un hueco, y a las ecuaciones de los demás les faltaría un dato.',
  },
  {
    id: `${id}/ecuacion`,
    padre: id,
    nombre: 'Su ecuación',
    categoria: 'implementacion',
    queEs: ecuacion.queEs,
    porQue: ecuacion.porQue,
    sinElla: 'No habría manera de saber qué está vivo al entrar.',
    cita: MOLLER,
  },
  {
    id: `${id}/vivas`,
    padre: id,
    nombre: 'Las vivas al entrar',
    categoria: 'implementacion',
    termino: 'variable-viva',
    queEs: vivas.queEs,
    porQue: vivas.porQue,
    sinElla: 'Los bloques que vienen antes no sabrían qué tienen que conservar.',
    cifras: [
      {
        nombre: 'Primera vuelta',
        valor: vivas.vueltas[0],
        categoria: 'observacion',
        matiz: EN_LA_REPRESENTACION,
      },
      {
        nombre: 'Segunda y tercera',
        valor: vivas.vueltas[1],
        categoria: 'observacion',
        matiz: EN_LA_REPRESENTACION,
      },
    ],
  },
];

const lamina: Lamina = {
  id: 'lam-ecuaciones-de-flujo',
  titulo: 'Cuatro ecuaciones que se contestan unas a otras',
  pregunta: '¿Cómo se sabe qué está vivo en un bucle, si cada bloque depende del otro?',
  omite: [
    'Las cuentas de en medio, `%4` y `%6`. Nacen y mueren dentro de su bloque.',
    'La `i`. La escribe `para.1.vuelta` antes de leerla, y no hace falta al entrar en ningún bloque.',
    'Los conjuntos dentro de cada bloque, línea a línea. Aquí solo están los del principio de cada uno.',
    'La lista de trabajo. La lámina enseña vueltas enteras, en las que se evalúan los cuatro bloques.',
  ],
  fuentes: [PFENNING, MOLLER],
  piezas: [
    ...bloque(
      'entrada',
      'entrada',
      'Pone `s` a 0, la cuenta a 1 y guarda el límite.',
      'Por aquí se entra siempre, y una sola vez.',
      {
        queEs: 'Lee `hasta` y escribe `s`, `i.cuenta` e `i.limite`. Lo demás es lo que haga falta en `mira`.',
        porQue: 'Las tres que escribe se quitan, porque lo que tuvieran antes ya no vale.',
      },
      {
        queEs: '`hasta`, y ninguna más.',
        porQue: 'Es el parámetro, y se lee para guardar el límite.',
        vueltas: ['hasta', 'hasta'],
      },
    ),
    ...bloque(
      'mira',
      'para.1.mira',
      'La cabecera del bucle. Compara la cuenta con el límite y decide.',
      'Es donde se junta lo que viene de fuera con lo que viene de la vuelta anterior.',
      {
        queEs:
          'Lee `i.cuenta` e `i.limite`, y añade lo que haga falta en `vuelta` y lo que haga falta en `fin`.',
        porQue: 'Puede ir a cualquiera de los dos, y hay que guardar lo que lea cualquiera.',
      },
      {
        queEs: 'La cuenta, el límite y la suma.',
        porQue: 'La suma no la lee este bloque. Está viva porque la leen los dos a los que puede ir.',
        vueltas: ['i.cuenta, i.limite, s', 'i.cuenta, i.limite, s'],
      },
    ),
    ...bloque(
      'vuelta',
      'para.1.vuelta',
      'El cuerpo. Multiplica, suma y aumenta la cuenta.',
      'Al acabar vuelve a la cabecera.',
      {
        queEs:
          'Lee `i.cuenta` y `s`, y añade lo que haga falta en `mira`, menos `i`, `s` e `i.cuenta`, que las escribe.',
        porQue: 'Depende de `mira`, que depende de ella. Por eso no basta con una vuelta.',
      },
      {
        queEs: 'Las mismas tres que en `mira`.',
        porQue:
          'En la primera vuelta falta `i.limite`. Este bloque no la lee, y todavía no se sabía que `mira` sí.',
        vueltas: ['i.cuenta, s', 'i.cuenta, i.limite, s'],
      },
    ),
    ...bloque(
      'fin',
      'para.1.fin',
      'Devuelve la suma.',
      'Se llega cuando la comparación da falso.',
      {
        queEs: 'Lee `s`. Detrás no hay ningún bloque.',
        porQue: 'Es la única que se contesta sola, y por eso conviene empezar por ella.',
      },
      {
        queEs: '`s`.',
        porQue: 'Es lo que se devuelve.',
        vueltas: ['s', 's'],
      },
    ),
  ],
  relaciones: [
    { tipo: 'precede', desde: 'entrada', hacia: 'mira', explicacion: 'Salta siempre.' },
    { tipo: 'precede', desde: 'mira', hacia: 'vuelta', explicacion: 'Si quedan números.' },
    { tipo: 'precede', desde: 'mira', hacia: 'fin', explicacion: 'Si no quedan.' },
    { tipo: 'precede', desde: 'vuelta', hacia: 'mira', explicacion: 'Vuelve atrás.' },
    {
      tipo: 'alimenta',
      desde: 'mira/vivas',
      hacia: 'entrada/ecuacion',
      explicacion: 'Lo que hace falta detrás, hace falta aquí, menos lo que se escribe.',
    },
    {
      tipo: 'alimenta',
      desde: 'vuelta/vivas',
      hacia: 'mira/ecuacion',
      explicacion: 'Uno de los dos sitios a los que puede ir.',
    },
    {
      tipo: 'alimenta',
      desde: 'fin/vivas',
      hacia: 'mira/ecuacion',
      explicacion: 'El otro.',
    },
    {
      tipo: 'alimenta',
      desde: 'mira/vivas',
      hacia: 'vuelta/ecuacion',
      explicacion: 'Con esta flecha se cierra el círculo.',
    },
    ...(['entrada', 'mira', 'vuelta', 'fin'] as const).map((id) => ({
      tipo: 'transforma' as const,
      desde: `${id}/ecuacion`,
      hacia: `${id}/vivas`,
      explicacion: 'Lo que da el lado derecho es lo que se apunta.',
    })),
  ],
  recorridos: [
    {
      id: 'el-limite-llega-tarde',
      titulo: 'Cómo llega el límite al cuerpo del bucle',
      pasos: [
        {
          pieza: 'vuelta/vivas',
          texto: 'En la primera vuelta solo están las dos que lee, `i.cuenta` y `s`.',
        },
        { pieza: 'fin/vivas', texto: 'Aquí, `s`.' },
        {
          pieza: 'mira/ecuacion',
          texto: 'Junta lo de los dos y añade lo que lee ella. Aparece `i.limite`.',
        },
        {
          pieza: 'vuelta/ecuacion',
          texto: 'En la segunda vuelta mira otra vez qué hace falta en `mira`, y ahora está `i.limite`.',
        },
        { pieza: 'vuelta/vivas', texto: 'Ya son tres. En la tercera vuelta no cambia nada, y se acaba.' },
      ],
    },
  ],
};

export default lamina;
