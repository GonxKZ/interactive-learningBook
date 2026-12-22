/** Las piezas del instrumento: el programa con sus líneas y sus huecos, las variables y los trozos pedidos. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { compilar, huecosDe } from './maquina.ts';
import type { Configuracion, Estado, Fin, Linea, Trozo, Variable } from './maquina.ts';
import { PROGRAMA, enC, enLista, final, idDeHueco, idDeTrozo, idDeVariable, liberacionDe } from './textos.ts';

type LineaFija = Exclude<Linea, { hace: 'hueco' }>;

/** Un renglón del programa, que es una línea ya escrita o un hueco con los `free` que le hayan puesto. */
type Renglon = {
  readonly id: IdPieza;
  /** Los pasos del programa compilado que salen de él. Un hueco puede no dar ninguno o dar varios. */
  readonly pasos: readonly number[];
  readonly enLaSalida: boolean;
} & ({ readonly linea: LineaFija } | { readonly hueco: string; readonly liberan: readonly string[] });

export function renglones({ lineas, puestos }: Configuracion): readonly Renglon[] {
  const todos: Renglon[] = [];
  let paso = 0;
  let numero = 0;
  const siguiente = (): number => {
    paso += 1;
    return paso - 1;
  };
  const recorrer = (unas: readonly Linea[], enLaSalida: boolean): void => {
    for (const linea of unas) {
      if (linea.hace === 'hueco') {
        const liberan = puestos.filter(({ hueco }) => hueco === linea.id).map(({ variable }) => variable);
        const pasos = liberan.map(siguiente);
        todos.push({ id: idDeHueco(linea.id), pasos, enLaSalida, hueco: linea.id, liberan });
      } else {
        numero += 1;
        todos.push({ id: `${PROGRAMA}/linea-${numero}`, pasos: [siguiente()], enLaSalida, linea });
        if (linea.hace === 'si-falla') recorrer(linea.dentro, true);
      }
    }
  };
  recorrer(lineas, false);
  return todos;
}

export function piezas({ variables, trozos }: Estado): readonly IdPieza[] {
  return [
    PROGRAMA,
    ...variables.map(({ nombre }) => idDeVariable(nombre)),
    ...trozos.map(({ nombre }) => idDeTrozo(nombre)),
  ];
}

/** Qué ha sido de un renglón que da al menos un paso. */
function marcha({ ahora, fin, configuracion }: Estado, { pasos, enLaSalida }: Renglon): string {
  if (pasos.includes(ahora)) {
    if (fin === null) return 'le toca';
    return 'donde' in fin ? 'aquí se ha detenido' : 'aquí ha acabado';
  }
  if (pasos.every((paso) => paso > ahora)) return fin === null ? 'todavía no' : 'no se ha ejecutado';
  return enLaSalida && !configuracion.falla ? 'se ha saltado' : 'ejecutada';
}

function queHace(linea: LineaFija): string {
  switch (linea.hace) {
    case 'crear':
      return `Pide un trozo de memoria y guarda su dirección en \`${linea.en}\`. Desde aquí, alguien tiene que liberarlo.`;
    case 'copiar':
      return `Copia la dirección que hay en \`${linea.de}\`, y el trozo no. Se puede liberar por cualquiera de las dos variables, pero solo una vez.`;
    case 'mirar':
      return 'Recibe el trozo prestado. Lo lee y, al volver, sigue siendo de quien llamó.';
    case 'guardar':
      return 'Se queda con el trozo y lo libera cuando acaba con él. Quien llama no debe volver a tocarlo, aunque su variable siga guardando la dirección.';
    case 'si-falla':
      return 'Las líneas que van dentro solo se ejecutan si algo ha fallado.';
    case 'salir':
      return 'Acaba el programa antes de tiempo. Lo que hay más abajo no se ejecuta, y los `free` que haya allí tampoco.';
  }
}

function piezaDeRenglon(estado: Estado, renglon: Renglon): PiezaViva {
  const comun = { id: renglon.id, padre: PROGRAMA, partes: [], relaciones: [] };
  if ('linea' in renglon) {
    return {
      ...comun,
      nombre: `\`${enC(renglon.linea)}\``,
      valor: marcha(estado, renglon),
      explicacion: queHace(renglon.linea),
    };
  }
  const { hueco, liberan, pasos } = renglon;
  const visibles = huecosDe(estado.configuracion.lineas).get(hueco) ?? [];
  const caben = `Aquí se puede liberar por ${enLista(visibles)}`;
  return {
    ...comun,
    nombre: `El hueco ${hueco}`,
    valor:
      pasos.length === 0
        ? 'vacío'
        : `${liberan.map((variable) => `\`${liberacionDe(variable)}\``).join(' ')}, ${marcha(estado, renglon)}`,
    explicacion:
      visibles.length === 0
        ? 'Aquí no hay ninguna variable declarada, así que no se puede liberar nada.'
        : `${caben}, que es lo que hay declarado antes de este punto.`,
  };
}

const COMO_ACABA: Readonly<Record<Fin['como'], string>> = {
  limpio: 'ha acabado bien',
  fuga: 'ha acabado y pierde memoria',
  'doble-liberacion': 'detenido, porque libera algo dos veces',
  'uso-tras-liberar': 'detenido, porque usa algo ya liberado',
};

function piezaDelPrograma(estado: Estado): PiezaViva {
  const { fin, configuracion, ahora } = estado;
  const paso = compilar(configuracion)[ahora];
  const donde = paso?.hace === 'liberar' ? `, en el hueco ${paso.hueco}` : '';
  const comun = {
    id: PROGRAMA,
    padre: null,
    nombre: 'El programa',
    partes: renglones(configuracion).map(({ id }) => id),
    relaciones: [],
  };
  if (fin === null) {
    return {
      ...comun,
      valor: paso === undefined ? 'va por el final' : `va por \`${enC(paso)}\`${donde}`,
      explicacion:
        'Las líneas ya están escritas. En los huecos puedes poner `free`, y cada vez que cambias uno el programa vuelve a empezar.',
    };
  }
  return {
    ...comun,
    valor: COMO_ACABA[fin.como],
    explicacion: final(fin),
  };
}

function piezaDeVariable({ nombre, trozo }: Variable, liberado: boolean): PiezaViva {
  return {
    id: idDeVariable(nombre),
    padre: null,
    nombre: `La variable \`${nombre}\``,
    valor: liberado ? 'una dirección que ya no sirve' : `la dirección del trozo de \`${trozo}\``,
    explicacion: liberado
      ? `El trozo de \`${trozo}\` ya está liberado, y nadie ha borrado su dirección de aquí. C no define lo que pasa si se usa o si se libera otra vez.`
      : 'Guarda una dirección, y eso no dice si le toca liberar a ella. En C lo tiene que saber quien escribe.',
    partes: [],
    relaciones: [
      {
        tipo: 'apunta',
        hacia: idDeTrozo(trozo),
        explicacion: liberado ? 'Aquí estaba lo que señalaba.' : 'Por esta dirección se llega al trozo.',
      },
    ],
  };
}

/** Cómo se ve el trozo en el que ha tropezado el programa. */
const TROPIEZO = {
  'doble-liberacion': {
    valor: 'ya estaba liberado, y se intenta liberar otra vez',
    explicacion:
      'Un trozo se libera una sola vez. Cuando llega el segundo `free`, puede ser ya de otra parte del programa.',
  },
  'uso-tras-liberar': {
    valor: 'ya estaba liberado, y se intenta usar',
    explicacion:
      'Sus bytes pueden seguir como estaban o ser ya de otra parte del programa. En C no lo comprueba nadie.',
  },
} as const;

function piezaDeTrozo({ fin, variables }: Estado, { nombre, liberado }: Trozo): PiezaViva {
  const comun = {
    id: idDeTrozo(nombre),
    padre: null,
    nombre: `El trozo de \`${nombre}\``,
    partes: [],
    relaciones: [],
  };
  if (liberado && fin !== null && 'trozo' in fin && fin.trozo === nombre) {
    return { ...comun, ...TROPIEZO[fin.como] };
  }
  if (liberado) {
    return {
      ...comun,
      valor: 'liberado',
      explicacion: 'Ha vuelto al montón, que puede dárselo a quien pida memoria después.',
    };
  }
  if (fin?.como === 'fuga') {
    return {
      ...comun,
      valor: 'perdido',
      termino: 'fuga-de-memoria',
      explicacion:
        'El programa ha acabado sin liberarlo. Aquí el sistema operativo recupera la memoria del proceso, y en un programa que no para, la fuga se repite.',
    };
  }
  const quienes = variables.filter(({ trozo }) => trozo === nombre).map((variable) => variable.nombre);
  return {
    ...comun,
    valor: `sin liberar, y se llega por ${enLista(quienes)}`,
    explicacion: 'Está pedido, y alguien tiene que liberarlo una sola vez, por la variable que sea.',
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === PROGRAMA) return piezaDelPrograma(estado);
  const renglon = renglones(estado.configuracion).find((otro) => otro.id === id);
  if (renglon !== undefined) return piezaDeRenglon(estado, renglon);
  const trozo = estado.trozos.find(({ nombre }) => idDeTrozo(nombre) === id);
  if (trozo !== undefined) return piezaDeTrozo(estado, trozo);
  const variable = estado.variables.find(({ nombre }) => idDeVariable(nombre) === id);
  if (variable === undefined) return null;
  const liberado = estado.trozos.some(({ nombre, liberado: ya }) => nombre === variable.trozo && ya);
  return piezaDeVariable(variable, liberado);
}
