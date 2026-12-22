import type { Escenario, Final } from '../../nucleo/motor.ts';
import { codigo, contar, enCeldas, enObjetos, enumerar, juntar } from '../comun/lenguaje.ts';
import { buscar } from './ejecucion.ts';
import { nombrar } from './textos.ts';
import type {
  Accion,
  CampoDeClase,
  Configuracion,
  Ejecucion,
  Estado,
  Instruccion,
  Lenguaje,
  Lugar,
  Paso,
} from './tipos.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const ENTERA: Accion = { tipo: 'instruccion-entera' };
const ABRIR: Instruccion = { tipo: 'abrir' };
const CERRAR: Instruccion = { tipo: 'cerrar' };
const RECOLECTAR: Instruccion = { tipo: 'recolectar' };

/** «a» o «a.izq». */
function lugar(escrito: string): Lugar {
  const [variable = '', campo] = escrito.split('.');
  return campo === undefined ? { variable } : { variable, campo };
}

/** Un objeto con el nombre de su variable, salvo que se le dé otro. */
const crear = (variable: string, vinculo: 'unico' | 'compartido', objeto = variable): Instruccion => ({
  tipo: 'crear',
  variable,
  objeto,
  vinculo,
});
const conArchivo = (variable: string, objeto: string): Instruccion => ({
  tipo: 'crear',
  variable,
  objeto,
  vinculo: 'unico',
  archivo: true,
});
const dar =
  (paso: Paso) =>
  (de: string, hacia: string): Instruccion => ({ tipo: 'asignar', hacia: lugar(hacia), de, paso });
const mover = dar('mover');
const compartir = dar('compartir');
const observar = dar('observar');
const prestar = dar('prestar');
const soltar = (escrito: string): Instruccion => ({ tipo: 'soltar', lugar: lugar(escrito) });
const usar = (escrito: string): Instruccion => ({ tipo: 'usar', lugar: lugar(escrito) });
const liberar = (escrito: string): Instruccion => ({ tipo: 'liberar', lugar: lugar(escrito) });

const clase = (...campos: readonly CampoDeClase[]): readonly CampoDeClase[] => campos;
const UNICOS = clase({ nombre: 'izq', vinculo: 'unico' }, { nombre: 'der', vinculo: 'unico' });
const COMPARTIDOS = clase({ nombre: 'izq', vinculo: 'compartido' }, { nombre: 'der', vinculo: 'compartido' });

const de = ({ estado }: Final<Estado>, lenguaje: Lenguaje): Ejecucion | undefined =>
  estado.ejecuciones.find((una) => una.lenguaje === lenguaje);
/** Los objetos que un lenguaje deja en memoria al acabar. */
const quedan = (final: Final<Estado>, lenguaje: Lenguaje): readonly string[] =>
  (de(final, lenguaje)?.objetos ?? []).filter(({ ocupa }) => ocupa).map(({ id }) => id);
/** «siguen ocupadas las 3 celdas del objeto», «no sigue ocupada ninguna celda del objeto». */
const celdasQueSiguen = (final: Final<Estado>): string => {
  const [objeto] = de(final, 'cpp')?.objetos.filter(({ ocupa }) => ocupa) ?? [];
  return objeto === undefined
    ? 'no sigue ocupada ninguna celda del objeto'
    : `siguen ocupadas las ${enCeldas(objeto.tamano)} del objeto`;
};
/** Los lenguajes que dejan algo en memoria. */
const conRestos = (final: Final<Estado>): readonly Lenguaje[] =>
  final.estado.ejecuciones.map(({ lenguaje }) => lenguaje).filter((uno) => quedan(final, uno).length > 0);

// -------------------------------------------------------------------------------------- Escenas

const salirDelAmbito: Escena = {
  id: 'salir-del-ambito',
  titulo: 'Se cierra la llave',
  invitacion:
    'Dentro del bloque se crean `b` y `c`, y `b` se queda con `c`. Avanza hasta que se cierre la llave y mira qué hace cada lenguaje con ellos.',
  configuracion: {
    lenguajes: ['c', 'cpp', 'rust', 'python', 'java'],
    clase: UNICOS,
    programa: [
      crear('a', 'unico'),
      ABRIR,
      crear('b', 'unico'),
      crear('c', 'unico'),
      mover('c', 'b.izq'),
      CERRAR,
      usar('a'),
    ],
  },
  horizonte: 24,
  fotogramas: [0, 5, 6, 8, 10],
  prediccion: {
    pregunta: '¿En qué lenguajes siguen `b` y `c` en memoria cuando acaba el programa?',
    opciones: [
      'En ninguno: la llave se cierra en todos',
      'Solo en C, porque nadie ha llamado a `free`',
      'En C y en Java',
      'En todos menos en Rust',
    ],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const donde = final.estado.ejecuciones
        .map(({ lenguaje }) => lenguaje)
        .filter((uno) => quedan(final, uno).includes('b'));
      if (donde.length === 0) return 0;
      if (donde.length === 1) return 1;
      return donde.length === 2 ? 2 : 3;
    },
    explicacion: ([final]) =>
      `Siguen en ${nombrar(conRestos(final))}. En C nadie ha llamado a \`free\`. En Java son basura desde que se cerró la llave, pero no ha hecho falta memoria y el recolector no ha llegado a pasar. C++ y Rust los destruyen al cerrarla. Python no tiene llaves, y sus variables durarían hasta el final de la función: aquí se van porque el programa las borra con \`del b, c\`.`,
  },
};

const elUltimo = (juntos: boolean): Configuracion => ({
  lenguajes: ['cpp'],
  clase: clase({ nombre: 'sig', vinculo: 'compartido' }),
  juntos,
  programa: [
    crear('a', 'compartido'),
    compartir('a', 'b'),
    observar('a', 'w'),
    soltar('a'),
    usar('w'),
    soltar('b'),
    usar('w'),
    soltar('w'),
  ],
});

const elUltimoApagaLaLuz: Escena = {
  id: 'el-ultimo-apaga-la-luz',
  titulo: 'El último dueño apaga la luz',
  invitacion:
    '`a` y `b` son dueños del mismo objeto, y `w` solo lo mira. Suéltalos uno a uno y vigila los dos contadores, el de dueños y el de los que solo miran.',
  configuracion: elUltimo(true),
  comparar: {
    rotulos: ['Con `make_shared`', 'Con `shared_ptr(new …)`'],
    configuracion: elUltimo(false),
  },
  horizonte: 8,
  fotogramas: [0, 3, 4, 6, 7, 8],
  prediccion: {
    pregunta:
      '¿Cuándo se devuelven las celdas del objeto, si `w` sigue mirando cuando se va el último dueño?',
    opciones: [
      'En las dos historias, en cuanto se va el último dueño',
      'Con `make_shared` hay que esperar a que se vaya también `w`',
      'En las dos hay que esperar a que se vaya `w`',
    ],
    segun: 'las-dos-historias',
    hastaElHorizonte: true,
    correcta: ([junto, aparte]) => {
      const esperan = [junto, aparte].filter((final) => quedan(final, 'cpp').length > 0).length;
      return esperan === 0 ? 0 : esperan;
    },
    explicacion: ([junto, aparte]) =>
      `El destructor se ejecuta en el mismo momento en las dos. Con \`make_shared\`, el objeto y sus contadores son una sola petición de memoria. Como \`w\` todavía necesita los contadores, ${celdasQueSiguen(junto)}. Con dos peticiones, ${celdasQueSiguen(aparte)}: solo queda el bloque de control.`,
  },
};

const ciclo = (lenguajes: Configuracion['lenguajes']): Configuracion => ({
  lenguajes,
  clase: COMPARTIDOS,
  programa: [
    crear('a', 'compartido'),
    crear('b', 'compartido'),
    compartir('b', 'a.izq'),
    compartir('a', 'b.izq'),
    soltar('a'),
    soltar('b'),
    RECOLECTAR,
  ],
});

const conteoFrenteACiclo: Escena = {
  id: 'conteo-frente-a-ciclo',
  titulo: 'Dos que se sujetan',
  invitacion:
    '`a` apunta a `b` y `b` apunta a `a`. El programa suelta los dos y nadie más los usa. Mira a cuánto bajan los contadores y qué pasa cuando se llama a los recolectores.',
  configuracion: ciclo(['cpp', 'python', 'java']),
  horizonte: 12,
  fotogramas: [0, 4, 6, 7],
  prediccion: {
    pregunta: '¿Quién consigue llevarse a `a` y a `b`?',
    opciones: [
      'Los contadores, cuando el programa suelta el segundo',
      'Solo los recolectores de Python y de Java',
      'Nadie: un ciclo se queda para siempre',
    ],
    segun: 'esta-historia',
    correcta: ([final]) => (quedan(final, 'cpp').length === 0 ? 0 : conRestos(final).length === 1 ? 1 : 2),
    explicacion: ([final]) => {
      const cuentas = de(final, 'cpp')?.objetos.map(({ cuentas: suyas }) => suyas?.fuertes ?? 0) ?? [];
      return `Al soltarlos, cada contador se queda en ${cuentas[0] ?? 0}, porque el otro sigue apuntándole. C++ no tiene a nadie más que los contadores, y los pierde. Python tiene además un recolector que busca ciclos. El de Java ni se entera de que había uno: solo mira a qué se llega desde las variables.`;
    },
  },
};

/** Dos nodos que se apuntan dentro de un bloque. `vuelta` dice cómo apunta el segundo al primero. */
const parejaEnUnBloque = (vuelta: 'compartido' | 'debil'): Configuracion => ({
  lenguajes: ['cpp'],
  clase: clase({ nombre: 'sig', vinculo: 'compartido' }, { nombre: 'ant', vinculo: vuelta }),
  programa: [
    ABRIR,
    crear('a', 'compartido'),
    crear('b', 'compartido'),
    compartir('b', 'a.sig'),
    vuelta === 'compartido' ? compartir('a', 'b.ant') : observar('a', 'b.ant'),
    CERRAR,
  ],
});

const raiiYCiclo: Escena = {
  id: 'raii-y-shared-ptr-ciclo',
  titulo: 'Una flecha que no sujeta',
  invitacion:
    'Las dos historias son la misma lista de dos nodos, con una flecha de ida y otra de vuelta. En la segunda, la de vuelta es débil. Cierra el bloque y cuenta los destructores.',
  configuracion: parejaEnUnBloque('compartido'),
  comparar: {
    rotulos: ['Vuelta con `shared_ptr`', 'Vuelta con `weak_ptr`'],
    configuracion: parejaEnUnBloque('debil'),
  },
  horizonte: 14,
  fotogramas: [0, 5, 6, 7],
  prediccion: {
    pregunta: '¿Cuántos destructores se ejecutan en cada historia al cerrar el bloque?',
    opciones: [
      'Dos en las dos',
      'Ninguno en la primera y dos en la segunda',
      'Uno en la primera y dos en la segunda',
    ],
    segun: 'las-dos-historias',
    correcta: ([fuerte, debil]) => {
      const destruidos = (final: Final<Estado>): number =>
        de(final, 'cpp')?.objetos.filter(({ destruido }) => destruido).length ?? 0;
      if (destruidos(fuerte) === destruidos(debil)) return 0;
      return destruidos(fuerte) === 0 ? 1 : 2;
    },
    explicacion: ([fuerte]) =>
      `Con las dos flechas fuertes, cada nodo espera a que se vaya el otro, y ${enumerar(quedan(fuerte, 'cpp'))} se quedan en memoria sin que nadie pueda llegar a ellos. Con la vuelta débil, el contador de \`a\` llega a cero al cerrar el bloque, y al destruirse suelta a \`b\`.`,
  },
};

/** Un árbol de dos nodos: el hijo sabe quién es su padre. */
const padreEHijo = (vuelta: 'compartido' | 'debil'): Configuracion => ({
  lenguajes: ['rust'],
  clase: clase({ nombre: 'hijo', vinculo: 'compartido' }, { nombre: 'padre', vinculo: vuelta }),
  programa: [
    crear('p', 'compartido'),
    crear('h', 'compartido'),
    compartir('h', 'p.hijo'),
    vuelta === 'compartido' ? compartir('p', 'h.padre') : observar('p', 'h.padre'),
    usar('h.padre'),
    soltar('p'),
    usar('h.padre'),
  ],
});

const rcCicloYWeak: Escena = {
  id: 'rc-ciclo-y-weak',
  titulo: 'El hijo que mira a su padre',
  invitacion:
    'El hijo pregunta dos veces por su padre: antes y después de que el programa lo suelte. Compara qué encuentra la segunda vez con `Weak` y con `Rc`.',
  configuracion: padreEHijo('debil'),
  comparar: {
    rotulos: ['El padre, con `Weak`', 'El padre, con `Rc`'],
    configuracion: padreEHijo('compartido'),
  },
  horizonte: 16,
  fotogramas: [0, 4, 6, 8, 9],
  prediccion: {
    pregunta: '¿Puede quedarse aquí memoria sin liberar, aunque Rust compruebe quién es dueño de cada cosa?',
    opciones: ['No, en ninguna de las dos', 'Sí, en la que usa `Rc` en los dos sentidos', 'Sí, en las dos'],
    segun: 'las-dos-historias',
    correcta: ([debil, fuerte]) =>
      quedan(fuerte, 'rust').length === 0 ? 0 : quedan(debil, 'rust').length === 0 ? 1 : 2,
    explicacion: ([, fuerte]) =>
      `Con \`Rc\` en los dos sentidos quedan ${enumerar(quedan(fuerte, 'rust'))}, y el compilador no ha protestado. Rust promete que nadie usará memoria liberada, y no que toda la memoria se libere. Con \`Weak\`, el padre se va cuando el programa lo suelta, y el hijo se entera porque \`upgrade\` le devuelve \`None\`.`,
  },
};

const enJava = (final: Final<Estado>): readonly string[] =>
  de(final, 'java')
    ?.objetos.filter(({ destruido }) => destruido)
    .map(({ id }) => id) ?? [];

const raicesYAlcanzables: Escena = {
  id: 'raices-y-alcanzables',
  titulo: 'Se corta el hilo',
  invitacion:
    'Solo se llega a `b` y a `c` pasando por `a`. En la línea 9 se corta ese camino. En Java puedes hacer que el recolector pase cuando quieras: prueba antes y después del corte.',
  configuracion: {
    lenguajes: ['java', 'python'],
    clase: COMPARTIDOS,
    programa: [
      crear('a', 'compartido'),
      crear('b', 'compartido'),
      crear('c', 'compartido'),
      mover('c', 'b.izq'),
      mover('b', 'a.izq'),
      soltar('b'),
      soltar('c'),
      usar('a.izq'),
      soltar('a.izq'),
      usar('a'),
      usar('a'),
    ],
    recolecciones: 1,
  },
  preparacion: [ENTERA, ENTERA, ENTERA],
  horizonte: 16,
  fotogramas: [0, 2, 5, 6, 8],
  prediccion: {
    pregunta:
      '¿Cuándo se lleva Java a `b` y a `c`, si Python lo hace en la misma línea en que se corta el camino?',
    opciones: [
      'También en esa línea',
      'Depende de si el recolector pasa después, y puede que no pase',
      'Nunca, porque nadie llama a `System.gc()`',
    ],
    segun: 'todas-las-historias',
    correcta: (finales) => {
      const recogen = finales.filter((final) => enJava(final).length > 0).length;
      return recogen === finales.length ? 0 : recogen === 0 ? 2 : 1;
    },
    explicacion: (finales) => {
      const recogidos = finales.map(enJava).find((suyos) => suyos.length > 0) ?? [];
      return `Si el recolector pasa después de la línea 9, se lleva ${enumerar(recogidos)}. Si no pasa, o si solo pasó antes, siguen en memoria hasta el final. Java solo promete no llevarse nada a lo que todavía se llegue.`;
    },
  },
};

const VUELTAS = ['b', 'c', 'd', 'e'] as const;

/** Crea cinco objetos y usa cada uno una sola vez. Con caché, los guarda todos en una lista. */
const cache = (guarda: boolean): Configuracion => ({
  lenguajes: ['java', 'cpp'],
  clase: clase({ nombre: 'ant', vinculo: 'compartido' }),
  programa: guarda
    ? [
        crear('ultimo', 'compartido', 'a'),
        ...VUELTAS.flatMap((objeto) => [
          crear('p', 'compartido', objeto),
          usar('p'),
          compartir('ultimo', 'p.ant'),
          compartir('p', 'ultimo'),
        ]),
      ]
    : [
        crear('ultimo', 'compartido', 'a'),
        ...VUELTAS.flatMap((objeto) => [
          crear('p', 'compartido', objeto),
          usar('p'),
          compartir('p', 'ultimo'),
        ]),
      ],
  memoria: 16,
});

const cacheQueNuncaOlvida: Escena = {
  id: 'cache-que-nunca-olvida',
  titulo: 'La caché que nunca olvida',
  invitacion:
    'El programa usa cada objeto una vez. En la primera historia, además, lo guarda en una lista que nadie vuelve a leer. Compara lo que se puede alcanzar con lo que todavía se va a usar.',
  configuracion: cache(true),
  comparar: { rotulos: ['Los guarda todos', 'Guarda solo el último'], configuracion: cache(false) },
  horizonte: 40,
  fotogramas: [0, 4, 8, 12, 13],
  prediccion: {
    pregunta:
      '¿Qué hace el recolector de Java en la primera historia, si en memoria caben cuatro objetos y se crean cinco?',
    opciones: [
      'Se lleva los que no se van a volver a usar',
      'Pasa y no se lleva nada: el programa se queda sin memoria',
      'Espera a que se vacíe la lista',
    ],
    segun: 'las-dos-historias',
    correcta: ([conCache]) => (de(conCache, 'java')?.fallo?.tipo === 'sin-memoria' ? 1 : 0),
    explicacion: ([conCache, sinCache]) =>
      `El recolector pasa, recorre ${enObjetos(de(conCache, 'java')?.trabajo.recorridos ?? 0)} y se los queda todos, porque se llega a ellos desde \`ultimo\`. No puede saber que nadie los va a leer. C++ tropieza igual: también ahí tienen dueño. Sin la lista, Java recoge ${enumerar(enJava(sinCache))} y el programa acaba.`,
  },
};

const recursoSinCerrar: Escena = {
  id: 'recurso-sin-cerrar',
  titulo: 'Cinco archivos y sitio para tres',
  invitacion:
    'El programa abre cinco archivos, uno detrás de otro, y olvida cada uno al abrir el siguiente. El sistema solo deja tener tres abiertos. Decide cuándo pasa el recolector de Java, si pasa.',
  configuracion: {
    lenguajes: ['java', 'python', 'cpp'],
    clase: clase({ nombre: 'sig', vinculo: 'unico' }),
    programa: ['a', 'b', 'c', 'd', 'e'].map((objeto) => conArchivo('f', objeto)),
    archivos: 3,
    recolecciones: 1,
  },
  horizonte: 16,
  fotogramas: [0, 1, 3, 5, 7],
  prediccion: {
    pregunta: '¿Consigue abrir los cinco archivos el programa de Java, que tiene memoria de sobra?',
    opciones: [
      'Sí: al quinto, el recolector cierra los que ya no se usan',
      'No, haga lo que haga el recolector',
      'Depende de si el recolector pasa a tiempo por otro motivo',
    ],
    segun: 'todas-las-historias',
    correcta: (finales) => {
      const fallan = finales.filter((final) => de(final, 'java')?.fallo !== null).length;
      return fallan === 0 ? 0 : fallan === finales.length ? 1 : 2;
    },
    explicacion: (finales) => {
      const fallos = finales.flatMap((final) => {
        const fallo = de(final, 'java')?.fallo;
        return fallo?.tipo === 'demasiados-archivos' ? [fallo.objeto] : [];
      });
      return `Solo lo consigue si el recolector pasa entre la tercera línea y la cuarta. Si no, falla al abrir ${juntar([...new Set(fallos)].sort().map(codigo), 'o')}. El recolector pasa cuando falta memoria, y aquí lo que falta son archivos. C++ y Python cierran cada uno en cuanto nadie lo tiene. En Java hay que cerrarlo a propósito, con \`try\` y el recurso entre paréntesis.`;
    },
  },
};

const elQueMiraDesdeFuera: Escena = {
  id: 'el-que-mira-desde-fuera',
  titulo: 'El puntero que se queda fuera',
  invitacion:
    '`r` está fuera del bloque y toma prestado un objeto que se crea dentro. Cierra la llave y usa `r`: cada lenguaje tiene su propia respuesta.',
  configuracion: {
    lenguajes: ['cpp', 'rust', 'java', 'c'],
    clase: UNICOS,
    programa: [
      crear('a', 'unico'),
      prestar('a', 'r'),
      ABRIR,
      crear('b', 'unico'),
      prestar('b', 'r'),
      usar('r'),
      CERRAR,
      usar('r'),
    ],
  },
  horizonte: 16,
  fotogramas: [0, 1, 6, 8, 9],
  prediccion: {
    pregunta: '¿Qué hace C++ en la última línea?',
    opciones: [
      'No llega a compilar',
      'Compila, y lee un objeto que ya no existe',
      'Lee `b` sin problema: mientras `r` lo mire, no se libera',
    ],
    segun: 'esta-historia',
    correcta: ([final]) => (de(final, 'cpp')?.fallo?.tipo === 'uso-despues-de-liberar' ? 1 : 2),
    explicacion: ([final]) => {
      const error = final.estado.errores[0];
      const enC =
        buscar(de(final, 'c') ?? final.estado.ejecuciones[0] ?? { objetos: [] }, 'b')?.ocupa === true;
      return `\`r\` guarda la dirección de un objeto que se destruyó al cerrar la llave. Rust ve lo mismo sin ejecutar nada y lo rechaza con ${error?.codigo ?? 'un error'}. En Java \`r\` sujeta a \`b\`, así que se puede leer.${enC ? ' En C también se lee, y por una mala razón: nadie ha liberado `b` ni lo va a liberar.' : ''}`;
    },
  },
};

const cuatroRegimenes: Escena = {
  id: 'cuatro-regimenes',
  titulo: 'Cuánto cuesta cada manera',
  invitacion:
    'Un árbol de tres nodos se crea, se usa y se tira, con otro objeto que sigue vivo. Compara al final lo que ha tenido que hacer cada lenguaje.',
  configuracion: {
    lenguajes: ['c', 'cpp', 'python', 'java'],
    clase: UNICOS,
    programa: [
      crear('v', 'unico'),
      crear('a', 'unico'),
      ABRIR,
      crear('b', 'unico'),
      crear('c', 'unico'),
      mover('b', 'a.izq'),
      mover('c', 'a.der'),
      CERRAR,
      usar('a.izq'),
      liberar('a.izq'),
      liberar('a.der'),
      liberar('a'),
      soltar('a'),
      RECOLECTAR,
      usar('v'),
      liberar('v'),
    ],
  },
  horizonte: 30,
  fotogramas: [0, 8, 12, 16, 18],
  prediccion: {
    pregunta: '¿Cuántos objetos recorre el recolector de Java para llevarse los tres nodos del árbol?',
    opciones: ['Los tres del árbol', 'Los cuatro que hay', 'Solo el que sigue vivo'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const recorridos = de(final, 'java')?.trabajo.recorridos ?? 0;
      return recorridos === 3 ? 0 : recorridos === 4 ? 1 : 2;
    },
    explicacion: ([final]) => {
      const cuesta = (uno: Lenguaje): Ejecucion['trabajo'] =>
        de(final, uno)?.trabajo ?? { pedidas: 0, liberadas: 0, cambiosDeContador: 0, recorridos: 0 };
      return `Recorre ${cuesta('java').recorridos}: sale de las variables y nunca llega a la basura. Para recorrer lo vivo, da igual que haya tres nodos que tirar o tres millones. C devuelve la memoria ${contar(cuesta('c').liberadas, 'vez', 'veces')}, y C++ otras ${cuesta('cpp').liberadas} sin que nadie lo escriba. Python cambia contadores ${contar(cuesta('python').cambiosDeContador, 'vez', 'veces')} al asignar y al borrar, y alguna más cada vez que pasa un objeto a una función.`;
    },
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Escribe tu programa',
  invitacion:
    'El programa está vacío. Escribe una línea cada vez y mira qué hace cada lenguaje con ella. Para empezar, prueba a crear dos objetos, enlazarlos y soltar uno.',
  configuracion: {
    lenguajes: ['c', 'cpp', 'rust', 'python', 'java'],
    clase: clase({ nombre: 'sig', vinculo: 'compartido' }, { nombre: 'ant', vinculo: 'debil' }),
    programa: [],
    memoria: 64,
    archivos: 4,
  },
  horizonte: 40,
  fotogramas: [0],
};

export const escenas: readonly [Escena, ...Escena[]] = [
  salirDelAmbito,
  elUltimoApagaLaLuz,
  conteoFrenteACiclo,
  raiiYCiclo,
  rcCicloYWeak,
  elQueMiraDesdeFuera,
  raicesYAlcanzables,
  cacheQueNuncaOlvida,
  recursoSinCerrar,
  cuatroRegimenes,
  libre,
];
