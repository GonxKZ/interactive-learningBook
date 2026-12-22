/**
 * Varios hilos suman en la misma variable. Cada suma son tres pasos (leer, sumar y guardar) y entre uno y
 * otro puede colarse cualquiera, salvo que la suma sea una sola instrucción que nadie pueda partir.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type {
  FichaDeMesa,
  Mesa,
  Motor,
  PiezaViva,
  RelacionViva,
} from '#dominio/laboratorios/nucleo/motor.ts';

export interface Configuracion {
  readonly hilos: number;
  /** Sumas que hace cada hilo. */
  readonly vueltas: number;
  /** Lo que añade cada suma. */
  readonly cuanto: number;
  /** `separadas`: cargar, sumar y guardar. `unida`: `addl` sobre la memoria. `atomica`: con `lock` delante. */
  readonly instruccion: 'separadas' | 'unida' | 'atomica';
  readonly procesadores: 1 | 2;
}

interface Hilo {
  readonly numero: number;
  readonly hechas: number;
  /** Lo que tiene a medias: lo que leyó y lo que hay ahora en su registro. `null` si no ha leído. */
  readonly registro: { readonly leido: number; readonly valor: number; readonly sumado: boolean } | null;
  /** Pasos que ha dado, para que la simulación sola reparta los turnos. */
  readonly pasos: number;
}

export interface Estado {
  readonly contador: number;
  readonly vueltas: number;
  readonly cuanto: number;
  readonly sePuedePartir: boolean;
  readonly hilos: readonly Hilo[];
}

export interface Accion {
  readonly hilo: number;
}

type Suceso =
  | { readonly tipo: 'carga'; readonly hilo: number; readonly valor: number }
  | { readonly tipo: 'suma'; readonly hilo: number; readonly valor: number; readonly contador: number }
  | {
      readonly tipo: 'guarda';
      readonly hilo: number;
      readonly leido: number;
      readonly antes: number;
      readonly ahora: number;
    }
  | {
      readonly tipo: 'suma-entera';
      readonly hilo: number;
      readonly cuanto: number;
      readonly antes: number;
      readonly ahora: number;
    }
  | { readonly tipo: 'ha-acabado'; readonly hilo: number }
  | { readonly tipo: 'no-existe'; readonly hilo: number };

type MesaDelContador = Mesa<Configuracion, Estado, Accion, Suceso>;
type Escena = MesaDelContador['escenarios'][number];

/** Un entero entre `minimo` y `maximo`; lo que no sea un número se queda en el mínimo. */
const entre = (valor: number, minimo: number, maximo: number): number =>
  Math.min(maximo, Math.max(minimo, Math.trunc(valor) || minimo));

const sePuedePartir = ({ hilos, instruccion, procesadores }: Configuracion): boolean =>
  hilos > 1 && (instruccion === 'separadas' || (instruccion === 'unida' && procesadores > 1));

const iniciar = (configuracion: Configuracion): Estado => ({
  contador: 0,
  vueltas: entre(configuracion.vueltas, 1, 100),
  cuanto: entre(configuracion.cuanto, 1, 1_000_000_000),
  sePuedePartir: sePuedePartir(configuracion),
  hilos: Array.from({ length: entre(configuracion.hilos, 1, 4) }, (_, lugar) => ({
    numero: lugar + 1,
    hechas: 0,
    registro: null,
    pasos: 0,
  })),
});

const total = ({ hilos, vueltas, cuanto }: Estado): number => hilos.length * vueltas * cuanto;

const quedan = (estado: Estado): readonly Hilo[] =>
  estado.hilos.filter(({ hechas }) => hechas < estado.vueltas);

const buscar = (estado: Estado, numero: number): Hilo | undefined =>
  estado.hilos.find((hilo) => hilo.numero === numero);

const cambiar = (estado: Estado, hilo: Hilo, cambio: Partial<Hilo>): Estado => ({
  ...estado,
  hilos: estado.hilos.map((otro) => (otro === hilo ? { ...hilo, pasos: hilo.pasos + 1, ...cambio } : otro)),
});

function avanzar(estado: Estado, numero: number): { readonly estado: Estado; readonly suceso: Suceso } {
  const hilo = buscar(estado, numero);
  if (hilo === undefined) return { estado, suceso: { tipo: 'no-existe', hilo: numero } };
  const { registro, hechas } = hilo;
  const { contador, cuanto } = estado;
  if (hechas >= estado.vueltas) return { estado, suceso: { tipo: 'ha-acabado', hilo: numero } };

  if (!estado.sePuedePartir) {
    const ahora = contador + cuanto;
    return {
      estado: { ...cambiar(estado, hilo, { hechas: hechas + 1 }), contador: ahora },
      suceso: { tipo: 'suma-entera', hilo: numero, cuanto, antes: contador, ahora },
    };
  }
  if (registro === null) {
    return {
      estado: cambiar(estado, hilo, { registro: { leido: contador, valor: contador, sumado: false } }),
      suceso: { tipo: 'carga', hilo: numero, valor: contador },
    };
  }
  if (!registro.sumado) {
    const valor = registro.valor + cuanto;
    return {
      estado: cambiar(estado, hilo, { registro: { ...registro, valor, sumado: true } }),
      suceso: { tipo: 'suma', hilo: numero, valor, contador },
    };
  }
  return {
    estado: {
      ...cambiar(estado, hilo, { hechas: hechas + 1, registro: null }),
      contador: registro.valor,
    },
    suceso: { tipo: 'guarda', hilo: numero, leido: registro.leido, antes: contador, ahora: registro.valor },
  };
}

const conMillares = (numero: number): string =>
  numero < 10_000 ? String(numero) : String(numero).replace(/\B(?=(\d{3})+$)/gu, '\u202F');

function narrar(suceso: Suceso): string {
  const quien = `El hilo ${suceso.hilo}`;
  switch (suceso.tipo) {
    case 'carga':
      return `${quien} lee el contador, que vale ${conMillares(suceso.valor)}, y se lo queda en su registro.`;
    case 'suma':
      return `${quien} suma en su registro, que ahora vale ${conMillares(suceso.valor)}. El contador sigue valiendo ${conMillares(suceso.contador)}.`;
    case 'guarda': {
      const guarda = `${quien} guarda un ${conMillares(suceso.ahora)} en el contador, que valía ${conMillares(suceso.antes)}.`;
      return suceso.leido === suceso.antes
        ? guarda
        : `${guarda} Lo había leído cuando valía ${conMillares(suceso.leido)}, así que lo que se sumó desde entonces se pierde.`;
    }
    case 'suma-entera':
      return `${quien} suma ${conMillares(suceso.cuanto)} al contador, que pasa de ${conMillares(suceso.antes)} a ${conMillares(suceso.ahora)} sin que nadie pueda colarse.`;
    case 'ha-acabado':
      return `${quien} ya ha dado todas sus vueltas.`;
    case 'no-existe':
      return `No hay ningún hilo ${suceso.hilo}.`;
  }
}

const piezasDe = (suceso: Suceso): readonly string[] => {
  const hilo = `hilo-${suceso.hilo}`;
  switch (suceso.tipo) {
    case 'carga':
    case 'suma':
      return [`${hilo}/registro`];
    case 'guarda':
      return ['contador', hilo, `${hilo}/registro`];
    case 'suma-entera':
      return ['contador', hilo];
    case 'ha-acabado':
    case 'no-existe':
      return [];
  }
};

/** Qué hará el hilo en su siguiente paso, sin decir quién es. */
function loSiguiente(estado: Estado, { hechas, registro }: Hilo): string | null {
  if (hechas >= estado.vueltas) return null;
  const cuanto = conMillares(estado.cuanto);
  if (!estado.sePuedePartir) return `suma ${cuanto} al contador de una vez`;
  if (registro === null) return 'carga el contador en su registro';
  return registro.sumado ? 'guarda su registro en el contador' : `suma ${cuanto} en su registro`;
}

const EN_INFINITIVO: Readonly<Record<string, string>> = {
  carga: 'cargar',
  guarda: 'guardar',
  suma: 'sumar',
};

const enInfinitivo = (frase: string): string =>
  frase.replace(/^\S+/u, (verbo) => EN_INFINITIVO[verbo] ?? verbo);

function examinarContador(estado: Estado): PiezaViva {
  const cuantos = estado.hilos.length;
  const quienes = cuantos === 1 ? 'el único hilo' : cuantos === 2 ? 'los dos hilos' : `los ${cuantos} hilos`;
  return {
    id: 'contador',
    padre: null,
    nombre: 'El contador',
    valor: conMillares(estado.contador),
    explicacion: `Una variable en la memoria, que ${cuantos === 1 ? 've' : 'ven'} ${quienes}. Al acabar debería valer ${conMillares(total(estado))}.`,
    partes: [],
    relaciones: [],
  };
}

function examinarHilo(estado: Estado, hilo: Hilo): PiezaViva {
  const id = `hilo-${hilo.numero}`;
  const siguiente = loSiguiente(estado, hilo);
  const rivales = estado.hilos.filter(
    (otro) =>
      otro !== hilo && otro.registro?.leido === estado.contador && hilo.registro?.leido === estado.contador,
  );
  return {
    id,
    padre: null,
    nombre: `Hilo ${hilo.numero}`,
    termino: 'hilo',
    valor: `${hilo.hechas} de ${estado.vueltas} vueltas`,
    explicacion:
      siguiente === null ? 'Ha terminado.' : `Lo siguiente que hace es ${enInfinitivo(siguiente)}.`,
    partes: [`${id}/registro`],
    relaciones: rivales.map(({ numero }): RelacionViva => ({
      tipo: 'compite',
      hacia: `hilo-${numero}`,
      explicacion:
        'Los dos han leído el contador y ninguno ha guardado todavía. El último que guarde borra lo del otro.',
    })),
  };
}

function examinarRegistro(estado: Estado, { numero, registro }: Hilo): PiezaViva {
  const alDia = registro?.leido === estado.contador;
  const deDonde =
    registro === null
      ? 'Todavía no ha leído nada.'
      : alDia
        ? `Sale del ${conMillares(registro.leido)} que leyó, y el contador sigue valiendo lo mismo.`
        : `Sale del ${conMillares(registro.leido)} que leyó, pero el contador vale ya ${conMillares(estado.contador)}.`;
  return {
    id: `hilo-${numero}/registro`,
    padre: `hilo-${numero}`,
    nombre: `Registro del hilo ${numero}`,
    termino: 'registro',
    valor: registro === null ? 'vacío' : conMillares(registro.valor),
    explicacion: `Solo lo ve este hilo. ${deDonde}`,
    partes: [],
    relaciones:
      registro === null
        ? []
        : [
            {
              tipo: 'copia',
              hacia: 'contador',
              explicacion: `Lo leyó cuando valía ${conMillares(registro.leido)}. Si el contador cambia, aquí no se nota.`,
            },
          ],
  };
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'contador') return examinarContador(estado);
  const [, numero, parte] = /^hilo-(\d+)(\/registro)?$/u.exec(id) ?? [];
  const hilo = numero === undefined ? undefined : buscar(estado, Number(numero));
  if (hilo === undefined) return null;
  return parte === undefined ? examinarHilo(estado, hilo) : examinarRegistro(estado, hilo);
}

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-contador-compartido',
  iniciar,
  reducir: (estado, { hilo }) => {
    const { estado: despues, suceso } = avanzar(estado, hilo);
    return { estado: despues, sucesos: [suceso] };
  },
  siguiente: (estado) => {
    const [primero, ...resto] = quedan(estado);
    if (primero === undefined) return null;
    const menosAdelantado = resto.reduce((uno, otro) => (otro.pasos < uno.pasos ? otro : uno), primero);
    return { hilo: menosAdelantado.numero };
  },
  alternativas: (estado) => quedan(estado).map(({ numero }) => ({ hilo: numero })),
  describir: ({ hilo: numero }, estado) => {
    const hilo = buscar(estado, numero);
    if (hilo === undefined) return `El hilo ${numero}, que no existe`;
    return `El hilo ${numero} ${loSiguiente(estado, hilo) ?? 'no tiene nada que hacer'}`;
  },
  narrar: (suceso) => {
    const piezas = piezasDe(suceso);
    return { texto: narrar(suceso), ...(piezas.length === 0 ? {} : { piezas }) };
  },
  piezas: ({ hilos }) => ['contador', ...hilos.map(({ numero }) => `hilo-${numero}`)],
  examinar,
  invariantes: [
    {
      nombre: 'al acabar, el contador vale lo que han sumado entre todos',
      seCumple: (estado) => quedan(estado).length > 0 || estado.contador === total(estado),
      exigible: (estado) => !estado.sePuedePartir,
    },
    {
      nombre: 'el contador nunca pasa de lo que se ha sumado de verdad',
      seCumple: ({ contador, hilos, cuanto }) =>
        contador <= hilos.reduce((suma, { hechas }) => suma + hechas, 0) * cuanto,
    },
  ],
};

const valoresPosibles = (finales: readonly { readonly estado: Estado }[]): readonly number[] =>
  [...new Set(finales.map(({ estado }) => estado.contador))].sort((uno, otro) => uno - otro);

const enumerar = (valores: readonly number[]): string => valores.map(conMillares).join(' o en ');

const perderUna: Escena = {
  id: 'perder-una',
  titulo: 'Dos hilos suman uno cada uno',
  invitacion:
    'Tú decides quién da cada paso. Prueba primero a que uno acabe antes de que empiece el otro. Después busca un orden en el que el contador acabe en 1.',
  configuracion: { hilos: 2, vueltas: 1, cuanto: 1, instruccion: 'separadas', procesadores: 2 },
  horizonte: 6,
  fotogramas: [0, 2, 4, 6],
  prediccion: {
    pregunta: '¿En cuánto puede acabar el contador?',
    opciones: ['Siempre en 2', 'Siempre en 1', 'Unas veces en 1 y otras en 2'],
    segun: 'todas-las-historias',
    correcta: (finales) => {
      const valores = valoresPosibles(finales);
      if (valores.length > 1) return 2;
      return valores[0] === 2 ? 0 : 1;
    },
    explicacion: (finales) =>
      `La cuenta puede acabar en ${enumerar(valoresPosibles(finales))}. Basta con que los dos lean antes de que ninguno guarde para que uno de los dos escriba encima del otro.`,
  },
};

const elMinimo: Escena = {
  id: 'el-minimo',
  titulo: 'La peor de todas las historias',
  invitacion:
    'Ahora cada hilo suma tres veces. Intenta dejar el contador lo más bajo posible. Pista: un hilo puede guardar algo que leyó hace mucho.',
  configuracion: { hilos: 2, vueltas: 3, cuanto: 1, instruccion: 'separadas', procesadores: 2 },
  horizonte: 18,
  fotogramas: [0, 6, 12, 18],
  prediccion: {
    pregunta: '¿Cuál es el valor más bajo en el que puede acabar?',
    opciones: ['1', '2', '3', '6'],
    segun: 'todas-las-historias',
    correcta: (finales) => ['1', '2', '3', '6'].indexOf(String(valoresPosibles(finales)[0])),
    explicacion: (finales) => {
      const [peor = 0] = valoresPosibles(finales);
      return `De todas las historias posibles, la peor deja un ${peor} en vez de un 6. Un hilo lee el 0 y se para. El otro da dos vueltas, y el primero guarda su 1 encima. Entonces el segundo empieza su última vuelta, lee ese 1 y se para. El primero termina las suyas, y el segundo guarda un 2 encima de todo.`;
    },
  },
};

const deGolpe: Escena = {
  id: 'de-golpe',
  titulo: 'Lo que hace el programa con -O2',
  invitacion:
    'El compilador ha convertido el bucle en una sola suma de diez millones. Es una instrucción, pero cada procesador la hace por dentro en tres pasos. Busca un orden en el que se pierda.',
  configuracion: { hilos: 2, vueltas: 1, cuanto: 10_000_000, instruccion: 'unida', procesadores: 2 },
  horizonte: 6,
  fotogramas: [0, 2, 4, 6],
  prediccion: {
    pregunta: '¿Puede perderse algo si cada hilo suma una sola vez?',
    opciones: [
      'No, porque una instrucción no se puede partir',
      'Sí, unas pocas unidades',
      'Sí, diez millones de una vez',
    ],
    segun: 'todas-las-historias',
    correcta: (finales) => {
      const [menor = 0] = valoresPosibles(finales);
      const perdido = 20_000_000 - menor;
      if (perdido === 0) return 0;
      return perdido < 10_000_000 ? 1 : 2;
    },
    explicacion: (finales) =>
      `La cuenta puede acabar en ${enumerar(valoresPosibles(finales))}. Los pasos siguen siendo tres. Ocurre muy pocas veces, porque los dos hilos tienen que coincidir en un instante, y por eso en las pruebas sale siempre bien.`,
  },
};

const unProcesador: Escena = {
  id: 'un-procesador',
  titulo: 'La misma instrucción con un solo procesador',
  invitacion:
    'Con un procesador, los hilos se turnan, y el turno solo puede acabar entre dos instrucciones. Compara con lo que pasaba antes.',
  configuracion: { hilos: 2, vueltas: 3, cuanto: 1, instruccion: 'unida', procesadores: 1 },
  horizonte: 6,
  fotogramas: [0, 3, 6],
  prediccion: {
    pregunta: '¿En cuánto acaba si los dos hilos se turnan en un procesador?',
    opciones: ['Siempre en 6', 'Entre 2 y 6'],
    segun: 'todas-las-historias',
    correcta: (finales) => (valoresPosibles(finales).join() === '6' ? 0 : 1),
    explicacion: (finales) =>
      `En todas las historias sale ${enumerar(valoresPosibles(finales))}. Un cambio de hilo no puede caer dentro de una instrucción. Con dos procesadores la protección desaparece sin que cambie una letra del programa.`,
  },
};

const atomica: Escena = {
  id: 'atomica',
  titulo: 'Una suma que nadie puede partir',
  invitacion:
    'Con `lock` delante, el procesador no suelta la línea de caché hasta haber guardado. Intenta que se pierda algo.',
  configuracion: { hilos: 2, vueltas: 3, cuanto: 1, instruccion: 'atomica', procesadores: 2 },
  horizonte: 6,
  fotogramas: [0, 3, 6],
  prediccion: {
    pregunta: '¿En cuánto acaba con dos procesadores y una suma atómica?',
    opciones: ['Siempre en 6', 'Entre 2 y 6'],
    segun: 'todas-las-historias',
    correcta: (finales) => (valoresPosibles(finales).join() === '6' ? 0 : 1),
    explicacion: (finales) =>
      `En todas las historias sale ${enumerar(valoresPosibles(finales))}. Leer, sumar y guardar ocurren sin que nadie pueda meterse en medio.`,
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'A tu manera',
  invitacion: 'Cambia cuántos hilos hay, cuántas veces suman y con qué instrucción.',
  configuracion: { hilos: 3, vueltas: 2, cuanto: 1, instruccion: 'separadas', procesadores: 2 },
  horizonte: 60,
  fotogramas: [0],
};

const ficha: FichaDeMesa = {
  id: 'ins-contador-compartido',
  titulo: 'Un contador para varios hilos',
  resumen:
    'Varios hilos suman en la misma variable y tú decides quién da cada paso. Se ve qué tiene cada uno en su registro, cuándo se queda viejo y en qué orden se pierden sumas.',
  representa: [
    'Los tres pasos son los del bucle que genera GCC sin optimizar, cargar, sumar y guardar, y entre ellos puede colarse otro hilo.',
    'Una instrucción que suma en la memoria no se puede partir con un cambio de hilo, pero dos procesadores sí pueden mezclar sus pasos.',
    'La suma atómica lee, suma y guarda sin que nadie se meta en medio.',
  ],
  omite: [
    'Aquí los pasos ocurren de uno en uno. En la máquina hay millones por segundo y la coincidencia es cuestión de suerte, así que las veces que se pierde algo no se pueden contar con este instrumento.',
    'No se ven las cachés ni los búferes de escritura. Con una sola variable el resultado no cambia. Con dos, sí, y de eso tratan los modelos de memoria.',
    'Para la norma de C este programa no tiene significado. Lo que se ve es lo que hacen los procesadores con las instrucciones que suele generar el compilador.',
  ],
  fuentes: [{ recurso: '03-libro-2023-ostep-26-threads-intro', lugar: '§26.3 y §26.4, figuras 26.6 y 26.7' }],
};

export const mesaDelContador: MesaDelContador = {
  ficha,
  motor,
  escenarios: [perderUna, elMinimo, deGolpe, unProcesador, atomica, libre],
};

export default registrar(mesaDelContador);
