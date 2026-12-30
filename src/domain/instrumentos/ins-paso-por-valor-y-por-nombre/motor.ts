/** Una llamada a un procedimiento de ALGOL 60, con cada argumento por valor o por nombre. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, RelacionViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { escribir, leer, limpiar, seLee, sueltasDe } from './expresion.ts';
import type { Expresion, NoSeLee } from './expresion.ts';
import { ANCHO, ARGUMENTOS, FUERA, PROCEDIMIENTOS, preparar } from './procedimientos.ts';
import type { Instruccion, Llamada, Preparado } from './procedimientos.ts';

export type Configuracion = Llamada;

/** Una de las veces que se ha calculado un argumento. */
export interface Apunte {
  readonly parametro: string;
  readonly valor: number;
  /** Si se ha calculado para guardar algo en él, el sitio que es: `v[1]`. */
  readonly sitio: string | null;
}

export interface Memoria {
  readonly variables: Readonly<Record<string, number | null>>;
  /** De `v[1]` a `v[4]`. */
  readonly v: readonly number[];
  readonly dentro: Readonly<Record<string, number | null>>;
}

export interface Tropiezo {
  readonly tipo: 'tropiezo';
  readonly porque: string;
}

export interface Estado extends Configuracion {
  readonly preparado: Preparado | NoSeLee;
  readonly donde: number;
  readonly memoria: Memoria;
  /** Uno por cada vez que se ha calculado un argumento, desde que se entró. */
  readonly apuntes: readonly Apunte[];
  /** Los del último paso. */
  readonly ultimos: readonly Apunte[];
  readonly pasos: number;
  readonly fin: 'bien' | 'no-acaba' | Tropiezo | null;
}

export type Accion =
  { readonly tipo: 'sigue' } | { readonly tipo: 'cambia-el-modo'; readonly parametro: string };

interface ConPiezas {
  readonly piezas: readonly IdPieza[];
}

export type Suceso =
  | ({
      readonly tipo: 'hace';
      readonly instruccion: Instruccion;
      readonly valor: number;
      readonly apuntes: readonly Apunte[];
      /** La variable en la que ha escrito, si ha escrito en alguna. */
      readonly destino: IdPieza | null;
      readonly acaba: boolean;
    } & ConPiezas)
  | ({ readonly tipo: 'tropieza'; readonly porque: string } & ConPiezas)
  | ({ readonly tipo: 'no-acaba' } & ConPiezas)
  | ({ readonly tipo: 'vuelve-a-empezar' } & ConPiezas)
  | { readonly tipo: 'no-hay'; readonly parametro: string }
  | { readonly tipo: 'ya-esta' };

export const AL_EMPEZAR = { variables: { i: 3, t: 7 }, v: [2, 4, 1, 3] } as const;
/** Con la fórmula que se quiera puede no acabar nunca, así que se corta. */
export const MAXIMO = 80;

export const conComa = (valor: number): string => String(Number(valor.toFixed(4))).replace('.', ',');

function empezar({ procedimiento, argumentos, porValor, renombra }: Configuracion): Estado {
  const { parametros } = PROCEDIMIENTOS[procedimiento];
  const llamada: Llamada = {
    procedimiento,
    argumentos: Object.fromEntries(
      parametros.map((cual) => [
        cual,
        limpiar(argumentos[cual] ?? ARGUMENTOS[procedimiento][cual] ?? '').slice(0, ANCHO),
      ]),
    ),
    porValor: parametros.filter((cual) => porValor.includes(cual)),
    renombra,
  };
  const preparado = preparar(llamada);
  const dentro = preparado.tipo === 'preparado' ? preparado.dentro : [];
  return {
    ...llamada,
    preparado,
    donde: 0,
    memoria: { ...AL_EMPEZAR, dentro: Object.fromEntries(dentro.map((cual) => [cual, null])) },
    apuntes: [],
    ultimos: [],
    pasos: 0,
    fin: null,
  };
}

/** Lo que hace ALGOL al meter un real en un sitio de enteros: el entero más cercano. */
const redondo = (valor: number): number => Math.floor(valor + 0.5);

class NoSePuede extends Error {}

interface Sitio {
  readonly de: 'dentro' | 'variables' | 'v';
  readonly nombre: string;
  readonly lugar: number;
}

const nombreDe = ({ de, nombre, lugar }: Sitio): string => (de === 'v' ? `${nombre}[${lugar}]` : nombre);

const piezaDe = ({ de, nombre, lugar }: Sitio): IdPieza =>
  de === 'v' ? `fuera/${nombre}/${lugar}` : `${de === 'dentro' ? 'dentro' : 'fuera'}/${nombre}`;

/** Calcula expresiones con la memoria de ahora, y apunta cada argumento que haya habido que calcular. */
function calculadora({ variables, v, dentro }: Memoria, apuntes: Apunte[]) {
  const sitioDe = (e: Expresion): Sitio => {
    if (e.tipo === 'argumento') {
      const sitio = sitioDe(e.expresion);
      apuntes.push({ parametro: e.parametro, valor: leerDe(sitio) ?? 0, sitio: nombreDe(sitio) });
      return sitio;
    }
    if (e.tipo === 'elemento') {
      const lugar = redondo(valorDe(e.indice));
      if (lugar < 1 || lugar > v.length)
        throw new NoSePuede(`No hay ningún \`${e.de}[${lugar}]\`. Van del 1 al ${v.length}`);
      return { de: 'v', nombre: e.de, lugar };
    }
    const nombre = e.tipo === 'variable' ? e.nombre : '';
    return { de: nombre in dentro ? 'dentro' : 'variables', nombre, lugar: 0 };
  };
  const leerDe = ({ de, nombre, lugar }: Sitio): number | null => {
    if (de === 'v') return v[lugar - 1] ?? null;
    return (de === 'dentro' ? dentro[nombre] : variables[nombre]) ?? null;
  };
  const valorDe = (e: Expresion): number => {
    switch (e.tipo) {
      case 'numero':
        return e.valor;
      case 'argumento': {
        const valor = valorDe(e.expresion);
        apuntes.push({ parametro: e.parametro, valor, sitio: null });
        return valor;
      }
      case 'opera': {
        const [a, b] = [valorDe(e.a), valorDe(e.b)];
        if (e.signo === '+') return a + b;
        if (e.signo === '-') return a - b;
        if (e.signo === '×') return a * b;
        if (b === 0) throw new NoSePuede('Hay que dividir entre cero');
        return a / b;
      }
      case 'variable':
      case 'elemento': {
        const sitio = sitioDe(e);
        const valor = leerDe(sitio);
        if (valor === null) throw new NoSePuede(`\`${sitio.nombre}\` no vale nada todavía`);
        return valor;
      }
    }
  };
  return { sitioDe, leerDe, valorDe };
}

function guardar(memoria: Memoria, { de, nombre, lugar }: Sitio, valor: number): Memoria {
  if (de === 'v') return { ...memoria, v: memoria.v.with(lugar - 1, valor) };
  return { ...memoria, [de]: { ...memoria[de], [nombre]: valor } };
}

/** Un argumento por valor se calcula al entrar, cuando las variables de dentro aún no existen. */
const antesDeEntrar = (memoria: Memoria): Memoria => ({ ...memoria, dentro: {} });

interface Hecho {
  readonly memoria: Memoria;
  readonly donde: number;
  readonly valor: number;
  /** Dónde ha escrito. */
  readonly en: Sitio | null;
}

function hacer(
  instruccion: Instruccion,
  estado: Estado,
  enteras: readonly string[],
  apuntes: Apunte[],
): Hecho {
  const { memoria, donde } = estado;
  const { sitioDe, leerDe, valorDe } = calculadora(memoria, apuntes);
  const enSuSitio = (sitio: Sitio, valor: number): number =>
    sitio.de === 'v' || enteras.includes(sitio.nombre) ? redondo(valor) : valor;
  switch (instruccion.tipo) {
    case 'entra': {
      const sitio: Sitio = { de: 'dentro', nombre: instruccion.parametro, lugar: 0 };
      const { valorDe: alEntrar } = calculadora(antesDeEntrar(memoria), apuntes);
      const valor = enSuSitio(sitio, alEntrar(instruccion.valor));
      apuntes.push({ parametro: instruccion.parametro, valor, sitio: null });
      return { memoria: guardar(memoria, sitio, valor), donde: donde + 1, valor, en: sitio };
    }
    case 'asigna': {
      // Primero se sabe dónde se va a guardar y después qué, en ese orden.
      const sitio = sitioDe(instruccion.donde);
      const valor = enSuSitio(sitio, valorDe(instruccion.valor));
      return { memoria: guardar(memoria, sitio, valor), donde: donde + 1, valor, en: sitio };
    }
    case 'empieza': {
      const sitio = sitioDe(instruccion.variable);
      return { memoria: guardar(memoria, sitio, 1), donde: donde + 1, valor: 1, en: sitio };
    }
    case 'mira': {
      const [ahora, hasta] = [valorDe(instruccion.variable), valorDe(instruccion.hasta)];
      return { memoria, donde: ahora > hasta ? instruccion.fuera : donde + 1, valor: hasta, en: null };
    }
    case 'avanza': {
      const sitio = sitioDe(instruccion.variable);
      const valor = (leerDe(sitio) ?? 0) + 1;
      return { memoria: guardar(memoria, sitio, valor), donde: instruccion.vuelve, valor, en: sitio };
    }
  }
}

/** Cada vez que se ha calculado ese argumento. */
export const delArgumento = ({ apuntes }: Estado, parametro: string): readonly Apunte[] =>
  apuntes.filter((uno) => uno.parametro === parametro);

/** Las variables que mira ahora un argumento, y por qué. Uno por valor deja de mirar en cuanto se calcula. */
function loQueMira({ preparado, memoria, argumentos, porValor }: Estado, parametro: string) {
  const leido = leer(argumentos[parametro] ?? '', FUERA);
  const vaPorValor = porValor.includes(parametro);
  if (preparado.tipo === 'no-se-lee' || !seLee(leido)) return [];
  if (vaPorValor && memoria.dentro[parametro] !== null) return [];
  const { sitioDe } = calculadora(vaPorValor ? antesDeEntrar(memoria) : memoria, []);
  const texto = escribir(leido);
  const porque = (sitio: Sitio): string => {
    if (sitio.de === 'dentro')
      return `Quien llama tiene otra \`${sitio.nombre}\`, y aquí se confunde con esta.`;
    if (vaPorValor || leido.tipo === 'opera') return `Hace falta para calcular \`${texto}\`.`;
    if (leido.tipo === 'variable') return 'Es esa misma variable, sin ninguna copia.';
    return texto === nombreDe(sitio)
      ? 'Es ese mismo elemento, sin ninguna copia.'
      : `Ahora mismo, \`${texto}\` es \`${nombreDe(sitio)}\`.`;
  };
  const miradas = new Map<IdPieza, string>();
  for (const suelta of sueltasDe(leido))
    try {
      const sitio = sitioDe(suelta);
      miradas.set(piezaDe(sitio), porque(sitio));
    } catch (error) {
      // El índice se sale del array, así que ahora no mira ninguno.
      if (!(error instanceof NoSePuede)) throw error;
    }
  return [...miradas].map(([pieza, explicacion]) => ({ pieza, explicacion }));
}

/** Las variables que mira ahora un argumento, sin las que solo dicen qué elemento es. */
export const dondeMira = (estado: Estado, parametro: string): readonly IdPieza[] =>
  loQueMira(estado, parametro).map(({ pieza }) => pieza);

const textoDe = ({ preparado }: Estado, linea: number): string =>
  preparado.tipo === 'preparado'
    ? (preparado.lineas[linea]?.trozos ?? []).map(({ texto }) => texto).join('')
    : '';

const lineaDe = (estado: Estado): number | null => {
  const { preparado, donde, fin } = estado;
  if (preparado.tipo !== 'preparado' || fin === 'bien') return null;
  return preparado.instrucciones[donde]?.linea ?? null;
};

const veces = (cuantas: number): string =>
  cuantas === 0 ? 'ninguna vez' : cuantas === 1 ? 'una vez' : `${cuantas} veces`;

const dicho = (valor: number | null | undefined): string =>
  valor === null || valor === undefined ? 'nada todavía' : conComa(valor);

const SUELTA = { padre: null, partes: [], relaciones: [] };

function examinarArgumento(estado: Estado, parametro: string): PiezaViva | null {
  const texto = estado.argumentos[parametro];
  if (texto === undefined) return null;
  const porValor = estado.porValor.includes(parametro);
  const cuantas = delArgumento(estado, parametro).length;
  const relaciones: readonly RelacionViva[] =
    estado.preparado.tipo === 'no-se-lee'
      ? []
      : [
          porValor
            ? {
                tipo: 'alimenta',
                hacia: `dentro/${parametro}`,
                explicacion: 'Se calcula al entrar y se guarda en una variable nueva.',
              }
            : {
                tipo: 'transforma',
                hacia: 'programa',
                explicacion: `Está escrito en todos los sitios donde ponía \`${parametro}\`.`,
              },
          ...loQueMira(estado, parametro).map(
            ({ pieza, explicacion }) => ({ tipo: 'apunta', hacia: pieza, explicacion }) as const,
          ),
        ];
  return {
    id: `argumentos/${parametro}`,
    padre: 'argumentos',
    nombre: `El argumento de \`${parametro}\``,
    valor: `\`${texto}\`, ${porValor ? 'por valor' : 'por nombre'}, calculado ${veces(cuantas)}`,
    explicacion: porValor
      ? 'Después de entrar da igual lo que les pase a sus variables. Ya se ha calculado.'
      : 'Se vuelve a calcular cada vez que se llega a él, con lo que valgan entonces sus variables.',
    termino: porValor ? 'paso-por-valor' : 'paso-por-nombre',
    partes: [],
    relaciones,
  };
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  const { procedimiento, preparado, memoria, argumentos } = estado;
  const [cual = '', parte, lugar] = id.split('/');
  if (lugar !== undefined) {
    const valor = /^[1-9]\d*$/u.test(lugar) ? memoria.v[Number(lugar) - 1] : undefined;
    if (cual !== 'fuera' || parte !== 'v' || valor === undefined) return null;
    return {
      ...SUELTA,
      id,
      padre: 'fuera/v',
      nombre: `\`v[${lugar}]\``,
      valor: conComa(valor),
      explicacion: 'Es un elemento del array de quien llama.',
    };
  }
  if (parte !== undefined) {
    if (cual === 'argumentos') return examinarArgumento(estado, parte);
    if (cual === 'fuera') {
      const deQuienLlama = {
        ...{ id, padre: 'fuera', relaciones: [] },
        explicacion: 'Es de quien llama, y sigue ahí cuando el procedimiento acaba.',
      };
      if (parte === 'v')
        return {
          ...deQuienLlama,
          nombre: 'El array `v`',
          valor: memoria.v.map(conComa).join(', '),
          partes: memoria.v.map((_, donde) => `fuera/v/${donde + 1}`),
        };
      if (!(parte in memoria.variables)) return null;
      return {
        ...deQuienLlama,
        nombre: `\`${parte}\``,
        valor: dicho(memoria.variables[parte]),
        partes: [],
      };
    }
    if (cual !== 'dentro' || !(parte in memoria.dentro)) return null;
    return {
      ...SUELTA,
      id,
      padre: 'dentro',
      nombre: parte === procedimiento ? 'Lo que devuelve' : `\`${parte}\``,
      valor: dicho(memoria.dentro[parte]),
      explicacion:
        parte === procedimiento
          ? 'En ALGOL se devuelve un valor dándoselo al nombre del procedimiento.'
          : estado.porValor.includes(parte)
            ? 'Es una variable nueva, que empieza con lo que valía el argumento.'
            : 'Es una variable del procedimiento. Se crea al entrar y desaparece al salir.',
    };
  }
  switch (id) {
    case 'programa': {
      const linea = lineaDe(estado);
      return {
        ...SUELTA,
        id,
        nombre: 'Lo que se ejecuta',
        valor:
          preparado.tipo === 'no-se-lee'
            ? `nada. ${preparado.porque}`
            : linea === null
              ? 'ha acabado'
              : `\`${textoDe(estado, linea).trim()}\``,
        explicacion: 'Es el cuerpo del procedimiento, con cada argumento por nombre escrito en su sitio.',
        relaciones: [{ tipo: 'controla', hacia: 'fuera', explicacion: 'Puede cambiar lo de quien llama.' }],
      };
    }
    case 'argumentos':
      return {
        ...SUELTA,
        id,
        nombre: 'Los argumentos',
        valor: Object.values(argumentos)
          .map((texto) => `\`${texto}\``)
          .join(', '),
        explicacion: `Lo que se ha escrito al llamar a \`${PROCEDIMIENTOS[procedimiento].cabecera}\`.`,
        partes: Object.keys(argumentos).map((cada) => `argumentos/${cada}`),
      };
    case 'fuera':
      return {
        ...SUELTA,
        id,
        nombre: 'Las variables de quien llama',
        valor: `${FUERA.variables.map((cada) => `\`${cada}\` vale ${dicho(memoria.variables[cada])}`).join(', ')} y \`v\` es ${memoria.v.map(conComa).join(', ')}`,
        explicacion: 'Un argumento por nombre las usa directamente, y el procedimiento las puede cambiar.',
        partes: [...FUERA.variables, ...FUERA.arrays].map((cada) => `fuera/${cada}`),
      };
    case 'dentro': {
      const nombres = Object.keys(memoria.dentro);
      return {
        ...SUELTA,
        id,
        nombre: 'Las variables de esta llamada',
        valor:
          nombres.length === 0
            ? 'ninguna'
            : nombres.map((cada) => `\`${cada}\` vale ${dicho(memoria.dentro[cada])}`).join(', '),
        explicacion: 'Se crean al entrar. Las que van por valor, también.',
        partes: nombres.map((cada) => `dentro/${cada}`),
      };
    }
    default:
      return null;
  }
}

const RAICES: readonly IdPieza[] = ['programa', 'argumentos', 'fuera', 'dentro'];

const todas = (estado: Estado, desde: readonly IdPieza[] = RAICES): readonly IdPieza[] =>
  desde.flatMap((id) => [id, ...todas(estado, examinar(estado, id)?.partes ?? [])]);

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  [...new Set([...todas(antes), ...todas(ahora)])].filter((id) =>
    haCambiado(examinar(antes, id), examinar(ahora, id)),
  );

function seguir(estado: Estado): Transicion<Estado, Suceso> {
  const { preparado, donde, fin, pasos } = estado;
  if (preparado.tipo === 'no-se-lee' || fin !== null) return { estado, sucesos: [{ tipo: 'ya-esta' }] };
  const instruccion = preparado.instrucciones[donde];
  if (instruccion === undefined) return { estado, sucesos: [{ tipo: 'ya-esta' }] };
  if (pasos >= MAXIMO) {
    const cortado: Estado = { ...estado, ultimos: [], fin: 'no-acaba' };
    return { estado: cortado, sucesos: [{ tipo: 'no-acaba', piezas: cambiadas(estado, cortado) }] };
  }
  const apuntes: Apunte[] = [];
  try {
    const { memoria, donde: sigue, valor, en } = hacer(instruccion, estado, preparado.enteras, apuntes);
    const acaba = sigue >= preparado.instrucciones.length;
    const siguiente: Estado = {
      ...estado,
      memoria,
      donde: sigue,
      apuntes: [...estado.apuntes, ...apuntes],
      ultimos: apuntes,
      pasos: pasos + 1,
      fin: acaba ? 'bien' : null,
    };
    return {
      estado: siguiente,
      sucesos: [
        {
          ...{ tipo: 'hace', instruccion, valor, apuntes, acaba },
          destino: en === null ? null : piezaDe(en),
          piezas: cambiadas(estado, siguiente),
        },
      ],
    };
  } catch (error) {
    if (!(error instanceof NoSePuede)) throw error;
    const porque = error.message;
    const parado: Estado = {
      ...estado,
      apuntes: [...estado.apuntes, ...apuntes],
      ultimos: apuntes,
      fin: { tipo: 'tropiezo', porque },
    };
    return {
      estado: parado,
      sucesos: [{ tipo: 'tropieza', porque, piezas: cambiadas(estado, parado) }],
    };
  }
}

const enLista = (partes: readonly string[]): string =>
  partes.length < 2 ? (partes[0] ?? '') : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;

function narrarLoHecho({ instruccion, valor, apuntes, acaba }: Extract<Suceso, { tipo: 'hace' }>): string {
  const contados = [...new Set(apuntes.map(({ parametro }) => parametro))].map((cual, lugar) => {
    const suyos = apuntes.filter(({ parametro }) => parametro === cual);
    return `el ${lugar === 0 ? 'argumento de' : 'de'} \`${cual}\` ${veces(suyos.length)}`;
  });
  const cuenta =
    contados.length === 0 || instruccion.tipo === 'entra'
      ? ''
      : ` Para eso se ha calculado ${enLista(contados)}.`;
  const final = acaba ? ' Con eso acaba.' : '';
  switch (instruccion.tipo) {
    case 'entra':
      return `Antes de empezar se calcula \`${escribir(instruccion.valor)}\`, que da ${conComa(valor)}, y se guarda en \`${instruccion.parametro}\`.${final}`;
    case 'asigna':
      return `\`${escribir(instruccion.donde)}\` pasa a valer ${conComa(valor)}.${cuenta}${final}`;
    case 'empieza':
      return `Empieza el bucle, y \`${escribir(instruccion.variable)}\` pasa a valer 1.${cuenta}`;
    case 'mira':
      return `Se compara \`${escribir(instruccion.variable)}\` con ${conComa(valor)} para saber si queda otra vuelta.${cuenta}${final}`;
    case 'avanza':
      return `Se suma uno, y \`${escribir(instruccion.variable)}\` pasa a valer ${conComa(valor)}.${cuenta}`;
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-paso-por-valor-y-por-nombre',
  iniciar: empezar,
  reducir: (estado, accion) => {
    switch (accion.tipo) {
      case 'sigue':
        return seguir(estado);
      case 'cambia-el-modo': {
        const { parametro } = accion;
        if (!(parametro in estado.argumentos)) return { estado, sucesos: [{ tipo: 'no-hay', parametro }] };
        const porValor = estado.porValor.includes(parametro)
          ? estado.porValor.filter((cual) => cual !== parametro)
          : [...estado.porValor, parametro];
        const siguiente = empezar({ ...estado, porValor });
        return {
          estado: siguiente,
          sucesos: [{ tipo: 'vuelve-a-empezar', piezas: cambiadas(estado, siguiente) }],
        };
      }
    }
  },
  siguiente: ({ preparado, fin }) =>
    preparado.tipo === 'preparado' && fin === null ? { tipo: 'sigue' } : null,
  describir: (accion, estado) => {
    switch (accion.tipo) {
      case 'sigue': {
        const linea = lineaDe(estado);
        return linea === null ? 'No queda nada por hacer' : `Ejecuta \`${textoDe(estado, linea).trim()}\``;
      }
      case 'cambia-el-modo':
        return estado.porValor.includes(accion.parametro)
          ? `Pasa \`${accion.parametro}\` por nombre`
          : `Pasa \`${accion.parametro}\` por valor`;
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'hace':
        return { texto: narrarLoHecho(suceso), piezas: suceso.piezas };
      case 'tropieza':
        return { texto: `${suceso.porque}. El programa se para.`, piezas: suceso.piezas };
      case 'no-acaba':
        return {
          texto: `Lleva ${MAXIMO} pasos y no parece que vaya a acabar. Se corta aquí.`,
          piezas: suceso.piezas,
        };
      case 'vuelve-a-empezar':
        return { texto: 'Se prepara la llamada otra vez.', piezas: suceso.piezas };
      case 'no-hay':
        return { texto: `Este procedimiento no tiene ningún parámetro \`${suceso.parametro}\`.` };
      case 'ya-esta':
        return { texto: 'No queda nada por hacer.' };
    }
  },
  piezas: () => RAICES,
  examinar,
  invariantes: [
    {
      nombre: 'un argumento por valor se calcula una vez como mucho',
      seCumple: (estado) => estado.porValor.every((cual) => delArgumento(estado, cual).length <= 1),
    },
    {
      nombre: 'quien llama conserva lo que tenía',
      seCumple: ({ memoria: { variables, v } }) =>
        FUERA.variables.every((cual) => variables[cual] === AL_EMPEZAR.variables[cual]) &&
        AL_EMPEZAR.v.every((valor, lugar) => v[lugar] === valor),
      exigible: ({ procedimiento, porValor }) =>
        PROCEDIMIENTOS[procedimiento].asignados.every((cual) => porValor.includes(cual)),
    },
  ],
};
