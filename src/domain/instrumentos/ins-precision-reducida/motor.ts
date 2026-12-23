/**
 * Una lista de valores que se guardan en un formato de pocos bits. Los valores van en grupos y cada grupo se
 * divide antes entre su escala, que lleva al mayor hasta el límite del formato.
 */
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '../../laboratorios/nucleo/motor.ts';
import { exponenteMenor } from '../../numeros/formato.ts';
import { leerLista } from '../../numeros/lista.ts';
import { absoluto, clave, comparar, potenciaDeDos } from '../../numeros/racional.ts';
import type { Racional } from '../../numeros/racional.ts';
import {
  CUANTOS,
  balanceDe,
  divididoDe,
  errorRelativoDe,
  escalaDe,
  escritoDe,
  esPequeno,
  formatoDe,
  fueraDeRango,
  grupoDe,
  gruposDe,
  guardar,
  guardadoDe,
  legible,
  llamar,
  mayorDe,
  mayorDelGrupo,
  pasoQueToca,
  porcentaje,
  recuperadoDe,
  seQuedaEnCero,
} from './lectura.ts';
import type { Estado, NombreDeFormato } from './lectura.ts';
import { examinar, piezas, todasLasPiezas } from './piezas.ts';

export { FORMATOS } from './lectura.ts';
export type { Estado } from './lectura.ts';

export interface Configuracion {
  /** La lista como la escribe el lector, separada con punto y coma. */
  readonly valores: string;
  readonly formato: NombreDeFormato;
  readonly escalar: boolean;
  /** Valores por grupo, de 1 a 16. */
  readonly deCuantos: number;
}

export type Accion =
  | { readonly tipo: 'avanzar' }
  | { readonly tipo: 'agrupar'; readonly deCuantos: number }
  | { readonly tipo: 'formato'; readonly cual: NombreDeFormato }
  | { readonly tipo: 'escalar'; readonly si: boolean }
  | { readonly tipo: 'escribir'; readonly texto: string };

export interface Suceso {
  readonly tipo: 'escala' | 'guarda' | 'compara' | 'cambia' | 'no-procede';
  readonly texto: string;
  readonly piezas: readonly string[];
}

type Resultado = Transicion<Estado, Suceso>;

const cabeElGrupo = (deCuantos: number): boolean =>
  Number.isInteger(deCuantos) && deCuantos >= 1 && deCuantos <= CUANTOS.maximo;

function iniciar({ valores, formato, escalar, deCuantos }: Configuracion): Estado {
  const lista = leerLista(valores, CUANTOS);
  return {
    formato,
    escalar,
    deCuantos: cabeElGrupo(deCuantos) ? deCuantos : CUANTOS.maximo,
    valores: 'valores' in lista ? lista.valores.map(clave) : [],
    hechos: 0,
    guardados: [],
  };
}

const noProcede = (estado: Estado, texto: string): Resultado => ({
  estado,
  sucesos: [{ tipo: 'no-procede', texto, piezas: [] }],
});

function dar(antes: Estado, estado: Estado, tipo: Suceso['tipo'], texto: string): Resultado {
  const ids = [...new Set([...todasLasPiezas(antes), ...todasLasPiezas(estado)])];
  const cambiadas = ids.filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
  return { estado, sucesos: [{ tipo, texto, piezas: cambiadas }] };
}

function contarEscala(estado: Estado, grupo: number): string {
  const mayor = mayorDelGrupo(estado, grupo);
  if (gruposDe(estado).length > 1) {
    return `En el grupo ${String(grupo + 1)}, el mayor es ${legible(mayor)} y la escala, ${legible(escalaDe(estado, grupo))}.`;
  }
  if (mayor.n === 0n) return 'En el grupo solo hay ceros, así que la escala se queda en 1.';
  return `El mayor del grupo es ${legible(mayor)}. Para llevarlo a ${legible(mayorDe(estado))}, que es el mayor número de ${llamar(estado)}, se divide todo entre ${legible(escalaDe(estado, grupo))}.`;
}

function contarGuardado(estado: Estado, lugar: number): string {
  const nombre = llamar(estado);
  const escrito = legible(escritoDe(estado, lugar));
  if (escritoDe(estado, lugar).n === 0n) {
    return '0 es un número de todos los formatos y se guarda sin error.';
  }
  const guardado = guardadoDe(estado, lugar);
  const recuperado = recuperadoDe(estado, lugar);
  if (guardado === null || recuperado === null) {
    return `${escrito} pasa de ${legible(mayorDe(estado))}, el mayor número de ${nombre}, y se guarda como ${fueraDeRango(estado, lugar)}.`;
  }
  const dividido = divididoDe(estado, lugar);
  const cuenta = `${escrito} entre ${legible(escalaDe(estado, grupoDe(estado, lugar)))} es ${legible(dividido)}.`;
  if (guardado.n === 0n) {
    const porQue = `llega a la mitad del menor número de ${nombre} y se convierte en 0`;
    return estado.escalar ? `${cuenta} No ${porQue}.` : `${escrito} no ${porQue}.`;
  }
  if (!estado.escalar) {
    return comparar(guardado, dividido) === 0
      ? `${escrito} es un número de ${nombre} y se guarda sin error.`
      : `${escrito} se guarda como ${legible(guardado)}, que es lo más cercano en ${nombre}.`;
  }
  return comparar(guardado, dividido) === 0
    ? `${cuenta} Es un número de ${nombre}, y al multiplicarlo vuelve a salir ${legible(recuperado)}.`
    : `${cuenta} Lo más cercano en ${nombre} es ${legible(guardado)}, que al volver a multiplicar da ${legible(recuperado)}.`;
}

function contarBalance(estado: Estado): string {
  const { fuera, ceros, peor } = balanceDe(estado);
  const cuantos = String(estado.valores.length);
  const perdidos = [
    ...(ceros === 0
      ? []
      : [ceros === 1 ? '1 se ha convertido en 0' : `${String(ceros)} se han convertido en 0`]),
    ...(fuera === 0
      ? []
      : [fuera === 1 ? '1 se ha salido del formato' : `${String(fuera)} se han salido del formato`]),
  ];
  const elPeor =
    peor === null
      ? null
      : `el que peor queda es ${legible(escritoDe(estado, peor.lugar))}, con un error del ${porcentaje(peor.error)}`;
  if (perdidos.length === 0) {
    return elPeor === null
      ? `Los ${cuantos} valores se han guardado sin ningún error.`
      : `De los ${cuantos} valores, ${elPeor}.`;
  }
  const lista = `De ${cuantos} valores, ${perdidos.join(' y ')}.`;
  return elPeor === null ? lista : `${lista} De los demás, ${elPeor}.`;
}

const SIN_ESCALA = 'Sin escala, cada valor va al formato tal como está.';

function avanzar(antes: Estado): Resultado {
  const paso = pasoQueToca(antes);
  if (paso === undefined) {
    return noProcede(
      antes,
      antes.valores.length === 0
        ? 'No hay ningún valor. Escribe una lista para empezar.'
        : 'Ya está todo guardado. Cambia los grupos, el formato o los valores.',
    );
  }
  const estado = { ...antes, hechos: antes.hechos + 1 };
  switch (paso.tipo) {
    case 'escalas': {
      if (!estado.escalar) return dar(antes, estado, 'escala', SIN_ESCALA);
      const sucesos = gruposDe(estado).map((_, grupo): Suceso => ({
        tipo: 'escala',
        texto: contarEscala(estado, grupo),
        piezas: [`escala-${String(grupo + 1)}`],
      }));
      return { estado, sucesos };
    }
    case 'guardar': {
      const guardado = guardar(estado, paso.lugar);
      return dar(antes, guardado, 'guarda', contarGuardado(guardado, paso.lugar));
    }
    case 'comparar':
      return dar(antes, estado, 'compara', contarBalance(estado));
  }
}

const FALTA = 'Falta guardar los valores.';

function contarGrupos(estado: Estado): string {
  const cuantos = gruposDe(estado).length;
  const hay = cuantos === 1 ? 'un solo grupo' : `${String(cuantos)} grupos`;
  if (!estado.escalar) return `Ahora hay ${hay}, pero sin escala no cambia lo que se guarda. ${FALTA}`;
  return cuantos === 1
    ? `Ahora hay ${hay}, con una escala para todos. ${FALTA}`
    : `Ahora hay ${hay} y cada uno tendrá su escala. ${FALTA}`;
}

function reducir(antes: Estado, accion: Accion): Resultado {
  const cambiar = (cambios: Partial<Estado>, contar: (estado: Estado) => string): Resultado => {
    const estado = { ...antes, ...cambios, hechos: 0, guardados: [] };
    return dar(antes, estado, 'cambia', contar(estado));
  };
  switch (accion.tipo) {
    case 'avanzar':
      return avanzar(antes);
    case 'agrupar':
      return cabeElGrupo(accion.deCuantos)
        ? cambiar({ deCuantos: accion.deCuantos }, contarGrupos)
        : noProcede(antes, `Un grupo puede tener entre 1 y ${String(CUANTOS.maximo)} valores.`);
    case 'formato':
      return cambiar(
        { formato: accion.cual },
        (estado) =>
          `Ahora se guarda en ${llamar(estado)}, que llega hasta ${legible(mayorDe(estado))}. ${FALTA}`,
      );
    case 'escalar':
      return cambiar({ escalar: accion.si }, ({ escalar }) =>
        escalar
          ? `Cada grupo se va a dividir antes entre su escala. ${FALTA}`
          : `Los valores se van a guardar tal como están, sin dividirlos antes. ${FALTA}`,
      );
    case 'escribir': {
      const lista = leerLista(accion.texto, CUANTOS);
      if ('fallo' in lista) return noProcede(antes, lista.fallo);
      return cambiar(
        { valores: lista.valores.map(clave) },
        ({ valores }) => `Hay ${String(valores.length)} valores nuevos. Falta guardarlos.`,
      );
    }
  }
}

function describirElPaso(estado: Estado): string {
  const paso = pasoQueToca(estado);
  if (paso === undefined) return 'Seguir';
  switch (paso.tipo) {
    case 'escalas':
      return estado.escalar ? 'Buscar la escala de cada grupo' : 'Empezar a guardar';
    case 'guardar':
      return `Guardar ${legible(escritoDe(estado, paso.lugar))}`;
    case 'comparar':
      return 'Comparar lo guardado con lo escrito';
  }
}

function describir(accion: Accion, estado: Estado): string {
  switch (accion.tipo) {
    case 'avanzar':
      return describirElPaso(estado);
    case 'agrupar':
      return accion.deCuantos === 1
        ? 'Dar una escala a cada valor'
        : `Hacer grupos de ${String(accion.deCuantos)}`;
    case 'formato':
      return `Guardar en ${llamar({ formato: accion.cual })}`;
    case 'escalar':
      return accion.si ? 'Escalar cada grupo' : 'Guardar sin escalar';
    case 'escribir':
      return 'Cambiar los valores';
  }
}

const lugaresGuardados = ({ guardados }: Estado): readonly number[] => guardados.map((_, lugar) => lugar);

/** La mitad de la distancia entre el 1 y el siguiente. */
const mayorErrorNormal = (estado: Estado): Racional => potenciaDeDos(-formatoDe(estado).fraccion - 1);

/** La mitad del menor subnormal. En ese punto hay un empate y gana el 0, que es par. */
const mitadDelMenor = (estado: Estado): Racional => {
  const formato = formatoDe(estado);
  return potenciaDeDos(exponenteMenor(formato) - formato.fraccion - 1);
};

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-precision-reducida',
  iniciar,
  reducir,
  siguiente: (estado) => (pasoQueToca(estado) === undefined ? null : { tipo: 'avanzar' }),
  describir,
  narrar: ({ texto, piezas: tocadas }) => (tocadas.length === 0 ? { texto } : { texto, piezas: tocadas }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'con escala, ningún valor se sale del formato',
      seCumple: (estado) =>
        !estado.escalar || lugaresGuardados(estado).every((lugar) => guardadoDe(estado, lugar) !== null),
    },
    {
      nombre: 'con escala, el mayor de cada grupo se recupera sin error',
      seCumple: (estado) =>
        !estado.escalar ||
        lugaresGuardados(estado).every((lugar) => {
          const mayor = mayorDelGrupo(estado, grupoDe(estado, lugar));
          const error = errorRelativoDe(estado, lugar);
          return (
            comparar(absoluto(escritoDe(estado, lugar)), mayor) !== 0 || error === null || error.n === 0n
          );
        }),
    },
    {
      nombre: 'lo guardado tiene el signo de lo escrito',
      seCumple: (estado) =>
        estado.guardados.every(({ negativo }, lugar) => negativo === escritoDe(estado, lugar).n < 0n),
    },
    {
      nombre: 'un valor que cabe y no es subnormal se equivoca como mucho en media ulp',
      seCumple: (estado) =>
        lugaresGuardados(estado).every((lugar) => {
          const error = errorRelativoDe(estado, lugar);
          return error === null || esPequeno(estado, lugar) || comparar(error, mayorErrorNormal(estado)) <= 0;
        }),
    },
    {
      nombre: 'solo se convierte en 0 lo que no llega a la mitad del menor número',
      seCumple: (estado) =>
        lugaresGuardados(estado)
          .filter((lugar) => seQuedaEnCero(estado, lugar))
          .every((lugar) => comparar(absoluto(divididoDe(estado, lugar)), mitadDelMenor(estado)) <= 0),
    },
  ],
};
