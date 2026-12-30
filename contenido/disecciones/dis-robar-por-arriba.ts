import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CHASE = (lugar: string) => ({ recurso: 'chase-lev-2005-work-stealing', lugar });
const LE = (lugar: string) => ({ recurso: 'le-2013-work-stealing-weak-mm', lugar });

const texto = `T* roba() {
    auto a = arriba.load(acquire);
    std::atomic_thread_fence(seq_cst);
    const auto b = abajo.load(acquire);
    if (a >= b) return nullptr;
    T* dato = casillas[a % sitios].load(relaxed);
    if (!arriba.compare_exchange_strong(a, a + 1, seq_cst, relaxed))
        return nullptr;
    return dato;
}
`;

const diseccion: Diseccion = {
  id: 'dis-robar-por-arriba',
  titulo: 'Quitarle una tarea a otro',
  pregunta: '¿Cómo sabe un ladrón que la tarea que se lleva no se la ha llevado ya nadie?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Mira si hay algo entre `arriba` y `abajo`, copia la tarea más vieja y se la queda si `arriba` no ha cambiado mientras tanto.',
  fuentes: [CHASE('§2.2, pp. 2 y 3'), LE('figura 1, p. 3')],
  tramos: {
    'leer-arriba': [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 35 }],
    'leer-arriba/acquire': [{ linea: 2, columna: 26, lineaFinal: 2, columnaFinal: 33 }],
    valla: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 39 }],
    'leer-abajo': [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 40 }],
    vacia: [{ linea: 5, columna: 5, lineaFinal: 5, columnaFinal: 32 }],
    copiar: [{ linea: 6, columna: 5, lineaFinal: 6, columnaFinal: 50 }],
    'copiar/casilla': [{ linea: 6, columna: 24, lineaFinal: 6, columnaFinal: 34 }],
    llevarsela: [{ linea: 7, columna: 10, lineaFinal: 7, columnaFinal: 68 }],
    perder: [{ linea: 8, columna: 9, lineaFinal: 8, columnaFinal: 24 }],
    devolver: [{ linea: 9, columna: 5, lineaFinal: 9, columnaFinal: 17 }],
  },
  piezas: [
    {
      id: 'leer-arriba',
      padre: null,
      nombre: 'Mirar dónde empieza',
      categoria: 'norma',
      queEs: '`arriba` es el número de la tarea más vieja de las que quedan.',
      porQue:
        'Se lee lo primero. `arriba` nunca baja, así que lo que se lea después será de entonces o de más tarde.',
      cita: CHASE('§2.2, p. 3'),
    },
    {
      id: 'leer-arriba/acquire',
      padre: 'leer-arriba',
      nombre: '`acquire`',
      categoria: 'norma',
      queEs: 'Lo que va detrás no se puede adelantar a esta lectura.',
      porQue: 'Si otro ladrón acaba de llevarse una, vemos también lo que hizo antes.',
      cita: LE('figura 1, p. 3'),
    },
    {
      id: 'valla',
      padre: null,
      nombre: 'La valla',
      categoria: 'norma',
      queEs: 'Una valla `seq_cst` entre las dos lecturas.',
      porQue:
        'Hace pareja con la de `saca`. Entre las dos vallas, o el ladrón ve que el dueño ha bajado `abajo`, o el dueño ve que el ladrón ha subido `arriba`.',
      cita: LE('§2.1, p. 2'),
    },
    {
      id: 'leer-abajo',
      padre: null,
      nombre: 'Mirar dónde acaba',
      categoria: 'norma',
      queEs: '`abajo` es el número de la primera casilla sin usar.',
      porQue:
        'Su `acquire` hace pareja con la valla `release` de `mete`. Quien ve el número nuevo ve también la tarea que hay en la casilla.',
      cita: LE('figura 1, p. 3'),
    },
    {
      id: 'vacia',
      padre: null,
      nombre: 'Irse si no hay nada',
      categoria: 'implementacion',
      queEs: 'Si los dos números son iguales, o se han cruzado, no queda ninguna.',
      porQue: 'El ladrón no espera. Se va a probar con otro.',
      cita: CHASE('§2.1, p. 2'),
    },
    {
      id: 'copiar',
      padre: null,
      nombre: 'Leer la tarea antes de tenerla',
      categoria: 'implementacion',
      queEs: 'Se copia el puntero que hay en la casilla.',
      porQue:
        'Tiene que ser antes de llevársela. En cuanto `arriba` suba, la casilla queda libre y el dueño puede meter otra encima.',
      cita: CHASE('§2.2, p. 3'),
    },
    {
      id: 'copiar/casilla',
      padre: 'copiar',
      nombre: '`a % sitios`',
      categoria: 'implementacion',
      queEs: 'La casilla que le toca al número `a`.',
      porQue: 'Los números suben siempre y las casillas se reutilizan dando la vuelta.',
      cita: CHASE('§2.1, p. 2'),
    },
    {
      id: 'llevarsela',
      padre: null,
      nombre: 'Llevársela',
      categoria: 'norma',
      queEs: 'Si `arriba` sigue valiendo `a`, pasa a valer `a + 1`, todo de una vez.',
      porQue:
        'Si dos ladrones han leído la misma casilla, solo a uno le sale bien. En ese momento la tarea es suya.',
      cita: CHASE('§2.2, p. 3'),
    },
    {
      id: 'perder',
      padre: null,
      nombre: 'Volver sin nada',
      categoria: 'implementacion',
      queEs: 'Alguien se ha llevado la tarea entre la lectura y el intento.',
      porQue: 'No se insiste con el mismo. Lo que se había copiado no vale y se olvida.',
      cita: LE('figura 1, p. 3'),
    },
    {
      id: 'devolver',
      padre: null,
      nombre: 'Devolver la tarea',
      categoria: 'implementacion',
      queEs: 'El puntero que se copió antes.',
      porQue: 'Ya no lo puede tener nadie más.',
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'leer-arriba',
      hacia: 'valla',
      explicacion: 'La valla va entre las dos lecturas.',
    },
    {
      tipo: 'precede',
      desde: 'valla',
      hacia: 'leer-abajo',
      explicacion: 'Sin ella, el procesador podría leer `abajo` antes.',
    },
    {
      tipo: 'controla',
      desde: 'leer-arriba/acquire',
      hacia: 'leer-arriba',
      explicacion: 'Dice qué puede adelantarse a esta lectura.',
    },
    {
      tipo: 'alimenta',
      desde: 'leer-abajo',
      hacia: 'vacia',
      explicacion: 'Es uno de los dos números que se comparan.',
    },
    {
      tipo: 'controla',
      desde: 'vacia',
      hacia: 'copiar',
      explicacion: 'Si no hay nada, no se llega a leer la casilla.',
    },
    { tipo: 'alimenta', desde: 'copiar/casilla', hacia: 'copiar', explicacion: 'Dice qué casilla se lee.' },
    {
      tipo: 'precede',
      desde: 'copiar',
      hacia: 'llevarsela',
      explicacion: 'Al revés se podría leer una tarea que el dueño acaba de meter encima.',
    },
    { tipo: 'controla', desde: 'llevarsela', hacia: 'perder', explicacion: 'Si falla, se vuelve sin nada.' },
    {
      tipo: 'controla',
      desde: 'llevarsela',
      hacia: 'devolver',
      explicacion: 'Si sale bien, la tarea ya es suya.',
    },
  ],
  recorridos: [
    {
      id: 'dos-ladrones',
      titulo: 'Dos ladrones y la misma tarea',
      pasos: [
        { pieza: 'leer-arriba', texto: 'Los dos leen que la más vieja es la 7.' },
        { pieza: 'leer-abajo', texto: '`abajo` vale 9. Quedan la 7 y la 8.' },
        {
          pieza: 'copiar',
          texto: 'Los dos copian lo que hay en la casilla de la 7. Ninguno la tiene todavía.',
        },
        {
          pieza: 'llevarsela',
          texto: 'El primero cambia el 7 por un 8. Al segundo le falla, porque `arriba` ya no vale 7.',
        },
        { pieza: 'perder', texto: 'El segundo olvida lo que había copiado y se va a probar con otro.' },
      ],
    },
  ],
};

export default diseccion;
