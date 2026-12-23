/** Las escenas de la mesa `intercalar`, de la suma que se pierde a la regla que la norma escribió mal. */
import type { Escenario, Final } from '../../nucleo/motor.ts';
import { CARRERA, desenlace } from './ejecucion.ts';
import { compararFinales } from './exploracion.ts';
import type { Regla } from './ordenes.ts';
import type { Programa } from './programa.ts';
import {
  bandera,
  cadena,
  contador,
  cruzados,
  dekker,
  dosMiradas,
  dosTestigos,
  EN_FILA,
  enMedioDeDos,
  giratorio,
  mensaje,
  RELAJADO,
  releyendoLoSuyo,
  SINCRONIZADO,
  sumarSinAtomicos,
} from './programas.ts';
import { enumerar } from './textos.ts';
import type { Accion, Configuracion, Estado } from './tipos.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const jugar = (programa: Programa, metas: readonly string[], regla: Regla = 'cpp'): Configuracion => ({
  programa,
  regla,
  metas,
});

/** Los finales distintos de unas historias, ordenados. */
const distintos = (finales: readonly Final<Estado>[]): readonly string[] =>
  [...new Set(finales.map(({ estado }) => desenlace(estado.programa, estado.ejecucion)))].sort(
    compararFinales,
  );

const hayCarrera = (finales: readonly Final<Estado>[]): boolean => distintos(finales).includes(CARRERA);

const sale = (finales: readonly Final<Estado>[], final: string): boolean =>
  distintos(finales).includes(final);

/** Los valores que puede tener una variable o un registro al acabar. */
const valoresDe = (finales: readonly Final<Estado>[], nombre: string): readonly number[] =>
  distintos(finales).flatMap((final) => {
    const valor = new RegExp(`(?:^|, )${nombre} = (\\d+)`, 'u').exec(final)?.[1];
    return valor === undefined ? [] : [Number(valor)];
  });

const codigoDe = (textos: readonly string[]): readonly string[] => textos.map((texto) => `\`${texto}\``);

/** Cómo acaba una historia, dentro de una frase. */
const comoAcaba = (final: Final<Estado>): string =>
  hayCarrera([final]) ? 'una carrera de datos' : codigoDe(distintos([final])).join();

const LOS_DOS_CEROS = 'r1 = 0, r2 = 0';
/** Cada uno ve lo suyo y no lo del otro. */
const EN_CONTRA = 'r1 = 1, r2 = 0, r3 = 1, r4 = 0';
const BANDERA_SIN_DATO = 'r1 = 1, r2 = 0';

// Lo que busca el piloto en cada escena: primero lo que la escena quiere enseñar y, si no puede salir, lo
// que más se le parece. Así las dos historias de una comparación van iguales hasta el paso que las separa.
const SUMAR = [CARRERA, 'n = 2'];
const PUBLICAR = [CARRERA, 'r1 = 1, r2 = 42'];
const DATO_VIEJO = [BANDERA_SIN_DATO, 'r1 = 1, r2 = 1'];
const CRUZARSE = [LOS_DOS_CEROS, 'r1 = 0, r2 = 1'];
const ENTRAR = [CARRERA, 'r1 = 0, r2 = 1'];
const ENCADENAR = [CARRERA, 'r1 = 1, r2 = 1, r3 = 42'];
const DETRAS_DE_LA_SUMA = [CARRERA, 'r1 = 2, r2 = 42'];
const DISCREPAR = [EN_CONTRA, 'r1 = 1, r2 = 0, r3 = 1, r4 = 1'];

export const escenas: readonly [Escena, ...Escena[]] = [
  {
    id: 'sumar-sin-atomicos',
    titulo: 'Dos hilos suman a la vez',
    invitacion:
      'Cada hilo lee `n`, le suma uno y lo guarda. Haz avanzar a uno y a otro en el orden que quieras y mira hasta dónde llegas.',
    configuracion: jugar(sumarSinAtomicos(false), SUMAR),
    comparar: {
      rotulos: ['Sin `mutex`', 'Con `mutex`'],
      configuracion: jugar(sumarSinAtomicos(true), SUMAR),
    },
    horizonte: 8,
    fotogramas: [0, 1, 2],
    prediccion: {
      pregunta: '¿Cuánto puede valer `n` cuando acaben los dos?',
      opciones: ['Siempre 2', '1 o 2, según cómo se crucen', 'Nada: C++ no le da ningún significado'],
      segun: 'todas-las-historias',
      correcta: (finales) => {
        if (hayCarrera(finales)) return 2;
        return valoresDe(finales, 'n').length === 1 ? 0 : 1;
      },
      explicacion: (finales) =>
        `Acaban en una carrera de datos ${finales.filter((final) => hayCarrera([final])).length} de las ${finales.length} historias que salen. Contar los cruces a mano da 1 o 2, y eso valdría si cada línea fuera indivisible y todos vieran la memoria al día. Con variables normales C++ no promete ni una cosa ni la otra, y el compilador trabaja contando con que no hay carreras.`,
    },
  },
  {
    id: 'contador-con-carrera',
    titulo: 'Tres sumas cada uno',
    invitacion:
      'Ahora `n` es atómica y no hay carrera de datos, pero cada suma sigue siendo una lectura y una escritura. Intenta que se pierdan todas las que puedas.',
    configuracion: jugar(contador(3, false), ['n = 2']),
    comparar: {
      rotulos: ['Leer y luego guardar', 'Con `fetch_add`'],
      configuracion: jugar(contador(3, true), ['n = 2']),
    },
    horizonte: 12,
    fotogramas: [0, 1, 6, 10, 12],
    prediccion: {
      pregunta: '¿Cuál es el valor más bajo con el que puede acabar `n`?',
      opciones: ['1', '2', '3', '6'],
      segun: 'todas-las-historias',
      correcta: (finales) => ['1', '2', '3', '6'].indexOf(String(Math.min(...valoresDe(finales, 'n')))),
      explicacion: (finales) => {
        const valores = valoresDe(finales, 'n');
        return `Puede acabar en ${enumerar(valores.map(String), 'o')}. Es fácil pensar que cada suma de un hilo pisa como mucho una del otro y quedarse en 3. Pero un hilo puede leer el 0 al principio, dejar que el otro haga dos sumas y guardar su 1 encima. El otro lee ese 1 para su última suma y la guarda cuando el primero ya ha terminado: ${Math.min(...valores)}.`;
      },
    },
  },
  {
    id: 'la-bandera',
    titulo: 'Publicar un dato y levantar una bandera',
    invitacion:
      'El hilo 1 prepara un dato normal y luego levanta una bandera atómica. Haz avanzar al hilo 2 cuando la bandera ya esté levantada y mira qué flecha aparece.',
    configuracion: jugar(bandera(SINCRONIZADO), PUBLICAR),
    comparar: {
      rotulos: ['Con `release` y `acquire`', 'Con `relaxed`'],
      configuracion: jugar(bandera(RELAJADO), PUBLICAR),
    },
    horizonte: 4,
    fotogramas: [0, 2, 3, 4],
    prediccion: {
      pregunta: '¿Qué pasa si la bandera es `relaxed` y el hilo 2 la ve levantada?',
      opciones: ['Lee el 42, que se guardó antes', 'Lee un 0 o un 42', 'Hay una carrera de datos'],
      segun: 'las-dos-historias',
      correcta: ([, relajada]) => {
        if (hayCarrera([relajada])) return 2;
        return valoresDe([relajada], 'r2').includes(42) ? 0 : 1;
      },
      explicacion: ([con, sin]) =>
        `Con \`release\` y \`acquire\` la historia acaba en ${comoAcaba(con)}, y con \`relaxed\`, en ${comoAcaba(sin)}. El dato se guarda antes que la bandera en las dos, pero ese orden es cosa del hilo 1. Para que valga también en el hilo 2, leer la bandera tiene que sincronizarlos, y \`relaxed\` no sincroniza.`,
    },
  },
  {
    id: 'paso-de-mensaje',
    titulo: 'Un mensaje y su bandera',
    invitacion:
      'Aquí el dato también es atómico, así que no hay carreras. Haz que el hilo 2 vea la bandera levantada y elige luego qué dato lee.',
    configuracion: jugar(mensaje(RELAJADO), DATO_VIEJO),
    comparar: {
      rotulos: ['Con `relaxed`', 'Con `release` y `acquire`'],
      configuracion: jugar(mensaje(SINCRONIZADO), DATO_VIEJO),
    },
    horizonte: 4,
    fotogramas: [0, 2, 4],
    prediccion: {
      pregunta: '¿Puede ver el hilo 2 la bandera levantada y después un 0 en el dato?',
      opciones: ['No, el dato se escribió antes', 'Sí, puede'],
      segun: 'todas-las-historias',
      correcta: (finales) => (sale(finales, BANDERA_SIN_DATO) ? 1 : 0),
      explicacion: (finales) =>
        `Los finales posibles son ${enumerar(codigoDe(distintos(finales)))}. Con \`relaxed\`, cada variable va por su cuenta: hay un orden para las escrituras de \`dato\` y otro para las de \`listo\`, y haber visto lo último de una no obliga a haber visto lo último de la otra.`,
    },
  },
  {
    id: 'una-valla-en-medio',
    titulo: 'Una valla en medio',
    invitacion:
      'Cada hilo levanta su mano, pasa una valla y mira si el otro la ha levantado. Busca una historia en la que ninguno vea al otro.',
    configuracion: jugar(cruzados(RELAJADO, 'acq_rel'), CRUZARSE),
    comparar: {
      rotulos: ['Valla `acq_rel`', 'Valla `seq_cst`'],
      configuracion: jugar(cruzados(RELAJADO, 'seq_cst'), CRUZARSE),
    },
    horizonte: 6,
    fotogramas: [0, 2, 4, 6],
    prediccion: {
      pregunta: '¿Pueden leer los dos un 0 con una valla `acq_rel` entre la escritura y la lectura?',
      opciones: ['No, la valla las separa', 'Sí, pueden'],
      segun: 'todas-las-historias',
      correcta: (finales) => (sale(finales, LOS_DOS_CEROS) ? 1 : 0),
      explicacion: (finales) =>
        `Los finales posibles son ${enumerar(codigoDe(distintos(finales)))}. La valla \`acq_rel\` ordena lo que cada hilo ha leído antes y lo que escriba después, justo al revés de lo que hace falta aquí. Una escritura seguida de una lectura solo la separa la valla \`seq_cst\`, y por eso es la única que en x86-64 se traduce en una instrucción.`,
    },
  },
  {
    id: 'dekker-con-acquire',
    titulo: 'La entrada de Dekker',
    invitacion:
      'Cada hilo dice que quiere entrar, comprueba que el otro no ha dicho nada y entra. Intenta que entren los dos.',
    configuracion: jugar(dekker(SINCRONIZADO), ENTRAR),
    comparar: {
      rotulos: ['Con `release` y `acquire`', 'Con `seq_cst`'],
      configuracion: jugar(dekker(EN_FILA), ENTRAR),
    },
    horizonte: 6,
    fotogramas: [0, 2, 4, 6],
    prediccion: {
      pregunta: '¿Pueden entrar los dos a la vez si las banderas van con `release` y `acquire`?',
      opciones: ['No, uno de los dos verá la bandera del otro', 'Sí, pueden entrar los dos'],
      segun: 'todas-las-historias',
      correcta: (finales) => (hayCarrera(finales) ? 1 : 0),
      explicacion: (finales) =>
        `De las ${finales.length} maneras de acabar, ${finales.filter((final) => hayCarrera([final])).length} son con los dos dentro, escribiendo en la misma variable. \`acquire\` solo promete algo si se lee lo que dejó un \`release\`. Aquí cada uno lee el 0 del principio, no se sincroniza con nadie y entra. Hace falta que las cuatro operaciones quepan en una sola fila, y eso lo da \`seq_cst\`.`,
    },
  },
  {
    id: 'sb-seq-cst',
    titulo: 'Los dos ceros',
    invitacion:
      'Las cuatro operaciones son `seq_cst`. Lee los finales, busca el que falta y pregunta a la mesa por qué no puede salir.',
    configuracion: jugar(cruzados(EN_FILA), CRUZARSE),
    comparar: {
      rotulos: ['Con `seq_cst`', 'Con `release` y `acquire`'],
      configuracion: jugar(cruzados(SINCRONIZADO), CRUZARSE),
    },
    horizonte: 4,
    fotogramas: [0, 2, 4],
    prediccion: {
      pregunta: '¿Qué final no puede salir con `seq_cst`?',
      opciones: ['`r1 = 0, r2 = 0`', '`r1 = 0, r2 = 1`', '`r1 = 1, r2 = 1`', 'Pueden salir todos'],
      segun: 'todas-las-historias',
      correcta: (finales) => {
        const falta = [LOS_DOS_CEROS, 'r1 = 0, r2 = 1', 'r1 = 1, r2 = 1'].findIndex(
          (final) => !sale(finales, final),
        );
        return falta === -1 ? 3 : falta;
      },
      explicacion: (finales) =>
        `Salen ${enumerar(codigoDe(distintos(finales)))}. Alguna de las cuatro operaciones es la primera de la fila, y tiene que ser una escritura, porque cada lectura va detrás de la suya. Quien lea después esa variable ya no puede devolver el 0. Con \`release\` y \`acquire\` no hay fila, y los dos ceros caben.`,
    },
  },
  {
    id: 'la-cadena-de-tres',
    titulo: 'Uno avisa a otro, y ese a un tercero',
    invitacion:
      'El hilo 1 avisa al 2, y el 2 avisa al 3. Los hilos 1 y 3 no tocan ninguna variable atómica en común. Lleva la historia hasta que el hilo 3 lea el dato.',
    configuracion: jugar(cadena('acquire'), ENCADENAR),
    comparar: {
      rotulos: ['El eslabón, `acquire`', 'El eslabón, `relaxed`'],
      configuracion: jugar(cadena('relaxed'), ENCADENAR),
    },
    horizonte: 6,
    fotogramas: [0, 2, 4, 6],
    prediccion: {
      pregunta: '¿Puede leer `datos` el hilo 3 sin que haya una carrera?',
      opciones: ['No, nunca se sincroniza con el hilo 1', 'Sí, le llega a través del hilo 2'],
      segun: 'todas-las-historias',
      correcta: (finales) => (hayCarrera(finales) ? 0 : 1),
      explicacion: (finales) =>
        `${hayCarrera(finales) ? 'Hay alguna' : 'No hay ninguna'} carrera entre los finales posibles, que son ${enumerar(codigoDe(distintos(finales)))}. «Ocurre antes» se encadena, así que lo que el hilo 2 sabía del 1 viaja en su propio aviso. Si el hilo 2 lee con \`relaxed\`, la cadena se rompe en ese eslabón, aunque los otros dos estén bien puestos.`,
    },
  },
  {
    id: 'secuencia-de-liberacion',
    titulo: 'Alguien toca la bandera en medio',
    invitacion:
      'El hilo 1 ya ha publicado el dato y ha puesto un 1 en `turno`. El hilo 2 le va a sumar uno con `relaxed`, sin sincronizarse con nadie. Haz que el hilo 3 lea el 2.',
    configuracion: jugar(enMedioDeDos(true), DETRAS_DE_LA_SUMA),
    comparar: {
      rotulos: ['Con `fetch_add(1)`', 'Con `store(2)`'],
      configuracion: jugar(enMedioDeDos(false), DETRAS_DE_LA_SUMA),
    },
    preparacion: [
      { tipo: 'avanzar', hilo: 1, con: null },
      { tipo: 'avanzar', hilo: 1, con: null },
    ],
    horizonte: 3,
    fotogramas: [0, 1, 2, 3],
    prediccion: {
      pregunta: '¿Puede leer `datos` sin carrera quien ha visto el 2 que dejó una suma `relaxed`?',
      opciones: ['No, ese 2 lo ha escrito una operación `relaxed`', 'Sí, sigue sincronizado con el hilo 1'],
      segun: 'todas-las-historias',
      correcta: (finales) => (hayCarrera(finales) ? 0 : 1),
      explicacion: (finales) =>
        `Los finales son ${enumerar(codigoDe(distintos(finales)))}. Las operaciones que leen y escriben de una vez continúan la secuencia que empezó el \`release\`, sea cual sea su orden, y leer de cualquiera de ellas sincroniza con la primera. Por eso un contador de referencias puede sumar con \`relaxed\`. Un \`store\` de otro hilo corta la secuencia, y ahí sí hay carrera.`,
    },
  },
  {
    id: 'cada-cual-ve-un-orden',
    titulo: 'Dos testigos de dos escrituras',
    invitacion:
      'Dos hilos escriben, cada uno en su variable, y otros dos leen las dos variables en orden contrario. Lleva la historia hasta el final y compara lo que cuentan los dos testigos.',
    configuracion: jugar(dosTestigos(SINCRONIZADO), DISCREPAR),
    comparar: {
      rotulos: ['Con `release` y `acquire`', 'Con `seq_cst`'],
      configuracion: jugar(dosTestigos(EN_FILA), DISCREPAR),
    },
    horizonte: 6,
    fotogramas: [0, 2, 4, 6],
    prediccion: {
      pregunta: '¿Puede ver el hilo 3 primero la `x` y el hilo 4 primero la `y`?',
      opciones: ['No, una de las dos se escribió antes', 'Sí, cada uno puede ver un orden'],
      segun: 'todas-las-historias',
      correcta: (finales) => (sale(finales, EN_CONTRA) ? 1 : 0),
      explicacion: (finales) =>
        `Entre los ${distintos(finales).length} finales posibles ${sale(finales, EN_CONTRA) ? 'está' : 'no está'} \`${EN_CONTRA}\`. Preguntar cuál se escribió primero supone que hay un reloj común, y en C++ no lo hay: las dos escrituras no están ordenadas, y nada obliga a los testigos a coincidir. Con \`seq_cst\` todas entran en una fila y la pregunta vuelve a tener respuesta.`,
    },
  },
  {
    id: 'iriw',
    titulo: 'Los mismos testigos en ARMv8',
    invitacion:
      'El programa es el de los dos testigos, con `release` y `acquire`. A la izquierda manda C++, y a la derecha, un procesador ARMv8.',
    configuracion: jugar(dosTestigos(SINCRONIZADO), DISCREPAR),
    comparar: {
      rotulos: ['Lo que permite C++', 'Lo que hace ARMv8'],
      configuracion: jugar(dosTestigos(SINCRONIZADO), DISCREPAR, 'armv8'),
    },
    horizonte: 6,
    fotogramas: [0, 4, 6],
    prediccion: {
      pregunta: '¿Dónde pueden contar los testigos versiones opuestas?',
      opciones: ['En los dos', 'Solo en C++', 'Solo en ARMv8', 'En ninguno'],
      segun: 'las-dos-historias',
      correcta: ([lenguaje, maquina]) => {
        const [enCpp, enArm] = [sale([lenguaje], EN_CONTRA), sale([maquina], EN_CONTRA)];
        if (enCpp && enArm) return 0;
        if (enCpp) return 1;
        return enArm ? 2 : 3;
      },
      explicacion: ([lenguaje, maquina]) =>
        `Buscando ese final, C++ llega a ${comoAcaba(lenguaje)} y ARMv8 se queda en ${comoAcaba(maquina)}. En ARMv8 una escritura se hace visible a todos los demás núcleos a la vez, así que los testigos coinciden. POWER no lo garantiza, y allí sí pueden llevarse la contraria. Probarlo en tu móvil un millón de veces no demuestra que el programa esté bien.`,
    },
  },
  {
    id: 'mp-en-arm',
    titulo: 'El mismo programa en dos procesadores',
    invitacion:
      'Un mensaje y su bandera, todo con `relaxed`. A la izquierda corre en x86-64 y a la derecha en ARMv8. Busca el dato viejo detrás de la bandera nueva.',
    configuracion: jugar(mensaje(RELAJADO), DATO_VIEJO, 'x86'),
    comparar: {
      rotulos: ['En x86-64', 'En ARMv8'],
      configuracion: jugar(mensaje(RELAJADO), DATO_VIEJO, 'armv8'),
    },
    horizonte: 4,
    fotogramas: [0, 2, 4],
    prediccion: {
      pregunta: '¿En qué procesador puede leer el hilo 2 la bandera nueva y el dato viejo?',
      opciones: ['En los dos', 'Solo en x86-64', 'Solo en ARMv8', 'En ninguno'],
      segun: 'las-dos-historias',
      correcta: ([x86, arm]) => {
        const [enX86, enArm] = [sale([x86], BANDERA_SIN_DATO), sale([arm], BANDERA_SIN_DATO)];
        if (enX86 && enArm) return 0;
        if (enX86) return 1;
        return enArm ? 2 : 3;
      },
      explicacion: ([x86, arm]) =>
        `Buscando el dato viejo, x86-64 acaba en ${comoAcaba(x86)} y ARMv8 en ${comoAcaba(arm)}. En x86-64 las escrituras de un núcleo se ven en el orden del programa, y sus lecturas también se hacen en orden. ARMv8 puede desordenar las dos cosas si las variables son distintas. El programa está mal en los dos, porque C++ permite el dato viejo, pero en un portátil con x86-64 pasa todas las pruebas.`,
    },
  },
  {
    id: 'cerrojo-giratorio',
    titulo: 'Un cerrojo hecho con `exchange`',
    invitacion:
      'Cada hilo gira hasta que consigue poner el 1, suma y vuelve a poner el 0. Mira la flecha que va del que suelta el cerrojo al que lo toma.',
    configuracion: jugar(giratorio('acquire', 'release'), SUMAR),
    comparar: {
      rotulos: ['Se suelta con `release`', 'Se suelta con `relaxed`'],
      configuracion: jugar(giratorio('acquire', 'relaxed'), SUMAR),
    },
    horizonte: 8,
    fotogramas: [0, 1, 4, 5, 8],
    prediccion: {
      pregunta: '¿Qué pasa si el cerrojo se suelta con `relaxed`?',
      opciones: [
        'Nada, sigue entrando uno solo',
        'Entran los dos a la vez',
        'Entra uno solo, pero hay una carrera de datos',
      ],
      segun: 'las-dos-historias',
      correcta: ([, relajado]) => {
        if (!hayCarrera([relajado])) return 0;
        const tomas = relajado.estado.ejecucion.hilos.flatMap(({ eventos }) =>
          eventos.filter(({ variable, clase }) => variable === 'echado' && clase === 'rmw'),
        );
        const sueltas = relajado.estado.ejecucion.hilos.flatMap(({ eventos }) =>
          eventos.filter(({ variable, clase }) => variable === 'echado' && clase === 'escritura'),
        );
        return tomas.length - sueltas.length > 1 ? 1 : 2;
      },
      explicacion: ([bien, mal]) =>
        `Con \`release\` el programa acaba en ${comoAcaba(bien)}, y con \`relaxed\`, en ${comoAcaba(mal)}. El \`exchange\` basta para que no entren dos: solo uno puede leer el 0. Pero quien entra después tiene que enterarse también de lo que hizo el anterior con \`n\`, y para eso el que sale tiene que escribir con \`release\`.`,
    },
  },
  {
    id: 'un-fallo-de-la-norma',
    titulo: 'Un fallo de la norma',
    invitacion:
      'Cada hilo escribe con `release`, relee lo suyo con `seq_cst` y mira lo del otro con `seq_cst`. A la izquierda, con la fila que la norma pide para las `seq_cst`, y a la derecha, en un procesador x86-64.',
    configuracion: jugar(releyendoLoSuyo, DISCREPAR, 'norma'),
    comparar: {
      rotulos: ['Con la fila de la norma', 'Lo que hace x86-64'],
      configuracion: jugar(releyendoLoSuyo, DISCREPAR, 'x86'),
    },
    horizonte: 6,
    fotogramas: [0, 2, 4, 6],
    prediccion: {
      pregunta: '¿Dónde pueden leer los dos hilos un 0 en la variable del otro?',
      opciones: ['En ninguno', 'Solo en x86-64', 'Solo según la norma', 'En los dos'],
      segun: 'las-dos-historias',
      correcta: ([norma, maquina]) =>
        (sale([maquina], EN_CONTRA) ? 1 : 0) + (sale([norma], EN_CONTRA) ? 2 : 0),
      explicacion: ([norma, maquina]) =>
        `La norma se queda en ${comoAcaba(norma)} y x86-64 llega a ${comoAcaba(maquina)}. La norma, de C++20 a C++26, exige más de lo que cumplen los compiladores, que en x86-64 traducen estas lecturas a un \`mov\` corriente. Es el defecto 3941 de la lista de la biblioteca, abierto en 2023, y el comité quiere cambiar el texto y no las máquinas. RC11, el modelo que usa el resto de la mesa, permite los dos ceros.`,
    },
  },
  {
    id: 'busca-el-final-imposible',
    titulo: 'Busca el final imposible',
    invitacion:
      'El hilo 1 escribe un 1 y luego un 2. El hilo 2 mira dos veces. Todo es `relaxed`. Cada vez puede ver un 0, un 1 o un 2. Prueba parejas, y cuando una no salga pregunta por qué.',
    configuracion: jugar(dosMiradas, ['r1 = 2, r2 = 1', 'r1 = 2, r2 = 2']),
    horizonte: 4,
    fotogramas: [0, 2, 4],
    prediccion: {
      pregunta: '¿Cuántas de las nueve parejas de 0, 1 y 2 puede leer el hilo 2?',
      opciones: ['Las nueve', 'Ocho', 'Seis', 'Tres'],
      segun: 'todas-las-historias',
      correcta: (finales) => [9, 8, 6, 3].indexOf(distintos(finales).length),
      explicacion: (finales) =>
        `Salen ${distintos(finales).length}: ${enumerar(codigoDe(distintos(finales)))}. Faltan las que van hacia atrás. Es fácil recordar \`relaxed\` como «sin ningún orden», pero dentro de una sola variable sí lo hay: sus escrituras forman una lista, y un hilo que ha leído la segunda ya no vuelve a la primera.`,
    },
  },
  {
    id: 'libre',
    titulo: 'A tu aire',
    invitacion:
      'Elige un programa, cambia el orden de cualquier operación y mira qué finales aparecen y cuáles desaparecen.',
    configuracion: jugar(cruzados(SINCRONIZADO), []),
    horizonte: 12,
    fotogramas: [0, 2, 4],
  },
];
