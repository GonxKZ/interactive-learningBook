/** Una llamada a un procedimiento de ALGOL 60, con cada argumento por valor o por nombre. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, RelacionViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { escribir, limpiar } from './expresion.ts';
import type { Expresion, NoSeLee } from './expresion.ts';
import { ARGUMENTOS, FUERA, PROCEDIMIENTOS, preparar } from './procedimientos.ts';
import type { IdProcedimiento, Instruccion, Llamada, Preparado } from './procedimientos.ts';

export type Configuracion = Llamada;

/** Una de las veces que se ha calculado un argumento. */
export interface Apunte {
  readonly parametro: string;
  readonly valor: number;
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
  readonly veces: Readonly<Record<string, number>>;
  readonly ultimos: readonly Apunte[];
  readonly pasos: number;
  readonly fin: 'bien' | 'no-acaba' | Tropiezo | null;
}

export type Accion =
  | { readonly tipo: 'sigue' }
  | { readonly tipo: 'cambia-el-procedimiento'; readonly procedimiento: IdProcedimiento }
  | { readonly tipo: 'cambia-un-argumento'; readonly parametro: string; readonly texto: string }
  | { readonly tipo: 'cambia-el-modo'; readonly parametro: string }
  | { readonly tipo: 'cambia-el-renombrado'; readonly renombra: boolean };

interface ConPiezas {
  readonly piezas: readonly IdPieza[];
}

export type Suceso =
  | ({
      readonly tipo: 'hace';
      readonly instruccion: Instruccion;
      readonly valor: number;
      readonly apuntes: readonly Apunte[];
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
const ANCHO = 24;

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
    veces: Object.fromEntries(parametros.map((cual) => [cual, 0])),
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

/** Calcula expresiones con la memoria de ahora, y apunta cada argumento que haya habido que calcular. */
function calculadora({ variables, v, dentro }: Memoria, apuntes: Apunte[]) {
  const sitioDe = (e: Expresion): Sitio => {
    if (e.tipo === 'argumento') {
      const sitio = sitioDe(e.expresion);
      apuntes.push({ parametro: e.parametro, valor: leerDe(sitio) ?? 0 });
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
        apuntes.push({ parametro: e.parametro, valor });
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

interface Hecho {
  readonly memoria: Memoria;
  readonly donde: number;
  readonly valor: number;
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
      const valor = enSuSitio(sitio, valorDe(instruccion.valor));
      apuntes.push({ parametro: instruccion.parametro, valor });
      return { memoria: guardar(memoria, sitio, valor), donde: donde + 1, valor };
    }
    case 'asigna': {
      // Primero se sabe dónde se va a guardar y después qué, en ese orden.
      const sitio = sitioDe(instruccion.donde);
      const valor = enSuSitio(sitio, valorDe(instruccion.valor));
      return { memoria: guardar(memoria, sitio, valor), donde: donde + 1, valor };
    }
    case 'empieza':
      return { memoria: guardar(memoria, sitioDe(instruccion.variable), 1), donde: donde + 1, valor: 1 };
    case 'mira': {
      const [ahora, hasta] = [valorDe(instruccion.variable), valorDe(instruccion.hasta)];
      return { memoria, donde: ahora > hasta ? instruccion.fuera : donde + 1, valor: hasta };
    }
    case 'avanza': {
      const sitio = sitioDe(instruccion.variable);
      const valor = (leerDe(sitio) ?? 0) + 1;
      return { memoria: guardar(memoria, sitio, valor), donde: instruccion.vuelve, valor };
    }
  }
}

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
  const cuantas = estado.veces[parametro] ?? 0;
  const relaciones: RelacionViva[] =
    estado.preparado.tipo === 'preparado'
      ? [
          porValor
            ? {
                tipo: 'copia',
                hacia: `dentro/${parametro}`,
                explicacion: 'Se calcula al entrar y se guarda en una variable nueva.',
              }
            : {
                tipo: 'equivale',
                hacia: 'programa',
                explicacion: `Está escrito en todos los sitios donde ponía \`${parametro}\`.`,
              },
        ]
      : [];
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
  const [cual = '', parte] = id.split('/');
  if (parte !== undefined) {
    if (cual === 'argumentos') return examinarArgumento(estado, parte);
    if (cual === 'fuera') {
      const valor =
        parte === 'v' ? memoria.v.map(conComa).join(', ') : dicho(memoria.variables[parte] ?? null);
      if (parte !== 'v' && !(parte in memoria.variables)) return null;
      return {
        ...SUELTA,
        id,
        padre: 'fuera',
        nombre: parte === 'v' ? 'El array `v`' : `\`${parte}\``,
        valor,
        explicacion: 'Es de quien llama, y sigue ahí cuando el procedimiento acaba.',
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

const todas = (estado: Estado): readonly IdPieza[] =>
  RAICES.flatMap((id) => [id, ...(examinar(estado, id)?.partes ?? [])]);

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
  const contadas = (): Readonly<Record<string, number>> =>
    Object.fromEntries(
      Object.entries(estado.veces).map(([cual, antes]) => [
        cual,
        antes + apuntes.filter(({ parametro }) => parametro === cual).length,
      ]),
    );
  try {
    const { memoria, donde: sigue, valor } = hacer(instruccion, estado, preparado.enteras, apuntes);
    const acaba = sigue >= preparado.instrucciones.length;
    const siguiente: Estado = {
      ...estado,
      memoria,
      donde: sigue,
      veces: contadas(),
      ultimos: apuntes,
      pasos: pasos + 1,
      fin: acaba ? 'bien' : null,
    };
    return {
      estado: siguiente,
      sucesos: [{ tipo: 'hace', instruccion, valor, apuntes, acaba, piezas: cambiadas(estado, siguiente) }],
    };
  } catch (error) {
    if (!(error instanceof NoSePuede)) throw error;
    const porque = error.message;
    const parado: Estado = {
      ...estado,
      veces: contadas(),
      ultimos: apuntes,
      fin: { tipo: 'tropiezo', porque },
    };
    return {
      estado: parado,
      sucesos: [{ tipo: 'tropieza', porque, piezas: cambiadas(estado, parado) }],
    };
  }
}

function volverAEmpezar(estado: Estado, nueva: Partial<Configuracion>): Transicion<Estado, Suceso> {
  const siguiente = empezar({ ...estado, ...nueva });
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'vuelve-a-empezar', piezas: cambiadas(estado, siguiente) }],
  };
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
      case 'cambia-el-procedimiento':
        return volverAEmpezar(estado, {
          procedimiento: accion.procedimiento,
          argumentos: ARGUMENTOS[accion.procedimiento],
          porValor: [],
        });
      case 'cambia-un-argumento':
        if (!(accion.parametro in estado.argumentos))
          return { estado, sucesos: [{ tipo: 'no-hay', parametro: accion.parametro }] };
        return volverAEmpezar(estado, {
          argumentos: { ...estado.argumentos, [accion.parametro]: accion.texto },
        });
      case 'cambia-el-modo': {
        const { parametro } = accion;
        if (!(parametro in estado.argumentos)) return { estado, sucesos: [{ tipo: 'no-hay', parametro }] };
        const porValor = estado.porValor.includes(parametro)
          ? estado.porValor.filter((cual) => cual !== parametro)
          : [...estado.porValor, parametro];
        return volverAEmpezar(estado, { porValor });
      }
      case 'cambia-el-renombrado':
        return volverAEmpezar(estado, { renombra: accion.renombra });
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
      case 'cambia-el-procedimiento':
        return `Pasa a \`${accion.procedimiento}\``;
      case 'cambia-un-argumento':
        return `Le pasa a \`${accion.parametro}\` otro argumento`;
      case 'cambia-el-modo':
        return estado.porValor.includes(accion.parametro)
          ? `Pasa \`${accion.parametro}\` por nombre`
          : `Pasa \`${accion.parametro}\` por valor`;
      case 'cambia-el-renombrado':
        return accion.renombra ? 'Cambia los nombres que chocan' : 'Deja los nombres como están';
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
      seCumple: ({ porValor, veces: cuantas }) => porValor.every((cual) => (cuantas[cual] ?? 0) <= 1),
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
