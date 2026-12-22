/** Las situaciones preparadas que cita el capítulo. */
import type { Escenario } from '../../laboratorios/nucleo/motor.ts';
import type { Maquina } from './maquina.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';
import { repartoDe } from './piezas.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const deLaDeclaracion = (maquina: Maquina, declaracion: string) =>
  maquina.objetos.filter((objeto) => objeto.declaracion === declaracion);

const dosLlamadas: Escena = {
  id: 'dos-llamadas',
  titulo: 'Un nombre y dos objetos',
  invitacion:
    '`main` llama dos veces a `contar`. Tira de la cinta del tiempo y mira cuántas barras aparecen a la altura de la `x`.',
  configuracion: { clase: 'programa', programa: 'dos-llamadas' },
  horizonte: 15,
  fotogramas: [0, 5, 9, 15],
  prediccion: {
    pregunta: '¿Qué imprime la segunda llamada a `contar`?',
    opciones: ['1, como la primera', '2, porque sigue contando'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => (estado.maquina.salida[1] === estado.maquina.salida[0] ? 0 : 1),
    explicacion: ([{ estado }]) => {
      const cuantas = deLaDeclaracion(estado.maquina, 'contar/0').length;
      return `Imprime \`${estado.maquina.salida[1] ?? ''}\`. Han existido ${cuantas} \`x\` distintas, una por llamada, y la segunda empieza de cero sin saber nada de la primera.`;
    },
  },
};

const recuerda: Escena = {
  id: 'recuerda',
  titulo: 'Una variable que recuerda',
  invitacion: 'La misma idea con `static` y cuatro llamadas. Compara la barra de `x` con las de antes.',
  configuracion: { clase: 'programa', programa: 'recuerda' },
  horizonte: 27,
  fotogramas: [0, 6, 12, 27],
  prediccion: {
    pregunta: '¿Cuántas barras tendrá `x` cuando hayan acabado las cuatro llamadas?',
    opciones: [
      'Cuatro, una por llamada',
      'Una, que empieza en la primera llamada',
      'Una, que empieza antes de que arranque `main`',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const equis = deLaDeclaracion(estado.maquina, 'azar/0');
      return equis.length > 1 ? 0 : equis[0]?.sitio.desde === 0 ? 2 : 1;
    },
    explicacion: ([{ estado }]) => {
      const [x] = deLaDeclaracion(estado.maquina, 'azar/0');
      return `Hay ${deLaDeclaracion(estado.maquina, 'azar/0').length}, y dura del paso ${x?.sitio.desde ?? 0} al ${x?.sitio.hasta ?? 0}, el programa entero. \`static\` no cambia dónde se ve el nombre. Cambia cuánto dura lo que nombra.`;
    },
  },
};

/** El paso en el que el piloto devuelve `a`, que sigue teniendo a `b` encima. */
function alDevolverElPrimero({ maquina }: Estado) {
  const primero = maquina.objetos.find(({ tipo }) => tipo === 'bytes');
  const paso = primero?.sitio.hasta ?? 0;
  return { antes: repartoDe(maquina, paso - 1), despues: repartoDe(maquina, paso) };
}

const parentesis: Escena = {
  id: 'parentesis',
  titulo: 'Barras que encajan y barras que se cruzan',
  invitacion:
    'Pide tres bloques y devuélvelos en el orden que quieras. Fíjate en la marca y en lo que queda debajo.',
  configuracion: { clase: 'parentesis', zona: 'dinamica' },
  preparacion: [{ tipo: 'paso' }],
  horizonte: 8,
  fotogramas: [0, 2, 3, 4, 6],
  prediccion: {
    pregunta: '¿Qué hace la marca si pides `a`, pides `b` y liberas `a`?',
    opciones: [
      'Baja lo que ocupaba `a`',
      'Se queda donde estaba, y debajo queda un hueco',
      'Baja, porque `b` se corre para tapar el hueco',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const { antes, despues } = alDevolverElPrimero(estado);
      if (despues.marca === antes.marca) return 1;
      return despues.huecos.length === 0 ? 2 : 0;
    },
    explicacion: ([{ estado }]) => {
      const { despues } = alDevolverElPrimero(estado);
      const libres = despues.huecos.reduce((total, { bytes }) => total + bytes, 0);
      return `Sigue en ${despues.marca} bytes, con ${libres} libres debajo. \`b\` no se puede mover, porque el programa guarda su dirección. Para volver a usar ese hueco, alguien tiene que apuntar que existe.`;
    },
  },
};

const solar: Escena = {
  id: 'solar',
  titulo: 'Un sitio y dos vidas',
  invitacion:
    'Dos faros se construyen uno detrás de otro en los mismos bytes. Mira el contorno de la barra y su relleno.',
  configuracion: { clase: 'programa', programa: 'solar' },
  horizonte: 24,
  fotogramas: [0, 5, 10, 16, 24],
  prediccion: {
    pregunta: '¿Qué hay en `solar` desde que se apaga el primer faro hasta que se enciende el segundo?',
    opciones: ['Nada: el sitio se ha devuelto', 'El primer faro, apagado', 'Un sitio reservado y vacío'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const [sitio] = deLaDeclaracion(estado.maquina, 'archivo/0');
      const [uno, otro] = estado.maquina.objetos.filter(({ tipo }) => tipo === 'Faro');
      const [seApaga, seEnciende] = [uno?.vida?.hasta ?? 0, otro?.vida?.desde ?? 0];
      if (sitio === undefined || (sitio.sitio.hasta ?? Infinity) < seEnciende) return 0;
      return seApaga < seEnciende ? 2 : 1;
    },
    explicacion: ([{ estado }]) => {
      const [uno, otro] = estado.maquina.objetos.filter(({ tipo }) => tipo === 'Faro');
      return `Del paso ${uno?.vida?.hasta ?? 0} al ${otro?.vida?.desde ?? 0} no vive nadie allí, y los bytes siguen reservados. Que haya sitio no significa que haya un objeto dentro.`;
    },
  },
};

const conFugas = ({ maquina }: Estado): boolean =>
  maquina.objetos.some(({ inalcanzableDesde }) => inalcanzableDesde !== null);

const colganteYFuga: Escena = {
  id: 'colgante-y-fuga',
  titulo: 'Una flecha sin barra y una barra sin flecha',
  invitacion: 'Los dos accidentes, con el mismo eje de tiempo. Busca en cada uno qué falta.',
  configuracion: { clase: 'programa', programa: 'colgante' },
  comparar: {
    rotulos: ['Puntero colgante', 'Fuga'],
    configuracion: { clase: 'programa', programa: 'fuga' },
  },
  horizonte: 15,
  fotogramas: [0, 4, 6, 7],
  prediccion: {
    pregunta: '¿En cuál de los dos programas queda algo vivo a lo que ya no se puede llegar?',
    opciones: ['En el del puntero colgante', 'En el de la fuga', 'En los dos'],
    segun: 'las-dos-historias',
    correcta: ([colgante, fuga]) => (conFugas(colgante.estado) ? (conFugas(fuga.estado) ? 2 : 0) : 1),
    explicacion: ([colgante, fuga]) => {
      const perdidos = [colgante, fuga].map(
        ({ estado }) =>
          estado.maquina.objetos.filter(({ inalcanzableDesde }) => inalcanzableDesde !== null).length,
      );
      return `En el de la fuga quedan ${perdidos[1] ?? 0} trozos de memoria sin nadie que guarde su dirección. En el otro quedan ${perdidos[0] ?? 0}: allí pasa lo contrario, porque la dirección se conserva y lo que ha muerto es la \`x\`.`;
    },
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Como tú quieras',
  invitacion:
    'Elige dónde se declara la variable, cómo, qué devuelve la función y quién libera. Si algo no compila, verás qué dice el compilador.',
  configuracion: {
    clase: 'libre',
    lenguaje: 'c',
    lugar: 'dentro',
    como: 'corriente',
    empieza: 'con-un-numero',
    devuelve: 'valor',
    libera: false,
  },
  horizonte: 40,
  fotogramas: [0, 5, 15],
};

export const escenas = [dosLlamadas, recuerda, parentesis, solar, colganteYFuga, libre] as const;
