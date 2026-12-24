import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';

const PERFBOOK = (lugar: string) => ({ recurso: 'mckenney-2026-perfbook', lugar });
const OSTEP = (lugar: string) => ({ recurso: '03-libro-2023-ostep-32-threads-bugs', lugar });

const cerrojo = (de: 'ana' | 'luis', nombre: string, quien: string): Pieza => ({
  id: `cerrojo-${de}`,
  padre: null,
  nombre,
  categoria: 'ilustracion',
  termino: 'cerrojo',
  queEs: `Lo tiene el ${quien}. Hasta que ese hilo salga de \`transfiere\` no lo suelta.`,
  porQue: 'Protege el saldo de su cuenta. Mientras alguien lo tenga, los demás esperan.',
  sinElla: 'Dos hilos podrían cambiar el mismo saldo a la vez.',
  cita: OSTEP('§32.3, pp. 5 y 6, figura 32.7'),
});

const lamina: Lamina = {
  id: 'lam-grafo-de-espera',
  titulo: 'Quién tiene qué y quién espera a quién',
  pregunta: '¿Cómo se sabe, mirando un programa parado, si alguna vez va a seguir?',
  omite: [
    'Es el banco del principio del capítulo en el momento en que se para, con un tercer hilo que llega después.',
    'No sale en qué línea está cada hilo. Eso se ve en su pila.',
  ],
  fuentes: [PERFBOOK('§7.1.1 y figura 7.3, p. 119 del PDF'), OSTEP('§32.3, pp. 5 y 6, figura 32.7')],
  piezas: [
    {
      id: 'hilo-1',
      padre: null,
      nombre: 'El que pasa de Ana a Luis',
      categoria: 'ilustracion',
      termino: 'hilo',
      queEs: 'Ha cogido el cerrojo de Ana y está esperando el de Luis.',
      porQue: 'De él salen las dos cosas que hacen falta para quedarse parado, tener algo y pedir otra cosa.',
      sinElla: 'El otro cogería sus dos cerrojos y acabaría.',
    },
    {
      id: 'hilo-2',
      padre: null,
      nombre: 'El que pasa de Luis a Ana',
      categoria: 'ilustracion',
      termino: 'hilo',
      queEs:
        'Ejecuta la misma función con las cuentas cambiadas. Tiene el cerrojo de Luis y espera el de Ana.',
      porQue: 'Ha hecho lo mismo que el otro, y justo a la vez.',
      sinElla: 'No habría quien tuviera el cerrojo de Luis, y el primero seguiría.',
    },
    {
      id: 'hilo-3',
      padre: null,
      nombre: 'Uno que solo quiere leer',
      categoria: 'ilustracion',
      termino: 'hilo',
      queEs: 'Quiere mirar el saldo de Ana. No tiene ningún cerrojo.',
      porQue: 'Tampoco va a entrar nunca, y no tiene la culpa. Espera a alguien que está atascado.',
      sinElla: 'Los otros dos seguirían igual de parados.',
      detalle: ['En un programa grande, casi todos los hilos parados son de estos.'],
    },
    cerrojo('ana', 'El cerrojo de Ana', 'primer hilo'),
    cerrojo('luis', 'El cerrojo de Luis', 'segundo'),
    {
      id: 'vuelta',
      padre: null,
      nombre: 'La vuelta',
      ingles: 'deadlock cycle',
      categoria: 'ilustracion',
      termino: 'interbloqueo',
      queEs:
        'Saliendo de un hilo y siguiendo las flechas se vuelve a él. Pasa por los dos hilos y por los dos cerrojos.',
      porQue:
        'Cada uno de los que están en ella espera a otro que también está, así que no se mueve ninguno.',
      sinElla: 'Siempre habría un hilo que no espera a nadie. Al acabar soltaría lo suyo y seguiría otro.',
      cita: PERFBOOK('§7.1.1, p. 119 del PDF'),
    },
  ],
  relaciones: [
    {
      tipo: 'posee',
      desde: 'hilo-1',
      hacia: 'cerrojo-ana',
      explicacion: 'Lo cogió con el primer `lock_guard`.',
    },
    {
      tipo: 'espera',
      desde: 'hilo-1',
      hacia: 'cerrojo-luis',
      explicacion: 'Está dormido en el segundo `lock_guard`.',
    },
    {
      tipo: 'posee',
      desde: 'hilo-2',
      hacia: 'cerrojo-luis',
      explicacion: 'Para él, la primera cuenta es la de Luis.',
    },
    {
      tipo: 'espera',
      desde: 'hilo-2',
      hacia: 'cerrojo-ana',
      explicacion: 'Está dormido en la misma línea que el otro.',
    },
    {
      tipo: 'espera',
      desde: 'hilo-3',
      hacia: 'cerrojo-ana',
      explicacion: 'Se ha puesto detrás del segundo.',
    },
    {
      tipo: 'describe',
      desde: 'vuelta',
      hacia: 'hilo-1',
      explicacion: 'Está en la vuelta porque tiene algo que otro de ella espera.',
    },
  ],
  recorridos: [
    {
      id: 'dos-cuentas',
      titulo: 'Cómo se llega a no poder seguir',
      pasos: [
        {
          pieza: 'cerrojo-ana',
          texto: 'El primer hilo coge el cerrojo de la cuenta de la que saca, la de Ana.',
        },
        { pieza: 'cerrojo-luis', texto: 'A la vez, el segundo coge el de la suya, la de Luis.' },
        { pieza: 'hilo-1', texto: 'El primero pide el de Luis. Está cogido, y se duerme.' },
        { pieza: 'hilo-2', texto: 'El segundo pide el de Ana y se duerme también.' },
        { pieza: 'vuelta', texto: 'Ya se puede dar la vuelta entera. Nadie va a despertar a ninguno.' },
        { pieza: 'hilo-3', texto: 'El que llegue ahora pidiendo una de las dos se queda con ellos.' },
      ],
    },
    {
      id: 'en-el-mismo-orden',
      titulo: 'Si los dos piden antes la de Ana',
      pasos: [
        { pieza: 'cerrojo-ana', texto: 'Los dos la piden, y la consigue uno.' },
        { pieza: 'hilo-2', texto: 'El otro se duerme sin haber cogido nada.' },
        {
          pieza: 'cerrojo-luis',
          texto: 'Por eso el de Luis está libre cuando lo pide el primero, que acaba y suelta los dos.',
        },
      ],
    },
  ],
};

export default lamina;
