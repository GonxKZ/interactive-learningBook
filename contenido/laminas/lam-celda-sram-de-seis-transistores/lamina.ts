import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';

const DREPPER = { recurso: 'drepper-2007-memory', lugar: '§2.1.1, fig. 2.4, p. 5' };

/** Uno de los cuatro transistores del anillo. Los nombres M1 a M6 son los de la figura de Drepper. */
const delAnillo = (id: string, inversor: 'izquierdo' | 'derecho', clase: 'nMOS' | 'pMOS'): Pieza => ({
  id,
  padre: `inversor-${inversor}`,
  nombre: `${id.toUpperCase()}, el ${clase} del inversor ${inversor}`,
  categoria: 'implementacion',
  queEs:
    clase === 'pMOS'
      ? 'Un transistor que une la salida del inversor con la alimentación cuando a su mando le llega un 0.'
      : 'Un transistor que une la salida del inversor con tierra cuando a su mando le llega un 1.',
  porQue:
    clase === 'pMOS'
      ? 'Repone la carga que se va perdiendo mientras el inversor da un 1. Por él no hace falta refrescar la celda.'
      : 'Es el que vacía la línea de bit al leer, si este lado guarda un 0.',
  sinElla:
    clase === 'pMOS'
      ? 'El 1 de este lado se iría escapando y la celda acabaría perdiendo el bit.'
      : 'Este lado no podría bajar a 0.',
  termino: 'transistor',
  capitulo: 'transistores-y-puertas',
  cita: DREPPER,
});

const llevaCorriente = (desde: string, hacia: string, explicacion: string): Relacion => ({
  tipo: 'alimenta',
  matiz: 'lleva-corriente',
  desde,
  hacia,
  explicacion,
});

const lamina: Lamina = {
  id: 'lam-celda-sram-de-seis-transistores',
  titulo: 'Un bit de una caché, en seis transistores',
  pregunta: '¿Cómo se guarda un bit con seis transistores, y cómo se entra a leerlo o a cambiarlo?',
  omite: [
    'Dibuja una celda. En una caché hay millones, en filas que comparten línea de palabra y columnas que comparten líneas de bit.',
    'No dibuja el tamaño de cada transistor, aunque de su proporción depende que la celda se pueda escribir y no se borre al leerla.',
    'Antes de leer, las dos líneas de bit se ponen altas y se sueltan. El recorrido empieza cuando eso ya está hecho.',
    'No da el tamaño real de la celda, porque la fuente que se cita no lo dice.',
  ],
  fuentes: [DREPPER, { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§9.1.1, p. 236' }],
  piezas: [
    {
      id: 'anillo',
      padre: null,
      nombre: 'Los dos inversores cruzados',
      ingles: 'cross-coupled inverters',
      categoria: 'implementacion',
      queEs: 'Cuatro transistores que forman dos inversores, cada uno con su salida en la entrada del otro.',
      porQue: 'Es el circuito más pequeño que se queda quieto en dos posiciones distintas.',
      sinElla: 'No quedaría nada que recordara el bit, solo dos interruptores.',
      termino: 'realimentacion',
      cita: DREPPER,
    },
    {
      id: 'inversor-izquierdo',
      padre: 'anillo',
      nombre: 'Inversor izquierdo',
      categoria: 'implementacion',
      queEs: 'Da en Q̄ lo contrario de lo que hay en Q.',
      porQue: 'Sostiene Q̄ mientras el otro lado no cambie.',
      sinElla: 'Q̄ se quedaría al aire.',
      capitulo: 'transistores-y-puertas',
    },
    {
      id: 'inversor-derecho',
      padre: 'anillo',
      nombre: 'Inversor derecho',
      categoria: 'implementacion',
      queEs: 'Da en Q lo contrario de lo que hay en Q̄.',
      porQue: 'Cierra el anillo. Con uno solo, el cable se quedaría a media tensión y no habría bit.',
      sinElla: 'Q se quedaría al aire y el otro inversor no tendría a quién mirar.',
      capitulo: 'transistores-y-puertas',
    },
    delAnillo('m1', 'izquierdo', 'nMOS'),
    delAnillo('m2', 'izquierdo', 'pMOS'),
    delAnillo('m3', 'derecho', 'nMOS'),
    delAnillo('m4', 'derecho', 'pMOS'),
    {
      id: 'm5',
      padre: null,
      nombre: 'M5, el acceso a Q̄',
      ingles: 'access transistor',
      categoria: 'implementacion',
      queEs: 'Un interruptor entre Q̄ y la línea de bit negada.',
      porQue: 'La celda tiene que estar aislada casi siempre y poder tocarse cuando se la elige.',
      sinElla: 'No se podría escribir con seguridad, porque solo se empujaría el anillo por un lado.',
      termino: 'transistor',
      cita: DREPPER,
    },
    {
      id: 'm6',
      padre: null,
      nombre: 'M6, el acceso a Q',
      ingles: 'access transistor',
      categoria: 'implementacion',
      queEs: 'Un interruptor entre Q y la línea de bit.',
      porQue:
        'Por él entra y sale el bit. Mientras está cortado, la celda no se entera de lo que pasa en su columna.',
      sinElla: 'El bit estaría guardado y no habría manera de sacarlo.',
      termino: 'transistor',
      cita: DREPPER,
    },
    {
      id: 'linea-de-palabra',
      padre: null,
      nombre: 'Línea de palabra',
      ingles: 'word line, WL',
      categoria: 'implementacion',
      queEs: 'Un cable horizontal que enciende los dos accesos de todas las celdas de su fila.',
      porQue:
        'De los millones de celdas hay que elegir unas pocas, y poner un cable por celda sería imposible.',
      sinElla: 'Nadie podría elegir la celda.',
      cita: DREPPER,
    },
    {
      id: 'linea-de-bit',
      padre: null,
      nombre: 'Línea de bit',
      ingles: 'bit line, BL',
      categoria: 'implementacion',
      queEs: 'Un cable vertical que comparten todas las celdas de la columna. Por él entra y sale el bit.',
      porQue:
        'Compartirlo ahorra cables. A cambio, solo puede hablar una celda de la columna en cada momento.',
      cita: DREPPER,
    },
    {
      id: 'linea-de-bit-negada',
      padre: null,
      nombre: 'Línea de bit negada',
      ingles: 'BL̄',
      categoria: 'implementacion',
      queEs: 'Otro cable vertical, que lleva lo contrario que la línea de bit.',
      porQue:
        'Al leer, comparar las dos es más rápido y más seguro que mirar una sola. Al escribir, se empuja el anillo por los dos lados a la vez.',
      cita: DREPPER,
    },
    {
      id: 'alimentacion',
      padre: null,
      nombre: 'Alimentación',
      ingles: 'VDD',
      categoria: 'implementacion',
      queEs: 'El cable que siempre está a 1. De él sacan los dos pMOS la carga con la que sostienen el bit.',
      porQue:
        'Un cable suelto pierde su carga poco a poco. Mientras haya de dónde reponerla, el 1 no se borra.',
      sinElla: 'Al apagar, los dos lados acaban a 0 y no queda rastro del bit.',
      cita: DREPPER,
    },
    {
      id: 'tierra',
      padre: null,
      nombre: 'Tierra',
      ingles: 'ground',
      categoria: 'implementacion',
      queEs: 'El cable que siempre está a 0. Los dos nMOS del anillo vacían en él el lado que guarda un 0.',
      porQue: 'La carga que sobra tiene que irse a alguna parte.',
      sinElla: 'Ningún lado podría bajar a 0, y al leer no habría por dónde vaciar la línea de bit.',
    },
  ],
  matices: [
    {
      id: 'lleva-corriente',
      verbo: 'alimenta',
      directa: 'lleva corriente a',
      inversa: 'recibe corriente de',
      detras: { directa: 'adonde va su corriente', inversa: 'de donde viene su corriente' },
      queSignifica: 'Por ahí pasa la carga cuando el camino está cerrado.',
    },
  ],
  relaciones: [
    llevaCorriente('alimentacion', 'm2', 'Le da la carga que sostiene Q̄.'),
    llevaCorriente('alimentacion', 'm4', 'Le da la carga que sostiene Q.'),
    llevaCorriente('m1', 'tierra', 'Por él se vacía Q̄ cuando vale 0.'),
    llevaCorriente('m3', 'tierra', 'Por él se vacía Q cuando vale 0.'),
    { tipo: 'alimenta', desde: 'inversor-izquierdo', hacia: 'inversor-derecho', explicacion: 'Le pasa Q̄.' },
    {
      tipo: 'alimenta',
      desde: 'inversor-derecho',
      hacia: 'inversor-izquierdo',
      explicacion: 'Le devuelve Q, y con eso el anillo se sostiene.',
    },
    { tipo: 'controla', desde: 'linea-de-palabra', hacia: 'm5', explicacion: 'Lo enciende al subir.' },
    {
      tipo: 'controla',
      desde: 'linea-de-palabra',
      hacia: 'm6',
      explicacion: 'Lo enciende al subir, a la vez que el otro.',
    },
    { tipo: 'alimenta', desde: 'm6', hacia: 'linea-de-bit', explicacion: 'Al leer, deja salir Q.' },
    { tipo: 'alimenta', desde: 'm5', hacia: 'linea-de-bit-negada', explicacion: 'Al leer, deja salir Q̄.' },
    {
      tipo: 'necesita',
      desde: 'm6',
      hacia: 'linea-de-palabra',
      explicacion: 'Sin ella no se enciende nunca.',
    },
    {
      tipo: 'necesita',
      desde: 'm5',
      hacia: 'linea-de-palabra',
      explicacion: 'Sin ella no se enciende nunca.',
    },
    { tipo: 'necesita', desde: 'inversor-izquierdo', hacia: 'm1', explicacion: 'Con él baja Q̄ a 0.' },
    { tipo: 'necesita', desde: 'inversor-izquierdo', hacia: 'm2', explicacion: 'Con él mantiene Q̄ a 1.' },
    { tipo: 'necesita', desde: 'inversor-derecho', hacia: 'm3', explicacion: 'Con él baja Q a 0.' },
    { tipo: 'necesita', desde: 'inversor-derecho', hacia: 'm4', explicacion: 'Con él mantiene Q a 1.' },
    {
      tipo: 'compite',
      desde: 'linea-de-bit',
      hacia: 'anillo',
      explicacion:
        'Al escribir, los circuitos que empujan la línea son más fuertes que los transistores de la celda, y ganan.',
      cita: DREPPER,
    },
  ],
  recorridos: [
    {
      id: 'leer',
      titulo: 'Leer el bit',
      pasos: [
        {
          pieza: 'linea-de-palabra',
          texto: 'Mientras la línea de palabra de su fila vale 0, la celda está aislada. Guarda un 1.',
        },
        {
          pieza: 'm6',
          texto: 'Sube la línea de palabra. Se encienden los dos accesos, y Q queda unida a la línea de bit.',
        },
        { pieza: 'm5', texto: 'Q̄, que vale 0, queda unida a la otra línea y empieza a bajarla.' },
        { pieza: 'linea-de-bit-negada', texto: 'La diferencia entre las dos líneas dice qué bit había.' },
        {
          pieza: 'anillo',
          texto: 'La línea de palabra baja. El anillo no ha cambiado de sitio y sigue guardando el 1.',
        },
      ],
    },
    {
      id: 'escribir',
      titulo: 'Escribir un 0 donde había un 1',
      pasos: [
        {
          pieza: 'linea-de-bit',
          texto: 'Antes de nada se pone el 0 en la línea de bit y un 1 en la negada.',
        },
        { pieza: 'linea-de-palabra', texto: 'Sube la línea de palabra y los accesos se encienden.' },
        {
          pieza: 'm4',
          texto:
            'Este transistor todavía tira de Q hacia arriba, y la línea de bit tira más fuerte hacia abajo.',
        },
        { pieza: 'inversor-izquierdo', texto: 'En cuanto ve bajar Q, sube Q̄.' },
        {
          pieza: 'anillo',
          texto:
            'Ahora es el propio anillo el que empuja hacia el valor nuevo, y ya se puede bajar la línea de palabra.',
        },
      ],
    },
  ],
};

export default lamina;
