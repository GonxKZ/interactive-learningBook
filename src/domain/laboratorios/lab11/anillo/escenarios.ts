/** Escenas de la mesa `lab11/anillo`, para `repartir-datos` y los capítulos que reparten datos o carga. */
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { cuantos, numero, porcentaje } from '../comun/texto.ts';
import {
  buscarServidor,
  cargaDe,
  cargaJusta,
  circuloActual,
  dentro,
  elMasCargado,
  perdidas,
} from './estado.ts';
import type { ConfiguracionDeAnillo, EstadoDeAnillo, ServidorInicial } from './estado.ts';
import { motorDeAnillo } from './motor.ts';
import type { AccionDeAnillo } from './motor.ts';
import { NOMBRES } from './reparto.ts';
import type { IdServidor } from './reparto.ts';

type EscenaDeAnillo = Escenario<ConfiguracionDeAnillo, EstadoDeAnillo, AccionDeAnillo>;

const FOTOS = 200;

const servidores = (
  puntos: number,
  primero: IdServidor,
  ...otros: readonly IdServidor[]
): readonly [ServidorInicial, ...ServidorInicial[]] => [
  { id: primero, puntos },
  ...otros.map((id) => ({ id, puntos })),
];

const cuatro = (puntos: number) => servidores(puntos, 'cadiz', 'lugo', 'soria', 'teruel');
const cinco = (puntos: number) => servidores(puntos, 'cadiz', 'lugo', 'soria', 'teruel', 'zamora');

const entra = (servidor: IdServidor, puntos: number) => ({ tipo: 'entrar', servidor, puntos }) as const;
const seRetira = (servidor: IdServidor) => ({ tipo: 'retirar', servidor }) as const;
const seCae = (servidor: IdServidor) => ({ tipo: 'caer', servidor }) as const;

const comun = { fotos: FOTOS, copias: 1, saltarRepetidos: true } as const;

/** «se pierden 24 fotos», «se pierde 1 foto», «no se pierde ninguna». */
function loPerdido(estado: EstadoDeAnillo): string {
  const cuantas = perdidas(estado);
  if (cuantas === 0) return 'no se pierde ninguna';
  return `${cuantas === 1 ? 'se pierde' : 'se pierden'} ${cuantos(cuantas, 'foto')}`;
}

/** La posición del valor más cercano a `medido`. Las opciones con cifras se eligen así. */
function masCercano(medido: number, candidatos: readonly number[]): number {
  let mejor = 0;
  candidatos.forEach((valor, orden) => {
    if (Math.abs(valor - medido) < Math.abs((candidatos[mejor] ?? 0) - medido)) mejor = orden;
  });
  return mejor;
}

/**
 * Cuántas veces lo justo mide, de media, el tramo más ancho cuando se echan `puntos` puntos al azar en un
 * círculo: 1 + 1/2 + … + 1/puntos. El contraste de `pruebas/lab11/anillo/` lo comprueba con miles de círculos.
 */
export const tramoMasAnchoEsperado = (puntos: number): number =>
  Array.from({ length: puntos }, (_, orden) => 1 / (orden + 1)).reduce((suma, parte) => suma + parte, 0);

/**
 * Desviación típica, en partes de lo justo, de lo que le toca del círculo a un servidor con `puntos` puntos
 * cuando hay `total` servidores iguales. Sale de que la suma de sus tramos sigue una distribución beta.
 */
export const desviacionEsperada = (total: number, puntos: number): number =>
  Math.sqrt((total - 1) / (total * puntos + 1));

/**
 * La misma desviación, pero de las fotos que guarda. A la de su trozo de círculo se suma la suerte de dónde cae
 * cada foto, que solo desaparece cuando hay muchísimas.
 */
export const desviacionDeFotosEsperada = (total: number, puntos: number, fotos: number): number =>
  Math.sqrt(desviacionEsperada(total, puntos) ** 2 * (1 - 1 / fotos) + (total - 1) / fotos);

const unoMasYSeMudanTodas: EscenaDeAnillo = {
  id: 'uno-mas-y-se-mudan-todas',
  titulo: 'Uno más y se mudan casi todas',
  invitacion:
    'Cuatro servidores guardan 200 fotos según el resto de dividir entre cuatro. Enciende el quinto y sigue a las fotos de cualquier servidor.',
  configuracion: {
    ...comun,
    reparto: 'resto',
    servidores: cuatro(1),
    ritmo: 'servidor',
    guion: [entra('zamora', 1)],
  },
  horizonte: 5,
  fotogramas: [0, 1, 2, 5],
  prediccion: {
    pregunta: '¿Cuántas de las 200 fotos cambian de sitio cuando llega el quinto servidor?',
    opciones: ['Unas 40, las que le tocan al nuevo', 'Unas 100, la mitad', 'Unas 160, cuatro de cada cinco'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => masCercano(estado.copiadas, [40, 100, 160]),
    explicacion: ([{ estado }]) =>
      `Han viajado ${numero(estado.copiadas)} fotos, y ${numero(estado.copiadasSinMotivo)} de ellas entre servidores que ya estaban. Al quinto le tocan unas 40 y parece que bastaría con moverlas, pero el resto de dividir entre cinco no se parece al de dividir entre cuatro. Una foto solo se queda donde estaba si los dos restos coinciden, y eso pasa con 4 de cada 20 números.`,
  },
};

const unoMasYSeMudanPocas: EscenaDeAnillo = {
  id: 'uno-mas-y-se-mudan-pocas',
  titulo: 'Uno más y se mudan pocas',
  invitacion:
    'Ahora manda el círculo: cada foto es del primer punto que encuentra al avanzar. Pon los puntos de Zamora de uno en uno y mira de quién es el trozo que se lleva cada uno.',
  configuracion: {
    ...comun,
    reparto: 'circulo',
    servidores: cuatro(8),
    ritmo: 'punto',
    guion: [entra('zamora', 8)],
  },
  comparar: {
    rotulos: ['Con el círculo', 'Con el resto'],
    configuracion: {
      ...comun,
      reparto: 'resto',
      servidores: cuatro(8),
      ritmo: 'punto',
      guion: [entra('zamora', 8)],
    },
  },
  horizonte: 9,
  fotogramas: [0, 2, 5, 9],
  prediccion: {
    pregunta: '¿Se mueve alguna foto de un servidor que ya estaba a otro que también estaba?',
    opciones: [
      'Sí, en las dos historias',
      'Con el círculo ninguna, con el resto sí',
      'En ninguna de las dos',
    ],
    segun: 'las-dos-historias',
    correcta: ([circulo, resto]) => {
      if (circulo.estado.copiadasSinMotivo > 0) return 0;
      return resto.estado.copiadasSinMotivo > 0 ? 1 : 2;
    },
    explicacion: ([circulo, resto]) =>
      `Con el círculo viajan ${numero(circulo.estado.copiadas)} fotos y ${circulo.estado.copiadasSinMotivo === 0 ? 'todas van a Zamora' : `${numero(circulo.estado.copiadasSinMotivo)} van a servidores que ya estaban`}. Un punto nuevo solo parte en dos el tramo donde cae, y los demás ni se enteran. Con el resto viajan ${numero(resto.estado.copiadas)}, y ${numero(resto.estado.copiadasSinMotivo)} se cruzan entre servidores que no han cambiado en nada.`,
  },
};

const deUnoEnUno = (puntos: number): ConfiguracionDeAnillo => ({
  ...comun,
  reparto: 'circulo',
  servidores: servidores(puntos, 'cadiz'),
  ritmo: 'golpe',
  guion: [entra('lugo', puntos), entra('soria', puntos), entra('teruel', puntos), entra('zamora', puntos)],
});

const malRepartido: EscenaDeAnillo = {
  id: 'mal-repartido',
  titulo: 'El azar reparte mal con pocos puntos',
  invitacion:
    'Cádiz empieza con las 200 fotos. Mete a los demás, cada uno con un solo punto en el círculo, y mira cuántas acaba guardando cada servidor.',
  configuracion: deUnoEnUno(1),
  horizonte: 4,
  fotogramas: [0, 1, 4],
  prediccion: {
    pregunta: '¿Cuántas de las 200 fotos acabará guardando el más cargado de los cinco?',
    opciones: ['Unas 40, como los demás', 'Unas 80, el doble', 'Unas 160, casi todas'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => masCercano(elMasCargado(estado)?.carga ?? 0, [40, 80, 160]),
    explicacion: ([{ estado }]) => {
      const peor = elMasCargado(estado);
      const total = dentro(estado).length;
      if (peor === null) return 'No queda ningún servidor en pie.';
      return `${NOMBRES[peor.servidor]} acaba con ${numero(peor.carga)}, ${numero(peor.veces, 2)} veces lo que le tocaría. El MD5 pone cada punto en un sitio cualquiera, y ${total} puntos sueltos dejan tramos muy desiguales: de media, el tramo más ancho mide ${numero(tramoMasAnchoEsperado(total), 2)} veces lo justo. Se suele pensar que el azar iguala, y lo hace cuando hay muchos puntos.`;
    },
  },
};

const cienPuntosPorServidor: EscenaDeAnillo = {
  id: 'cien-puntos-por-servidor',
  titulo: 'Cien puntos por servidor',
  invitacion:
    'Los mismos cinco servidores entran en el mismo orden. En una historia cada nombre da cien puntos y en la otra da uno. Compara cuánto guarda cada uno al final.',
  configuracion: deUnoEnUno(100),
  comparar: { rotulos: ['Cien puntos', 'Un punto'], configuracion: deUnoEnUno(1) },
  horizonte: 4,
  fotogramas: [0, 1, 4],
  prediccion: {
    pregunta: '¿Cuánto se pasa el más cargado de lo que le tocaría, con cien puntos por servidor?',
    opciones: [
      'Nada, el reparto sale clavado',
      'Un poco, menos de la cuarta parte',
      'Tanto como con un punto, porque el azar es el mismo',
    ],
    segun: 'las-dos-historias',
    correcta: ([cien, uno]) => {
      const [conCien, conUno] = [elMasCargado(cien.estado), elMasCargado(uno.estado)];
      if (conCien === null || conUno === null || conCien.veces >= conUno.veces) return 2;
      return conCien.veces === 1 ? 0 : 1;
    },
    explicacion: ([cien, uno]) => {
      const [conCien, conUno] = [elMasCargado(cien.estado), elMasCargado(uno.estado)];
      const total = dentro(cien.estado).length;
      if (conCien === null || conUno === null) return 'No queda ningún servidor en pie.';
      const fotos = cien.estado.guarda.length;
      const deFotos = desviacionDeFotosEsperada(total, 100, fotos);
      const suerte = conCien.veces - 1 < deFotos ? ', así que aquí ha salido mejor de lo normal' : '';
      return `El más cargado guarda ${numero(conCien.carga)} fotos, ${numero(conCien.veces, 2)} veces lo que le tocaría. Con un punto eran ${numero(conUno.carga)}, ${numero(conUno.veces, 2)} veces. Cada servidor suma ahora cien tramos, unos anchos y otros estrechos, y al sumarlos se compensan. No llega a salir exacto: con cien puntos, lo normal es que el trozo de círculo de cada uno se desvíe un ${porcentaje(desviacionEsperada(total, 100), 1)}, y con uno solo, un ${porcentaje(desviacionEsperada(total, 1), 1)}. Con solo ${numero(fotos)} fotos hay que sumar la suerte de dónde cae cada una, y lo normal es que se desvíen un ${porcentaje(deFotos, 1)}${suerte}.`;
    },
  },
};

const seRetiraCadiz = (puntos: number): ConfiguracionDeAnillo => ({
  ...comun,
  reparto: 'circulo',
  servidores: cinco(puntos),
  ritmo: 'servidor',
  guion: [seRetira('cadiz')],
});

/** Cuántos servidores guardan más fotos ahora que al empezar esa historia. */
function cuantosGuardanMas(estado: EstadoDeAnillo, configuracion: ConfiguracionDeAnillo): number {
  const antes = motorDeAnillo.iniciar(configuracion);
  return dentro(estado).filter(({ id }) => cargaDe(estado, id) > cargaDe(antes, id)).length;
}

const seVaUnoYLoPagaOtro: EscenaDeAnillo = {
  id: 'se-va-uno-y-lo-paga-otro',
  titulo: 'Se va uno y lo paga otro',
  invitacion:
    'Cádiz se retira y tiene que entregar todas sus fotos. Fíjate en quién las recibe en cada historia. Después vuelve atrás y tira a Cádiz antes de que acabe de entregarlas.',
  configuracion: seRetiraCadiz(1),
  comparar: { rotulos: ['Un punto', 'Cien puntos'], configuracion: seRetiraCadiz(100) },
  horizonte: 5,
  fotogramas: [0, 1, 2],
  prediccion: {
    pregunta: '¿Quién se queda con las fotos del servidor que se va?',
    opciones: [
      'Se reparten entre los cuatro que quedan, en las dos historias',
      'Con un punto, un solo vecino. Con cien, entre los cuatro',
      'Un solo vecino, en las dos historias',
    ],
    segun: 'las-dos-historias',
    correcta: ([uno, cien]) => {
      if (cuantosGuardanMas(uno.estado, seRetiraCadiz(1)) > 1) return 0;
      return cuantosGuardanMas(cien.estado, seRetiraCadiz(100)) > 1 ? 1 : 2;
    },
    explicacion: ([uno, cien]) => {
      const [conUno, conCien] = [elMasCargado(uno.estado), elMasCargado(cien.estado)];
      if (conUno === null || conCien === null) return 'No queda ningún servidor en pie.';
      return `Con un punto, el tramo entero de Cádiz pasa al punto siguiente, que es de ${NOMBRES[conUno.servidor]}: acaba con ${numero(conUno.carga)} de las 200 fotos, ${numero(conUno.veces, 2)} veces lo que le tocaría. Si Cádiz se hubiera caído por exceso de trabajo, el siguiente sería ${NOMBRES[conUno.servidor]}. Con cien puntos, sus tramos lindan con los de todos y el que más guarda se queda en ${numero(conCien.carga)}.`;
    },
  },
};

const seCaeUno = (servidor: IdServidor, copias: number): ConfiguracionDeAnillo => ({
  ...comun,
  copias,
  reparto: 'circulo',
  servidores: cinco(8),
  ritmo: 'servidor',
  guion: [seCae(servidor)],
});

const tresCopias: EscenaDeAnillo = {
  id: 'tres-copias',
  titulo: 'Tres copias en los tres siguientes',
  invitacion:
    'Cada foto se guarda en los tres primeros servidores distintos que encuentra al avanzar. Soria se cae sin avisar. Mira qué hacen los demás, y prueba a tirar otro antes de que terminen.',
  configuracion: seCaeUno('soria', 3),
  comparar: { rotulos: ['Tres copias', 'Una copia'], configuracion: seCaeUno('soria', 1) },
  horizonte: 5,
  fotogramas: [0, 1, 3, 5],
  prediccion: {
    pregunta:
      '¿En qué historia se pierden fotos, si Soria se cae de golpe y no le da tiempo a entregar nada?',
    opciones: ['En las dos', 'Solo en la que guarda una copia', 'En ninguna, el círculo las recoloca'],
    segun: 'las-dos-historias',
    correcta: ([tres, una]) => {
      if (perdidas(tres.estado) > 0) return 0;
      return perdidas(una.estado) > 0 ? 1 : 2;
    },
    explicacion: ([tres, una]) =>
      `Con una copia ${loPerdido(una.estado)}. El círculo dice a quién le tocan ahora, pero no puede devolver lo que solo estaba en Soria. Con tres copias ${loPerdido(tres.estado)}: los que quedan rehacen ${cuantos(tres.estado.copiadas, 'copia')} a partir de las que siguen en pie.`,
  },
};

const conDosCopias = (saltarRepetidos: boolean): ConfiguracionDeAnillo => ({
  ...seCaeUno('lugo', 2),
  saltarRepetidos,
});

const dosCopiasUnaMaquina: EscenaDeAnillo = {
  id: 'dos-copias-una-maquina',
  titulo: 'Dos copias en la misma máquina',
  invitacion:
    'Se guardan dos copias en los dos puntos siguientes, sin mirar de quién son. Busca una foto con las dos copias en Lugo y después deja que Lugo se caiga.',
  configuracion: conDosCopias(false),
  comparar: {
    rotulos: ['Los dos puntos siguientes', 'Los dos servidores siguientes'],
    configuracion: conDosCopias(true),
  },
  horizonte: 5,
  fotogramas: [0, 1, 2],
  prediccion: {
    pregunta: '¿Se puede perder alguna foto, si hay dos copias de cada una y se cae un solo servidor?',
    opciones: [
      'No, para eso son dos copias',
      'Sí, si no se mira que los dos puntos sean de máquinas distintas',
      'Sí, en las dos historias',
    ],
    segun: 'las-dos-historias',
    correcta: ([puntos, maquinas]) => {
      if (perdidas(maquinas.estado) > 0) return 2;
      return perdidas(puntos.estado) > 0 ? 1 : 0;
    },
    explicacion: ([puntos, maquinas]) =>
      `Cuando se cogen los dos puntos siguientes sin mirar, ${loPerdido(puntos.estado)}: los dos puntos eran de Lugo. Con ocho puntos por servidor es fácil que dos seguidos sean del mismo. Saltándose los repetidos ${loPerdido(maquinas.estado)}. Dynamo construye así su lista de preferencia.`,
  },
};

const elDobleDeDisco: EscenaDeAnillo = {
  id: 'el-doble-de-disco',
  titulo: 'Uno con el doble de disco',
  invitacion:
    'Cádiz, Lugo y Soria tienen 80 puntos cada uno. Entra Zamora, que tiene el doble de disco, con 160. Mira qué parte de las fotos se lleva.',
  configuracion: {
    ...comun,
    reparto: 'circulo',
    servidores: servidores(80, 'cadiz', 'lugo', 'soria'),
    ritmo: 'servidor',
    guion: [entra('zamora', 160)],
  },
  horizonte: 4,
  fotogramas: [0, 1, 4],
  prediccion: {
    pregunta:
      '¿Qué parte de las fotos se lleva Zamora, con el doble de puntos que cada uno de los otros tres?',
    opciones: ['La cuarta parte, porque son cuatro', 'Dos de cada cinco', 'La mitad'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) =>
      masCercano(cargaDe(estado, 'zamora') / estado.guarda.length, [1 / 4, 2 / 5, 1 / 2]),
    explicacion: ([{ estado }]) =>
      `Zamora guarda ${numero(cargaDe(estado, 'zamora'))} de las ${numero(estado.guarda.length)} fotos, y le tocarían ${numero(cargaJusta(estado, 'zamora'))}. Es fácil decir la mitad, por lo del doble. Pero en el círculo hay ${numero(circuloActual(estado).length)} puntos y suyos son ${numero(buscarServidor(estado, 'zamora')?.puntos ?? 0)}: tiene el doble que cada uno de los otros, y los otros son tres.`,
  },
};

const vaYVuelve: ConfiguracionDeAnillo = {
  ...comun,
  reparto: 'circulo',
  servidores: cuatro(8),
  ritmo: 'servidor',
  guion: [seRetira('soria'), entra('soria', 8)],
};

const seVaYVuelve: EscenaDeAnillo = {
  id: 'se-va-y-vuelve',
  titulo: 'Se va y vuelve',
  invitacion:
    'Soria se retira para que le cambien un ventilador y después vuelve a entrar con el disco vacío. Apunta qué fotos tenía y mira cuáles le devuelven.',
  configuracion: vaYVuelve,
  horizonte: 9,
  fotogramas: [0, 4, 8],
  prediccion: {
    pregunta: '¿Qué fotos le tocan a Soria cuando vuelve con el mismo nombre?',
    opciones: [
      'Las mismas que tenía',
      'Otras tantas, pero distintas',
      'Solo las que lleguen a partir de ahora',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const alPrincipio = motorDeAnillo.iniciar(vaYVuelve).guarda;
      const cambiadas = estado.guarda.filter(([quien], foto) => quien !== alPrincipio[foto]?.[0]).length;
      if (cambiadas === 0) return 0;
      return estado.guarda.some(([quien]) => quien === 'soria') ? 1 : 2;
    },
    explicacion: ([{ estado }]) => {
      const alPrincipio = motorDeAnillo.iniciar(vaYVuelve).guarda;
      const iguales = estado.guarda.filter(([quien], foto) => quien === alPrincipio[foto]?.[0]).length;
      const todas = estado.guarda.length;
      const recuento =
        iguales === todas
          ? `Las ${numero(todas)} fotos acaban`
          : `${numero(iguales)} de las ${numero(todas)} fotos acaban`;
      return `${recuento} en el servidor donde empezaron. Los puntos salen del MD5 del nombre, y Soria se sigue llamando igual, así que vuelve a caer en los mismos sitios. No hace falta que nadie apunte qué tenía.`;
    },
  },
};

const libre: EscenaDeAnillo = {
  id: 'libre',
  titulo: 'A tu manera',
  invitacion:
    'Elige el reparto, los puntos y las copias. Mete, retira y tira servidores, y mira cuántas copias viajan y si se pierde alguna foto.',
  configuracion: {
    fotos: FOTOS,
    copias: 2,
    saltarRepetidos: true,
    reparto: 'circulo',
    servidores: cuatro(16),
    ritmo: 'servidor',
    guion: [entra('zamora', 16), seCae('lugo'), entra('burgos', 32), seRetira('cadiz')],
  },
  horizonte: 40,
  fotogramas: [0],
};

export const escenariosDeAnillo: readonly [EscenaDeAnillo, ...EscenaDeAnillo[]] = [
  unoMasYSeMudanTodas,
  unoMasYSeMudanPocas,
  malRepartido,
  cienPuntosPorServidor,
  seVaUnoYLoPagaOtro,
  tresCopias,
  dosCopiasUnaMaquina,
  elDobleDeDisco,
  seVaYVuelve,
  libre,
];
