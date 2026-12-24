import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const P2530 = (lugar: string) => ({ recurso: 'wg21-2023-p2530r3', lugar });
const N5050 = (lugar: string) => ({ recurso: '07-spec-2026-wg21-cpp26-n5050', lugar });

const texto = `template <class F>
auto lee(int hilo, F usa) {
    std::atomic<Tarifas*>& mira = anuncios[hilo].mira;
    Tarifas* t = vigente.load(relaxed);
    for (;;) {
        mira.store(t, release);
        std::atomic_thread_fence(seq_cst);
        Tarifas* ahora = vigente.load(acquire);
        if (ahora == t) break;
        t = ahora;
    }
    auto nota = usa(*t);
    mira.store(nullptr, release);
    return nota;
}
`;

const lineas = texto.split('\n');

/** El trozo de una línea que dice exactamente eso. */
const trozo = (n: number, que: string) => {
  const columna = (lineas[n - 1] ?? '').indexOf(que) + 1;
  return { linea: n, columna, lineaFinal: n, columnaFinal: columna + que.length };
};

/** Una línea entera, sin el espacio de delante. */
const linea = (n: number) => trozo(n, (lineas[n - 1] ?? '').trim());

const diseccion: Diseccion = {
  id: 'dis-proteger-un-puntero',
  titulo: 'Leer con un puntero de peligro',
  pregunta: '¿A partir de qué línea se puede leer dentro de los precios?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Apunta en tu sitio lo que vas a leer, espera a que se vea y mira si sigue puesto. Si no, empieza otra vez con lo que haya. Lee, y borra el apunte.',
  fuentes: [P2530('§2, p. 4'), N5050('§32.11.3.4.3, párrs. 2 y 5')],
  tramos: {
    quien: [trozo(2, 'int hilo, F usa')],
    sitio: [linea(3)],
    'sitio/numero': [trozo(3, '[hilo]')],
    primera: [linea(4)],
    anunciar: [linea(6)],
    'anunciar/release': [trozo(6, 'release')],
    esperar: [linea(7)],
    mirar: [linea(8)],
    'mirar/acquire': [trozo(8, 'acquire')],
    comparar: [linea(9)],
    repetir: [linea(10)],
    usar: [linea(12)],
    borrar: [linea(13)],
    'borrar/release': [trozo(13, 'release')],
    devolver: [linea(14)],
  },
  piezas: [
    {
      id: 'quien',
      padre: null,
      nombre: 'Quién lee y para qué',
      categoria: 'implementacion',
      queEs: 'El número de la caja y la función que va a usar los precios.',
      porQue:
        'La función se pasa para que la dirección no salga de aquí. Cuando `lee` termina ya no hay anuncio.',
      sinElla: 'Si se devolviera la dirección, se podría usar con el anuncio ya borrado.',
    },
    {
      id: 'sitio',
      padre: null,
      nombre: 'El sitio de esta caja',
      categoria: 'implementacion',
      queEs: 'Su puntero de peligro. Escribe en él ella sola y lo leen todos.',
      porQue:
        'Está en una línea de caché aparte, así que dos cajas que cobran a la vez no se quitan nada la una a la otra.',
      sinElla: 'Con un sitio para todas, la segunda borraría el anuncio de la primera.',
      termino: 'puntero-de-peligro',
      cita: P2530('§2, p. 4'),
    },
    {
      id: 'sitio/numero',
      padre: 'sitio',
      nombre: '`[hilo]`',
      categoria: 'implementacion',
      queEs: 'El número con el que se encuentra el sitio.',
      porQue: 'Cada hilo tiene que usar el suyo, y eso no lo comprueba nadie.',
      sinElla: 'Dos hilos con el mismo número se borran los anuncios sin enterarse.',
    },
    {
      id: 'primera',
      padre: null,
      nombre: 'La primera lectura',
      categoria: 'implementacion',
      queEs: 'La dirección de los precios que hay ahora, para tener algo que anunciar.',
      porQue:
        'Va con `relaxed` porque de dentro no se lee nada todavía. Podría ser la dirección de unos precios que se borran en este momento.',
      cita: N5050('§32.11.3.4.3, párr. 2'),
    },
    {
      id: 'anunciar',
      padre: null,
      nombre: 'Anunciar',
      categoria: 'implementacion',
      queEs: 'Escribe la dirección en su sitio.',
      porQue: 'Quien quiera borrar esos precios mira antes los sitios de todas las cajas.',
      sinElla: 'El dueño no tendría manera de saber que esta los está usando.',
      cita: P2530('§2, p. 4'),
    },
    {
      id: 'anunciar/release',
      padre: 'anunciar',
      nombre: '`release` al anunciar',
      categoria: 'norma',
      queEs: 'Quien lea este anuncio ve terminado todo lo que esta caja hizo antes.',
      porQue:
        'El dueño puede encontrarse ya este anuncio y no ver nunca el `nullptr` que dejó la lectura anterior. Aun así tiene que saber que aquella acabó, porque quizá esté esperando para borrar sus precios.',
      sinElla: 'Aquel `delete` y la última lectura de la vez anterior no tendrían ningún orden.',
      cita: N5050('§6.10.2.2, párr. 5'),
    },
    {
      id: 'esperar',
      padre: null,
      nombre: 'La valla',
      ingles: 'fence',
      categoria: 'norma',
      queEs: 'La caja no sigue hasta que su anuncio lo pueda ver cualquiera.',
      porQue:
        'Una escritura pasa un rato en el búfer de su núcleo, y la lectura de después se le puede adelantar. El dueño tiene otra valla entre cambiar los precios y mirar los anuncios. Con las dos, o él ve el anuncio o la caja ve los precios nuevos.',
      sinElla:
        'La caja comprobaría que los precios siguen puestos cuando nadie puede ver su anuncio todavía. El dueño los cambia entonces, no encuentra nada y los borra.',
      termino: 'valla-de-memoria',
      cita: N5050('§32.5.4, párr. 4'),
    },
    {
      id: 'mirar',
      padre: null,
      nombre: 'Volver a mirar',
      categoria: 'implementacion',
      queEs: 'Lee otra vez qué precios hay puestos.',
      porQue:
        'Entre la primera lectura y el anuncio ha pasado un rato. Los de entonces se han podido cambiar, y borrar.',
      sinElla: 'Se podría anunciar algo que ya no existe y leerlo tan tranquila.',
      cita: N5050('§32.11.3.4.3, párr. 5'),
    },
    {
      id: 'mirar/acquire',
      padre: 'mirar',
      nombre: '`acquire` al mirar',
      categoria: 'norma',
      queEs: 'Con la dirección llega también lo que escribió quien la publicó.',
      porQue: 'El dueño rellenó los tres números antes de cambiar el puntero.',
      sinElla: 'Nada aseguraría que se ven rellenos.',
      cita: N5050('§32.5.4, párr. 2'),
    },
    {
      id: 'comparar',
      padre: null,
      nombre: 'Son los mismos',
      categoria: 'implementacion',
      queEs: 'La dirección que hay puesta es la que se ha anunciado.',
      porQue:
        'Lo que sigue puesto no se ha retirado, y el anuncio ya se ve. Quien lo retire más tarde lo encontrará.',
      detalle: [
        'Puede que por medio hayan cambiado dos veces y que unos nuevos hayan caído en la misma dirección. Da igual, porque los que hay ahora en ella están puestos y están anunciados.',
      ],
    },
    {
      id: 'repetir',
      padre: null,
      nombre: 'Han cambiado',
      categoria: 'implementacion',
      queEs: 'Se queda con la dirección nueva y da otra vuelta.',
      porQue: 'De los de antes ya no se puede saber si están borrados.',
      sinElla: 'Volvería a anunciar los viejos, y no coincidirían nunca.',
      detalle: [
        'Si los precios cambian sin parar, una caja puede dar muchas vueltas. Cada vuelta de más quiere decir que el dueño ha hecho un cambio.',
      ],
    },
    {
      id: 'usar',
      padre: null,
      nombre: 'Usar los precios',
      categoria: 'implementacion',
      queEs: 'La primera línea que lee algo de dentro.',
      porQue: 'Están a salvo desde que coincidieron hasta que se borre el anuncio.',
      detalle: ['Puede durar lo que haga falta. Se guardan estos precios, y los demás se siguen borrando.'],
    },
    {
      id: 'borrar',
      padre: null,
      nombre: 'Borrar el anuncio',
      categoria: 'implementacion',
      queEs: 'Deja el sitio vacío.',
      porQue: 'Mientras haya una dirección apuntada no se libera, aunque la caja ya no la use.',
      sinElla: 'Los últimos precios que leyó cada caja se quedarían sin borrar hasta que volviera a cobrar.',
      detalle: ['No lleva valla. Si tarda en verse, se borran un poco más tarde y no pasa nada.'],
    },
    {
      id: 'borrar/release',
      padre: 'borrar',
      nombre: '`release` al borrar',
      categoria: 'norma',
      queEs: 'Las lecturas de arriba quedan antes que esta escritura.',
      porQue: 'Quien vea el sitio vacío hace el `delete` sabiendo que esta caja ha terminado de leer.',
      sinElla:
        'Una lectura de la caja y el `delete` del dueño podrían ocurrir a la vez, que es una carrera de datos.',
      termino: 'release-y-acquire',
      cita: N5050('§32.5.4, párr. 2'),
    },
    {
      id: 'devolver',
      padre: null,
      nombre: 'Devolver la nota',
      categoria: 'implementacion',
      queEs: 'Lo que haya calculado la función.',
      porQue: 'Tiene que ser una copia. Una dirección de dentro de los precios ya no estaría protegida.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'quien',
      hacia: 'sitio/numero',
      explicacion: 'El número de la caja dice cuál es su sitio.',
    },
    {
      tipo: 'alimenta',
      desde: 'primera',
      hacia: 'anunciar',
      explicacion: 'Es la dirección que se anuncia en la primera vuelta.',
    },
    {
      tipo: 'controla',
      desde: 'anunciar/release',
      hacia: 'anunciar',
      explicacion: 'Dice qué queda por delante de esta escritura.',
    },
    {
      tipo: 'necesita',
      desde: 'anunciar',
      hacia: 'esperar',
      explicacion: 'Hasta que no pasa la valla, el anuncio puede seguir en el búfer.',
    },
    {
      tipo: 'precede',
      desde: 'esperar',
      hacia: 'mirar',
      explicacion: 'Mirar antes de que se vea el anuncio no demuestra nada.',
    },
    {
      tipo: 'controla',
      desde: 'mirar/acquire',
      hacia: 'mirar',
      explicacion: 'Dice qué se ve junto con la dirección.',
    },
    {
      tipo: 'alimenta',
      desde: 'mirar',
      hacia: 'comparar',
      explicacion: 'Es una de las dos direcciones que se comparan.',
    },
    {
      tipo: 'controla',
      desde: 'comparar',
      hacia: 'repetir',
      explicacion: 'Si no coinciden, se pasa por aquí.',
    },
    {
      tipo: 'alimenta',
      desde: 'repetir',
      hacia: 'anunciar',
      explicacion: 'Es la dirección que se anuncia en la vuelta siguiente.',
    },
    {
      tipo: 'controla',
      desde: 'comparar',
      hacia: 'usar',
      explicacion: 'Hasta que no coinciden no se lee nada de dentro.',
    },
    {
      tipo: 'protege',
      desde: 'anunciar',
      hacia: 'usar',
      explicacion: 'Mientras esté puesto, nadie libera lo que se está leyendo.',
    },
    {
      tipo: 'alimenta',
      desde: 'quien',
      hacia: 'usar',
      explicacion: 'La función que recibe los precios.',
    },
    {
      tipo: 'precede',
      desde: 'usar',
      hacia: 'borrar',
      explicacion: 'Al revés, se estaría leyendo sin protección.',
    },
    {
      tipo: 'controla',
      desde: 'borrar/release',
      hacia: 'borrar',
      explicacion: 'Hace que lo leído quede antes que el sitio vacío.',
    },
    {
      tipo: 'alimenta',
      desde: 'usar',
      hacia: 'devolver',
      explicacion: 'La nota se guarda antes de borrar el anuncio y se devuelve después.',
    },
  ],
  recorridos: [
    {
      id: 'cambian-antes',
      titulo: 'Los cambian antes del anuncio',
      pasos: [
        {
          pieza: 'primera',
          texto:
            'La caja lee la dirección de los precios del lunes. En ese momento el dueño pone los del martes, no ve ningún anuncio y borra los del lunes.',
        },
        {
          pieza: 'anunciar',
          texto: 'La caja anuncia los del lunes, que ya no existen. Solo ha escrito su dirección.',
        },
        { pieza: 'esperar', texto: 'Espera a que el anuncio se vea.' },
        { pieza: 'mirar', texto: 'Mira otra vez y encuentra los del martes.' },
        { pieza: 'repetir', texto: 'No coinciden. Se queda con los del martes y da otra vuelta.' },
        { pieza: 'anunciar', texto: 'Los anuncia, espera y vuelve a mirar. Siguen puestos.' },
        { pieza: 'usar', texto: 'Cobra con ellos. De los del lunes no ha llegado a leer nada.' },
      ],
    },
    {
      id: 'cambian-despues',
      titulo: 'Los cambian después del anuncio',
      pasos: [
        { pieza: 'comparar', texto: 'Los del martes siguen puestos, y el anuncio ya se ve.' },
        {
          pieza: 'usar',
          texto:
            'Mientras la caja los lee, el dueño pone los del miércoles y retira los del martes. Mira los anuncios, los encuentra y se los guarda para otro día.',
        },
        { pieza: 'borrar', texto: 'La caja termina y deja el sitio vacío.' },
        {
          pieza: 'borrar/release',
          texto: 'En el siguiente repaso, el dueño ve el sitio vacío y borra los del martes.',
        },
      ],
    },
  ],
};

export default diseccion;
