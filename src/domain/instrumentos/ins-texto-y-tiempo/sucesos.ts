/** Lo que ocurre en cada paso, ya con el nombre de cada cosa, y la frase con la que se cuenta. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { Narracion } from '../../laboratorios/nucleo/motor.ts';
import type { Lenguaje } from './programa.ts';
import type { Final, Maquina, MotivoIndefinido, Nota, SucesoDeMaquina, Valor } from './maquina.ts';
import {
  conMayuscula,
  contraer,
  nombreDeLlamada,
  nombreDeObjeto,
  piezaDeLlamada,
  piezaDeObjeto,
  piezaDeSalida,
  valorEnFrase,
} from './rotulos.ts';

type Hecho =
  | {
      readonly tipo: 'empieza';
      readonly llamada: string;
      readonly recibe: readonly (readonly [nombre: string, valor: string])[];
      readonly nacen: readonly string[];
      readonly lenguaje: Lenguaje;
    }
  | { readonly tipo: 'abre-bloque'; readonly nacen: readonly string[]; readonly lenguaje: Lenguaje }
  | { readonly tipo: 'cierra-bloque' }
  | {
      readonly tipo: 'llama';
      readonly quien: string;
      readonly funcion: string;
      readonly con: readonly string[];
    }
  | { readonly tipo: 'vuelve'; readonly funcion: string; readonly valor: string | null }
  | { readonly tipo: 'sigue'; readonly donde: string }
  | { readonly tipo: 'empieza-vida'; readonly nombre: string }
  | { readonly tipo: 'guarda'; readonly nombre: string; readonly valor: string; readonly esPuntero: boolean }
  | { readonly tipo: 'imprime'; readonly texto: string }
  | { readonly tipo: 'se-acaban'; readonly nombres: readonly string[] }
  | { readonly tipo: 'reserva'; readonly bytes: number; readonly lenguaje: Lenguaje }
  | { readonly tipo: 'libera'; readonly nombre: string | null; readonly lenguaje: Lenguaje }
  | {
      readonly tipo: 'construye';
      readonly nombre: string;
      readonly almacen: string;
      readonly sustituye: string | null;
    }
  | { readonly tipo: 'construido'; readonly nombre: string }
  | { readonly tipo: 'destruye'; readonly nombre: string }
  | { readonly tipo: 'destruido' }
  | { readonly tipo: 'reapunta'; readonly punteros: readonly string[]; readonly nombre: string }
  | { readonly tipo: 'anota'; readonly nota: Nota; readonly nombre: string | null }
  | { readonly tipo: 'se-pierde'; readonly nombres: readonly string[] }
  | { readonly tipo: 'ya-inicializada' }
  | { readonly tipo: 'pasa'; readonly linea: number }
  | {
      readonly tipo: 'indefinido';
      readonly motivo: MotivoIndefinido;
      readonly nombre: string | null;
      readonly lenguaje: Lenguaje;
    }
  | { readonly tipo: 'indeterminado'; readonly nombre: string }
  | { readonly tipo: 'termina'; readonly fugas: number }
  /** La acción no procedía: no ha cambiado nada. */
  | { readonly tipo: 'no-procede'; readonly porque: 'acabado' | 'espera' | 'orden' };

export type Suceso = Hecho & { readonly piezas: readonly IdPieza[] };

function deFinal(maquina: Maquina, final: Final): Hecho {
  const nombreDe = (id: number | null): string | null => {
    const objeto = id === null ? undefined : maquina.objetos[id - 1];
    return objeto === undefined ? null : nombreDeObjeto(maquina, objeto);
  };
  if (final.clase === 'indefinido') {
    const { lenguaje } = maquina.programa;
    return { tipo: 'indefinido', motivo: final.motivo, nombre: nombreDe(final.objeto), lenguaje };
  }
  if (final.clase === 'indeterminado')
    return { tipo: 'indeterminado', nombre: nombreDe(final.objeto) ?? 'un objeto' };
  return { tipo: 'termina', fugas: final.clase === 'terminado' ? final.fugas.length : 0 };
}

/** Un suceso de la máquina, con los nombres de lo que toca. `null` si otro del mismo paso ya lo cuenta. */
function traducir(maquina: Maquina, suceso: SucesoDeMaquina): Suceso | null {
  const { lenguaje } = maquina.programa;
  const enCurso = maquina.columnas.at(-1)?.llamada ?? null;
  const objeto = (id: number): string => {
    const cual = maquina.objetos[id - 1];
    return cual === undefined ? 'un objeto' : nombreDeObjeto(maquina, cual, enCurso);
  };
  const piezas = (...ids: readonly number[]): readonly IdPieza[] => ids.map(piezaDeObjeto);
  const valor = (cual: Valor | null): string | null =>
    cual === null ? null : valorEnFrase(maquina, cual, enCurso);
  switch (suceso.clase) {
    case 'entra': {
      const llamada = maquina.llamadas[suceso.llamada - 1];
      const recibe = suceso.nacen.flatMap((id) => {
        const suyo = valor(maquina.objetos[id - 1]?.valores[0]?.valor ?? null);
        return suyo === null ? [] : [[objeto(id), suyo] as const];
      });
      return {
        tipo: 'empieza',
        llamada: llamada === undefined ? suceso.funcion : nombreDeLlamada(maquina, llamada),
        recibe,
        nacen: suceso.nacen.slice(recibe.length).map(objeto),
        lenguaje,
        piezas: [piezaDeLlamada(suceso.llamada), ...piezas(...suceso.nacen)],
      };
    }
    case 'entra-en-bloque':
      return {
        tipo: 'abre-bloque',
        nacen: suceso.nacen.map(objeto),
        lenguaje,
        piezas: piezas(...suceso.nacen),
      };
    case 'llama': {
      const quien = maquina.marcos.at(-2);
      return {
        tipo: 'llama',
        quien: quien?.funcion ?? 'main',
        funcion: suceso.funcion,
        con: suceso.argumentos.map((argumento) => valorEnFrase(maquina, argumento, enCurso)),
        piezas: quien === undefined ? [] : [piezaDeLlamada(quien.llamada)],
      };
    }
    case 'vuelve':
      return suceso.funcion.startsWith('Faro::')
        ? null
        : { tipo: 'vuelve', funcion: suceso.funcion, valor: valor(suceso.valor), piezas: [] };
    case 'recibe':
      return null;
    case 'empieza-vida':
      return maquina.objetos[suceso.objeto - 1]?.tipo === 'Faro'
        ? null
        : { tipo: 'empieza-vida', nombre: objeto(suceso.objeto), piezas: piezas(suceso.objeto) };
    case 'cambia':
      return {
        tipo: 'guarda',
        nombre: objeto(suceso.objeto),
        valor: valor(suceso.valor) ?? 'un valor cualquiera',
        esPuntero: suceso.valor?.clase === 'puntero',
        piezas: piezas(suceso.objeto),
      };
    case 'imprime':
      return {
        tipo: 'imprime',
        texto: suceso.texto,
        piezas: ['salida', piezaDeSalida(maquina.salida.length)],
      };
    case 'mueren':
      return { tipo: 'se-acaban', nombres: suceso.objetos.map(objeto), piezas: piezas(...suceso.objetos) };
    case 'reserva':
      return {
        tipo: 'reserva',
        bytes: maquina.objetos[suceso.objeto - 1]?.bytes ?? 0,
        lenguaje,
        piezas: piezas(suceso.objeto),
      };
    case 'libera':
      return suceso.objeto === null
        ? { tipo: 'libera', nombre: null, lenguaje, piezas: [] }
        : { tipo: 'libera', nombre: objeto(suceso.objeto), lenguaje, piezas: piezas(suceso.objeto) };
    case 'construye':
      return {
        tipo: 'construye',
        nombre: objeto(suceso.objeto),
        almacen: objeto(suceso.almacen),
        sustituye: suceso.sustituye === null ? null : objeto(suceso.sustituye),
        piezas: piezas(
          suceso.objeto,
          suceso.almacen,
          ...(suceso.sustituye === null ? [] : [suceso.sustituye]),
        ),
      };
    case 'acaba-construccion':
      return { tipo: 'construido', nombre: objeto(suceso.objeto), piezas: piezas(suceso.objeto) };
    case 'destruye':
      return { tipo: 'destruye', nombre: objeto(suceso.objeto), piezas: piezas(suceso.objeto) };
    case 'acaba-destruccion':
      return { tipo: 'destruido', piezas: [] };
    case 'reapunta':
      return {
        tipo: 'reapunta',
        punteros: suceso.punteros.map(objeto),
        nombre: objeto(suceso.a),
        piezas: piezas(...suceso.punteros),
      };
    case 'anota':
      return {
        tipo: 'anota',
        nota: suceso.nota,
        nombre: suceso.objeto === null ? null : objeto(suceso.objeto),
        piezas: [],
      };
    case 'inalcanzable':
      return { tipo: 'se-pierde', nombres: suceso.objetos.map(objeto), piezas: piezas(...suceso.objetos) };
    case 'nada':
      return { tipo: 'ya-inicializada', piezas: [] };
    case 'para':
      return { ...deFinal(maquina, suceso.final), piezas: [] };
    case 'termina':
      return { tipo: 'termina', fugas: suceso.fugas.length, piezas: piezas(...suceso.mueren) };
  }
}

/** Todo lo que ha ocurrido en un paso, en orden. Nunca queda vacío: si no hay más, se cuenta por dónde ha pasado. */
export function contar(maquina: Maquina, sucesos: readonly SucesoDeMaquina[]): readonly Suceso[] {
  const contados = sucesos.flatMap((suceso) => traducir(maquina, suceso) ?? []);
  if (contados.length > 0) return contados;
  const columna = maquina.columnas.at(-1);
  if (columna?.clase === 'cierre') return [{ tipo: 'cierra-bloque', piezas: [] }];
  if (columna?.clase === 'vuelta')
    return [{ tipo: 'sigue', donde: maquina.marcos.at(-1)?.funcion ?? 'main', piezas: [] }];
  return [{ tipo: 'pasa', linea: columna?.linea ?? 0, piezas: [] }];
}

/** «a», «a y b», «a, b y c». */
function enumerar(cosas: readonly string[]): string {
  const ultima = cosas.at(-1) ?? '';
  return cosas.length < 2 ? ultima : `${cosas.slice(0, -1).join(', ')} y ${ultima}`;
}

const plural = (cosas: readonly unknown[], una: string, varias: string): string =>
  cosas.length === 1 ? una : varias;

/** En C, lo automático vive desde que se entra en su bloque. En C++, desde su declaración. */
function alNacer(nacen: readonly string[], lenguaje: Lenguaje): string {
  if (nacen.length === 0) return '';
  const cuales = enumerar(nacen);
  return lenguaje === 'c'
    ? ` Ya ${plural(nacen, 'existe', 'existen')} ${cuales}, sin valor todavía.`
    : ` Ya hay sitio para ${cuales}, que aún no ${plural(nacen, 'ha', 'han')} empezado a vivir.`;
}

const NOTAS: Readonly<Record<Nota, (nombre: string) => string>> = {
  'puntero-invalido-copiado': (nombre) =>
    `Se copia una dirección que ya no vale, la de ${nombre}. En C++, lo que pase al copiarla depende del compilador.`,
  'conversion-de-la-implementacion': () =>
    'El número no cabe en un `int`. En C, qué sale de la conversión lo decide el compilador.',
  'lectura-durante-su-inicializacion': (nombre) =>
    `Se lee ${nombre} mientras se inicializa. Aún tiene el cero que se le puso antes de empezar.`,
};

const MOTIVOS: Readonly<Record<MotivoIndefinido, (nombre: string, lenguaje: Lenguaje) => string>> = {
  'lectura-sin-valor': (nombre) => `Se lee ${nombre}, que todavía no tiene ningún valor.`,
  'lectura-fuera-de-vida': (nombre) => `Se lee ${nombre}, que todavía no ha empezado a vivir.`,
  'puntero-colgante': (nombre) =>
    `Se usa la dirección de ${nombre}, que ya no existe. En C, no se puede ni copiar.`,
  'indireccion-invalida': (nombre) => `Se sigue un puntero hasta ${nombre}, y allí ya no hay nada.`,
  'indireccion-nula': () => 'Se sigue un puntero nulo, que no lleva a ningún sitio.',
  'liberacion-doble': (nombre) => `Se libera otra vez ${nombre}.`,
  'liberacion-ajena': (nombre, lenguaje) =>
    `Se quiere liberar ${nombre}, que no salió de \`${lenguaje === 'c' ? 'malloc' : 'new'}\`.`,
  desbordamiento: () => 'El resultado de la cuenta no cabe en un `int`.',
  'division-por-cero': () => 'Se divide entre cero.',
  'cociente-irrepresentable': () => 'El cociente no cabe en un `int`.',
  'miembro-fuera-de-vida': (nombre) => `Se usa ${nombre}, que ya no vive.`,
  'destruccion-fuera-de-vida': (nombre) => `Se quiere destruir ${nombre}, que ya no vivía.`,
};

const PORQUES = {
  acabado: 'El programa ha terminado: ya no se puede hacer nada con él.',
  espera: 'Eso no se puede hacer ahora. Antes tiene que acabar lo que está en marcha.',
  orden: 'Eso no se puede pedir ni devolver ahora.',
} as const;

function textoDe(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'empieza': {
      const recibe = suceso.recibe.map(([nombre, valor]) => ` ${conMayuscula(nombre)} recibe ${valor}.`);
      return `Empieza ${suceso.llamada}.${recibe.join('')}${alNacer(suceso.nacen, suceso.lenguaje)}`;
    }
    case 'abre-bloque':
      return `Se abre un bloque.${alNacer(suceso.nacen, suceso.lenguaje)}`;
    case 'cierra-bloque':
      return 'Se cierra el bloque.';
    case 'llama':
      if (suceso.funcion === 'Faro::Faro')
        return `Se llama al constructor de \`Faro\` con el número ${enumerar(suceso.con)}.`;
      if (suceso.funcion === 'Faro::~Faro') return 'Se llama al destructor.';
      return `\`${suceso.quien}\` llama a \`${suceso.funcion}\`${suceso.con.length === 0 ? '' : ` y le pasa ${enumerar(suceso.con)}`}.`;
    case 'vuelve':
      if (suceso.funcion === 'main') return '`main` termina.';
      return `\`${suceso.funcion}\` vuelve${suceso.valor === null ? '' : ` y devuelve ${suceso.valor}`}.`;
    case 'sigue':
      return `La ejecución sigue en \`${suceso.donde}\`, donde se había quedado.`;
    case 'empieza-vida':
      return `${conMayuscula(suceso.nombre)} empieza a vivir.`;
    case 'guarda':
      return `${conMayuscula(suceso.nombre)} ${suceso.esPuntero ? 'guarda' : 'vale'} ahora ${suceso.valor}.`;
    case 'imprime':
      return `Se imprime \`${suceso.texto}\`.`;
    case 'se-acaban':
      return `Se ${plural(suceso.nombres, 'acaba', 'acaban')} ${enumerar(suceso.nombres)}.`;
    case 'reserva':
      return suceso.lenguaje === 'c'
        ? `\`malloc\` reserva ${suceso.bytes} bytes.`
        : '`new` reserva sitio para un `int`.';
    case 'libera': {
      const con = suceso.lenguaje === 'c' ? '`free`' : '`delete`';
      return suceso.nombre === null
        ? `Con un puntero nulo, ${con} no hace nada.`
        : `${con} libera ${suceso.nombre}: ya no existe.`;
    }
    case 'construye':
      return suceso.sustituye === null
        ? `${conMayuscula(suceso.nombre)} empieza a construirse sobre ${suceso.almacen}.`
        : `${conMayuscula(suceso.nombre)} empieza a construirse sobre ${suceso.almacen}, en el sitio que tuvo ${suceso.sustituye}.`;
    case 'construido':
      return `Acaba el constructor, y ${suceso.nombre} empieza a vivir.`;
    case 'destruye':
      return `Empieza el destructor, y ${suceso.nombre} deja de vivir. Su sitio sigue reservado.`;
    case 'destruido':
      return 'Acaba el destructor.';
    case 'reapunta':
      return `${conMayuscula(enumerar(suceso.punteros))} ${plural(suceso.punteros, 'lleva', 'llevan')} ahora a ${suceso.nombre}, porque está en el mismo sitio.`;
    case 'anota':
      return NOTAS[suceso.nota](suceso.nombre ?? 'un objeto');
    case 'se-pierde':
      return `Nadie guarda ya la dirección de ${enumerar(suceso.nombres)}: sigue ahí, y nadie podrá liberarlo.`;
    case 'ya-inicializada':
      return 'Esta variable ya estaba inicializada, y eso ocurre una sola vez. Pasar por su declaración no hace nada.';
    case 'pasa':
      return `La ejecución pasa por la línea ${suceso.linea}.`;
    case 'indefinido':
      return `${MOTIVOS[suceso.motivo](suceso.nombre ?? 'un objeto', suceso.lenguaje)} Es comportamiento indefinido: desde aquí la norma no dice qué ocurre.`;
    case 'indeterminado':
      return `Se lee ${suceso.nombre}, que no tiene ningún valor. En C, aquí puede salir cualquier número.`;
    case 'termina':
      if (suceso.fugas === 0) return 'El programa termina.';
      return `El programa termina con memoria sin liberar que nadie podía alcanzar: ${suceso.fugas === 1 ? 'una fuga' : `${suceso.fugas} fugas`}.`;
    case 'no-procede':
      return PORQUES[suceso.porque];
  }
}

export function narrar(suceso: Suceso): Narracion {
  const texto = contraer(textoDe(suceso));
  const deLaNorma = suceso.tipo === 'indefinido' || suceso.tipo === 'indeterminado';
  return {
    texto,
    ...(deLaNorma ? { categoria: 'norma' as const } : {}),
    ...(suceso.piezas.length > 0 ? { piezas: suceso.piezas } : {}),
  };
}
