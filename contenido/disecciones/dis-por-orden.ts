import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const NORMA = (lugar: string) => ({ recurso: '07-spec-2026-wg21-cpp26-n5050', lugar });
const OSTEP = (lugar: string) => ({ recurso: '03-libro-2023-ostep-32-threads-bugs', lugar });

const texto = `bool antes = std::less<>{}(&de, &a);
std::lock_guard primera{antes ? de.cerrojo : a.cerrojo};
std::lock_guard segunda{antes ? a.cerrojo : de.cerrojo};
`;

const diseccion: Diseccion = {
  id: 'dis-por-orden',
  titulo: 'Coger primero el que está antes en la memoria',
  pregunta: '¿Por qué los dos hilos piden ahora los cerrojos en el mismo orden?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Mira cuál de las dos cuentas está antes en la memoria, coge su cerrojo y después coge el de la otra.',
  fuentes: [OSTEP('§32.3, p. 8'), NORMA('§22.10.8.1, párr. 2')],
  tramos: {
    comparar: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 37 }],
    'comparar/less': [{ linea: 1, columna: 14, lineaFinal: 1, columnaFinal: 27 }],
    'comparar/direcciones': [{ linea: 1, columna: 27, lineaFinal: 1, columnaFinal: 36 }],
    primera: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 57 }],
    'primera/elige': [{ linea: 2, columna: 25, lineaFinal: 2, columnaFinal: 55 }],
    segunda: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 57 }],
    'segunda/elige': [{ linea: 3, columna: 25, lineaFinal: 3, columnaFinal: 55 }],
  },
  piezas: [
    {
      id: 'comparar',
      padre: null,
      nombre: 'Decidir cuál va antes',
      categoria: 'implementacion',
      queEs: 'Un sí o un no que solo depende de dónde están las dos cuentas.',
      porQue: 'Al pasar de Ana a Luis y al pasar de Luis a Ana sale la misma cuenta la primera.',
      cita: OSTEP('§32.3, p. 8'),
    },
    {
      id: 'comparar/less',
      padre: 'comparar',
      nombre: '`std::less<>{}`',
      categoria: 'norma',
      queEs: 'El objeto de la biblioteca que compara dos cosas y dice si la primera es menor.',
      porQue:
        'Con `<`, la norma solo dice qué sale si los dos punteros son del mismo objeto. `std::less` da siempre un orden para todos.',
      cita: NORMA('§22.10.8.1, párr. 2'),
    },
    {
      id: 'comparar/direcciones',
      padre: 'comparar',
      nombre: 'Las dos direcciones',
      categoria: 'implementacion',
      queEs: 'Dónde está cada cuenta en la memoria.',
      porQue:
        'Dos cuentas distintas no están en el mismo sitio, y ninguna se muda, porque un `std::mutex` no se puede mover.',
    },
    {
      id: 'primera',
      padre: null,
      nombre: 'Coger el primero',
      categoria: 'norma',
      queEs: 'Un `lock_guard` del cerrojo que está antes.',
      porQue: 'Si está cogido, se espera con las manos vacías.',
      termino: 'cerrojo',
    },
    {
      id: 'primera/elige',
      padre: 'primera',
      nombre: 'Uno de los dos',
      categoria: 'norma',
      queEs: 'El cerrojo de `de` si va antes, y si no, el de `a`.',
      porQue: 'La misma expresión sirve para los dos sentidos.',
    },
    {
      id: 'segunda',
      padre: null,
      nombre: 'Coger el otro',
      categoria: 'norma',
      queEs: 'Otro `lock_guard`, con el que queda.',
      porQue: 'Quien lo tenga ya no puede estar esperando el primero, porque ese se pide antes.',
    },
    {
      id: 'segunda/elige',
      padre: 'segunda',
      nombre: 'El que queda',
      categoria: 'norma',
      queEs: 'La elección contraria a la de arriba.',
      porQue:
        'Así se cogen los dos, salvo que `de` y `a` sean la misma cuenta. Entonces es dos veces el mismo.',
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'comparar', hacia: 'primera', explicacion: 'Dice cuál se coge antes.' },
    { tipo: 'controla', desde: 'comparar', hacia: 'segunda', explicacion: 'Y cuál después.' },
    {
      tipo: 'precede',
      desde: 'primera',
      hacia: 'segunda',
      explicacion: 'En los dos hilos, y para las dos cuentas.',
    },
    {
      tipo: 'alimenta',
      desde: 'comparar/direcciones',
      hacia: 'comparar/less',
      explicacion: 'Compara las direcciones, y no los saldos.',
    },
    { tipo: 'alimenta', desde: 'primera/elige', hacia: 'primera', explicacion: 'Es el cerrojo que se coge.' },
    { tipo: 'alimenta', desde: 'segunda/elige', hacia: 'segunda', explicacion: 'Es el cerrojo que se coge.' },
  ],
  recorridos: [
    {
      id: 'los-dos-sentidos',
      titulo: 'De Ana a Luis y de Luis a Ana',
      pasos: [
        {
          pieza: 'comparar',
          texto: 'La cuenta de Ana está antes. De Ana a Luis sale `true`, y al revés, `false`.',
        },
        {
          pieza: 'primera/elige',
          texto: 'Con `true` se coge el de `de`, que es Ana. Con `false`, el de `a`, que es Ana.',
        },
        { pieza: 'segunda/elige', texto: 'Y después, los dos el de Luis.' },
      ],
    },
  ],
};

export default diseccion;
