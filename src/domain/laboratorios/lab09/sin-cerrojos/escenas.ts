/** Las escenas de la mesa `sin-cerrojos`, del CAS que se repite al lector que se duerme. */
import type { Escenario, Final } from '../../nucleo/motor.ts';
import { contenido, nodoEn } from './maquina.ts';
import { enumerar } from './textos.ts';
import type { Accion, Configuracion, Estado, Operacion, Recuperacion, Turno } from './tipos.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const SACAR: Operacion = { tipo: 'sacar' };
const LEER: Operacion = { tipo: 'leer' };
const meter = (valor: number): Operacion => ({ tipo: 'meter', valor });
const publicar = (valor: number): Operacion => ({ tipo: 'publicar', valor });

const hasta = (hilo: number, acabadas: number, ante?: Turno['ante']): Turno =>
  ante === undefined ? { hilo, acabadas } : { hilo, acabadas, ante };

/** Dos hilos meten a la vez en una pila, y el primero se para justo antes de cambiar la cabeza. Luego saca. */
const dosMeten: Configuracion = {
  estructura: 'pila',
  recuperacion: 'nunca',
  hilos: [[meter(2), SACAR, SACAR], [meter(3)]],
  inicial: [1],
  turnos: [hasta(1, 0, 'cambiar'), hasta(2, 1)],
};

/** El hilo 1 se para a medio sacar A. Entre tanto salen A y B, y la dirección de A vuelve con otro valor. */
const volverConLaMisma = (recuperacion: Recuperacion): Configuracion => ({
  estructura: 'pila',
  recuperacion,
  hilos: [[SACAR], [SACAR, meter(4)], [SACAR]],
  inicial: [1, 2, 3],
  turnos: [hasta(1, 0, 'cambiar'), hasta(2, 1), hasta(3, 1), hasta(2, 2), hasta(1, 1)],
});

const lectorYEscritor = (recuperacion: Recuperacion): Configuracion => ({
  estructura: 'publicado',
  recuperacion,
  hilos: [[LEER], [publicar(2)], [LEER]],
  inicial: [1],
  turnos: [hasta(1, 0, 'leer-valor'), hasta(2, 1), hasta(3, 0, 'leer-valor'), hasta(1, 1)],
});

const lectorDormido = (recuperacion: Recuperacion): Configuracion => ({
  estructura: 'publicado',
  recuperacion,
  hilos: [[LEER], [publicar(2), publicar(3), publicar(4), publicar(5)]],
  inicial: [1],
  turnos: [hasta(1, 0, 'leer-valor')],
  dormido: 1,
});

const devuelto = ({ marcha }: Estado, hilo: number): number | null | undefined =>
  marcha[hilo - 1]?.historia[0]?.resultado;

/** Lo que ha sacado un hilo, en orden. */
const sacados = ({ marcha }: Estado, hilo: number): readonly number[] =>
  marcha[hilo - 1]?.historia.flatMap(({ resultado }) => resultado ?? []) ?? [];

/** La dirección en la que está el nodo de un valor. */
const direccionDe = ({ nodos }: Estado, valor: number): string =>
  nodos.find((nodo) => nodo.valor === valor)?.direccion ?? '';

/** Si la cabeza ha quedado señalando un nodo liberado. */
const cabezaPerdida = ({ nodos, cabeza }: Estado): boolean => nodoEn(nodos, cabeza.a)?.estado === 'libre';

const lista = (valores: readonly number[]): string =>
  valores.length === 0 ? 'nada' : enumerar(valores.map(String));
const uno = ([{ estado }]: readonly [Final<Estado>, ...Final<Estado>[]]): Estado => estado;

export const escenas: readonly [Escena, ...Escena[]] = [
  {
    id: 'el-que-llega-tarde-repite',
    titulo: 'Dos hilos meten a la vez',
    invitacion:
      'Dos hilos meten un nodo a la vez, y después el primero saca dos. Mira qué encuentra al cambiar la cabeza.',
    configuracion: dosMeten,
    comparar: {
      rotulos: ['Con CAS', 'Escribiendo sin mirar'],
      configuracion: { ...dosMeten, sinMirar: true },
    },
    horizonte: 16,
    fotogramas: [0, 3, 4, 12],
    prediccion: {
      pregunta: '¿Encuentra el hilo 1, cuando saca, el 3 que ha metido el 2 mientras él estaba parado?',
      opciones: [
        'Sí, en las dos historias',
        'No, si escribe la cabeza sin mirar',
        'No, en ninguna de las dos',
      ],
      segun: 'las-dos-historias',
      correcta: ([mirando, sinMirar]) => {
        if (!sacados(mirando.estado, 1).includes(3)) return 2;
        return sacados(sinMirar.estado, 1).includes(3) ? 0 : 1;
      },
      explicacion: ([mirando, sinMirar]) =>
        `Con CAS saca ${lista(sacados(mirando.estado, 1))}, y sin mirar, ${lista(sacados(sinMirar.estado, 1))}. El CAS compara antes de escribir. Como la cabeza ya no es la que leyó, no la cambia: apunta su nodo al que ha encontrado y lo intenta otra vez.`,
    },
  },
  {
    id: 'cola-michael-scott',
    titulo: 'Un nodo y dos cambios',
    invitacion:
      'Meter en la cola son dos cambios: enlazar el nodo y mover el final. Para al hilo 1 entre los dos y sigue con el otro.',
    configuracion: {
      estructura: 'cola',
      recuperacion: 'nunca',
      hilos: [[meter(2)], [meter(3)]],
      inicial: [1],
      turnos: [hasta(1, 0, 'mover-final'), hasta(2, 1)],
    },
    horizonte: 20,
    fotogramas: [0, 5, 10, 15],
    prediccion: {
      pregunta: '¿Qué hace el hilo 2 si el 1 ha enlazado su nodo y se ha parado sin mover el final?',
      opciones: [
        'Espera a que el hilo 1 siga',
        'Mueve él el final y mete el suyo detrás',
        'Mete el suyo en el sitio del otro',
      ],
      segun: 'esta-historia',
      correcta: (finales) => {
        const [primero, segundo] = contenido(uno(finales)).slice(1);
        if (segundo === undefined) return primero === 3 ? 2 : 0;
        return primero === 2 ? 1 : 2;
      },
      explicacion: (finales) =>
        `La cola acaba con ${lista(contenido(uno(finales)))}. El hilo 2 ve que detrás del final hay un nodo, así que alguien se ha quedado a medias. Mueve el final y vuelve a empezar. Por eso un hilo parado no detiene a los demás.`,
    },
  },
  {
    id: 'leer-lo-borrado',
    titulo: 'Dos hilos sacan a la vez',
    invitacion:
      'Los dos hilos sacan, y cada uno libera su nodo en cuanto lo tiene. Para al hilo 1 en cada paso y mira cómo está el nodo que ha apuntado.',
    configuracion: {
      estructura: 'pila',
      recuperacion: 'inmediata',
      hilos: [[SACAR], [SACAR]],
      inicial: [1, 2],
      turnos: [hasta(1, 0, 'seguir'), hasta(2, 1)],
    },
    horizonte: 12,
    fotogramas: [0, 1, 5, 6],
    prediccion: {
      pregunta:
        '¿Puede estar ya liberado el nodo que el hilo 1 acaba de leer en la cabeza cuando vaya a mirarlo?',
      opciones: [
        'No, si lo ha leído es que estaba en la pila',
        'Sí, si otro lo saca y lo libera entre medias',
      ],
      segun: 'todas-las-historias',
      correcta: (finales) => (finales.some(({ estado }) => estado.rotura !== null) ? 1 : 0),
      explicacion: (finales) => {
        const [rotura] = finales
          .flatMap(({ estado }) => estado.rotura ?? [])
          .toSorted((una, otra) => una.hilo - otra.hilo);
        const ocurre =
          rotura === undefined
            ? 'Con esta forma de liberar no ocurre en ninguna historia.'
            : `Hay historias en las que el hilo ${rotura.hilo} mira detrás de ${rotura.direccion} cuando ya está liberado.`;
        return `Tener la dirección no impide que otro libere el nodo. ${ocurre} El CAS se habría dado cuenta de que la cabeza ha cambiado, pero viene después de mirar qué hay detrás. En un programa de verdad puede tardar mucho en verse, porque entre leer la cabeza y mirar detrás hay un par de instrucciones, y el otro hilo tiene que sacar y liberar justo ahí. Por eso cuesta tanto encontrarlo.`;
      },
    },
  },
  {
    id: 'todo-parece-igual',
    titulo: 'Parado justo antes del CAS',
    invitacion:
      'El hilo 1 ya sabe qué quiere poner en la cabeza. Deja que los otros saquen dos nodos y metan uno, y fíjate en qué dirección le dan.',
    configuracion: volverConLaMisma('inmediata'),
    horizonte: 20,
    fotogramas: [0, 2, 10, 12, 13],
    prediccion: {
      pregunta: '¿Se entera el CAS del hilo 1 de que la pila ha cambiado tres veces mientras estaba parado?',
      opciones: ['Sí, falla y vuelve a empezar', 'No, encuentra la misma dirección y acierta'],
      segun: 'esta-historia',
      correcta: (finales) => (cabezaPerdida(uno(finales)) ? 1 : 0),
      explicacion: (finales) => {
        const { cabeza } = uno(finales);
        return `Al 4 le han dado la dirección que tenía el 1, que se acababa de liberar. El CAS solo compara direcciones, y deja en la cabeza ${cabeza.a ?? 'nada'}, que ya está liberado. El 3 sigue en memoria y nadie llega a él. Se llama ABA: había A, hubo otra cosa y vuelve a haber A.`;
      },
    },
  },
  {
    id: 'un-numero-de-mas',
    titulo: 'Un número de más',
    invitacion:
      'La misma historia, con un número al lado de la cabeza que crece en cada cambio. Mira qué compara ahora el CAS.',
    configuracion: volverConLaMisma('contador'),
    comparar: {
      rotulos: ['Con contador', 'Solo la dirección'],
      configuracion: volverConLaMisma('inmediata'),
    },
    horizonte: 24,
    fotogramas: [0, 2, 12, 13],
    prediccion: {
      pregunta: '¿En cuál de las dos historias queda bien la pila, si la dirección vuelve a ser la misma?',
      opciones: ['Solo con el contador', 'En las dos', 'En ninguna'],
      segun: 'las-dos-historias',
      correcta: ([contando, sinContar]) => {
        if (cabezaPerdida(contando.estado)) return 2;
        return cabezaPerdida(sinContar.estado) ? 0 : 1;
      },
      explicacion: ([contando]) =>
        `La cabeza vuelve a tener la misma dirección, pero con otro número, y el CAS falla. Lo que queda guardado es ${lista(contenido(contando.estado))}. Con otro reparto, el hilo puede mirar detrás de un nodo ya liberado, y eso solo se puede permitir porque aquí los nodos no vuelven nunca al sistema.`,
    },
  },
  {
    id: 'estoy-mirando-esto',
    titulo: 'Estoy mirando esto',
    invitacion:
      'Antes de seguir un puntero, cada hilo lo anota donde lo ven todos. Mira qué pasa con el nodo que el hilo 1 tiene anotado.',
    configuracion: volverConLaMisma('peligro'),
    comparar: {
      rotulos: ['Con punteros de peligro', 'Liberando en el acto'],
      configuracion: volverConLaMisma('inmediata'),
    },
    horizonte: 32,
    fotogramas: [0, 4, 11, 18],
    prediccion: {
      pregunta:
        '¿Qué dirección le dan al hilo 2 si saca A, que el 1 tiene anotado, y luego pide un nodo para el 4?',
      opciones: ['A, que acaba de sacarlo él', 'Otra dirección'],
      segun: 'las-dos-historias',
      correcta: ([anotando]) => (direccionDe(anotando.estado, 4) === 'A' ? 0 : 1),
      explicacion: ([anotando, enElActo]) =>
        `Le dan ${direccionDe(anotando.estado, 4)}. A está retirado, pero no se libera mientras siga anotado, así que su dirección no puede volver a aparecer. Liberando en el acto le daban ${direccionDe(enElActo.estado, 4)}, y ahí empezaba el problema.`,
    },
  },
  {
    id: 'cuando-todos-hayan-pasado',
    titulo: 'Cuando todos hayan pasado',
    invitacion:
      'Un hilo cambia la configuración entera de una vez, y otros la están leyendo. Sigue al nodo viejo y mira a quién espera.',
    configuracion: lectorYEscritor('rcu'),
    comparar: {
      rotulos: ['Con RCU', 'Liberando en el acto'],
      configuracion: lectorYEscritor('inmediata'),
    },
    horizonte: 14,
    fotogramas: [0, 2, 5, 9],
    prediccion: {
      pregunta: '¿Qué lee el hilo 1, que ya tenía el puntero viejo cuando el 2 publica el nuevo?',
      opciones: [
        'El valor viejo, en las dos historias',
        'Con RCU, el valor viejo. Liberando en el acto, memoria liberada',
        'El valor nuevo, en las dos historias',
      ],
      segun: 'las-dos-historias',
      correcta: ([conRcu, enElActo]) => {
        if (devuelto(conRcu.estado, 1) !== 1) return 2;
        return enElActo.estado.rotura === null ? 0 : 1;
      },
      explicacion: ([conRcu]) =>
        `Con RCU, el hilo 1 lee ${devuelto(conRcu.estado, 1) ?? 'nada'} y el 3, que ha entrado después, ${devuelto(conRcu.estado, 3) ?? 'nada'}. El nodo viejo espera al hilo 1 y a nadie más: el 3 ya no podía llegar a él. Los lectores no esperan nunca, y toda la espera es de quien quiere liberar.`,
    },
  },
  {
    id: 'un-lector-dormido',
    titulo: 'Un lector dormido',
    invitacion:
      'El hilo 1 se ha dormido en mitad de una lectura y el 2 sigue cambiando la configuración. Cuenta los nodos que esperan, y mira qué pasa cuando despierta.',
    configuracion: lectorDormido('epocas'),
    comparar: {
      rotulos: ['Con épocas', 'Con punteros de peligro'],
      configuracion: lectorDormido('peligro'),
    },
    horizonte: 24,
    fotogramas: [0, 9, 15, 19],
    prediccion: {
      pregunta: '¿Cuántos nodos de memoria hacen falta para publicar cuatro veces mientras el hilo 1 duerme?',
      opciones: [
        'Cinco, en las dos historias',
        'Con épocas cinco, y con punteros de peligro tres',
        'Tres, en las dos historias',
      ],
      segun: 'las-dos-historias',
      correcta: ([epocas, peligro]) => {
        const [muchos, pocos] = [epocas.estado.nodos.length, peligro.estado.nodos.length];
        if (muchos === pocos) return muchos === 3 ? 2 : 0;
        return 1;
      },
      explicacion: ([epocas, peligro]) =>
        `Con épocas hacen falta ${epocas.estado.nodos.length} y con punteros de peligro, ${peligro.estado.nodos.length}. El hilo dormido no dice qué mira, solo que está dentro, así que la época se queda parada y los cuatro nodos viejos esperan sin poder usarse otra vez. Se liberan todos de golpe cuando despierta y sale. Con punteros de peligro ha dicho cuál es el suyo: solo espera ese, y los demás se liberan y se vuelven a usar. A cambio, cada lectura tiene que anotar y volver a comprobar.`,
    },
  },
  {
    id: 'libre',
    titulo: 'A tu manera',
    invitacion:
      'Elige la estructura, lo que hace cada hilo y cómo se liberan los nodos. Intenta que una operación devuelva algo imposible.',
    configuracion: { ...volverConLaMisma('epocas'), estructura: 'cola', turnos: [] },
    horizonte: 80,
    fotogramas: [0, 4],
  },
];
