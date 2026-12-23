/**
 * Una lista de números que se suman de dos en dos en una máquina con pocas cifras decimales. Las sumas hechas
 * forman un árbol, y el orden lo decide una de cuatro maneras o el propio lector, juntando los que quiera.
 */
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '../../laboratorios/nucleo/motor.ts';
import { leerLista } from '../../numeros/lista.ts';
import { comparar, deClave, sumar } from '../../numeros/racional.ts';
import type { Racional } from '../../numeros/racional.ts';
import {
  CUANTOS,
  MAS_CIFRAS,
  MENOS_CIFRAS,
  cotaDe,
  decimal,
  errorDe,
  juntar,
  parejaQueToca,
  ponerEnFila,
  seSaleDeLaCota,
  sumaExactaDe,
  tope,
  valorDe,
} from './lectura.ts';
import type { Estado, Manera } from './lectura.ts';
import { examinar, piezas } from './piezas.ts';

export { MANERAS } from './lectura.ts';
export type { Estado, Manera } from './lectura.ts';

export interface Configuracion {
  /** La lista como la escribe el lector, separada con punto y coma. */
  readonly numeros: string;
  readonly manera: Manera;
  /** Cifras decimales que guarda la máquina, de 2 a 7. */
  readonly cifras: number;
}

export type Accion =
  | { readonly tipo: 'avanzar' }
  /** Sumar dos de los números que están sueltos, los que quiera el lector. */
  | { readonly tipo: 'juntar'; readonly uno: string; readonly otro: string }
  | { readonly tipo: 'manera'; readonly cual: Manera }
  | { readonly tipo: 'cifras'; readonly cuantas: number }
  | { readonly tipo: 'escribir'; readonly texto: string };

export interface Suceso {
  readonly tipo: 'suma' | 'acaba' | 'empieza' | 'no-procede';
  readonly texto: string;
  readonly piezas: readonly string[];
}

type Paso = Transicion<Estado, Suceso>;

const EN_LETRAS = ['dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete'];
const enLetras = (cifras: number): string => EN_LETRAS[cifras - MENOS_CIFRAS] ?? String(cifras);

const cabeLaPrecision = (cifras: number): boolean =>
  Number.isInteger(cifras) && cifras >= MENOS_CIFRAS && cifras <= MAS_CIFRAS;

function iniciar({ numeros, manera, cifras }: Configuracion): Estado {
  const lista = leerLista(numeros, CUANTOS);
  const precision = cabeLaPrecision(cifras) ? cifras : 3;
  return ponerEnFila('valores' in lista ? lista.valores : [], manera, precision);
}

const noProcede = (estado: Estado, texto: string): Paso => ({
  estado,
  sucesos: [{ tipo: 'no-procede', texto, piezas: [] }],
});

/** Las piezas que se ven distintas en los dos estados. */
function cambiadas(antes: Estado, ahora: Estado): readonly string[] {
  const ids = new Set([...antes.nodos, ...ahora.nodos].map(({ id }) => id));
  return [...ids, 'balance'].filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));
}

const conSigno = (valor: Racional): string => (valor.n < 0n ? `(${decimal(valor)})` : decimal(valor));

/** Detrás de unos puntos suspensivos no va otro punto. */
const frase = (texto: string): string => texto.replaceAll('….', '…');

function contarElFinal(estado: Estado, raiz: string): string {
  const error = errorDe(estado, raiz);
  const cota = cotaDe(estado, raiz);
  const fallo = error.n === 0n ? 'no hay ningún error' : `el error, ${decimal(error)}`;
  const exacta = frase(`La suma exacta es ${decimal(sumaExactaDe(estado, raiz))} y ${fallo}.`);
  return cota === null ? exacta : `${exacta} La cota lo dejaba llegar hasta ${tope(cota)}.`;
}

function sumarDos(antes: Estado, uno: string, otro: string): Paso {
  const { estado, nueva } = juntar(antes, uno, otro);
  const cabe = nueva.valor === nueva.sinRedondear;
  const cuenta = `${decimal(valorDe(antes, uno))} + ${conSigno(valorDe(antes, otro))} = ${decimal(deClave(nueva.sinRedondear))}`;
  const texto = cabe
    ? `${cuenta}, que cabe entero.`
    : `${cuenta}, que con ${enLetras(estado.cifras)} cifras se guarda como ${decimal(deClave(nueva.valor))}.`;
  const tocadas = cambiadas(antes, estado);
  const suma: Suceso = { tipo: 'suma', texto, piezas: tocadas.filter((id) => id !== 'balance') };
  if (estado.raices.length > 1) return { estado, sucesos: [suma] };
  return {
    estado,
    sucesos: [suma, { tipo: 'acaba', texto: contarElFinal(estado, nueva.id), piezas: ['balance'] }],
  };
}

function juntarLosDelLector(estado: Estado, uno: string, otro: string): Paso {
  if (uno === otro) return noProcede(estado, 'Hacen falta dos números distintos para sumar.');
  if (!estado.raices.includes(uno) || !estado.raices.includes(otro)) {
    return noProcede(
      estado,
      'Solo se pueden juntar números que todavía estén sueltos. Los demás ya están dentro de una suma.',
    );
  }
  return sumarDos(estado, uno, otro);
}

const EN_QUE_ORDEN: Readonly<Record<Manera, string>> = {
  adelante: 'del primero al último',
  atras: 'del último al primero',
  'pequenos-primero': 'empezando por los pequeños',
  parejas: 'por parejas',
};

const loEscrito = ({ nodos }: Estado): readonly Racional[] =>
  nodos.filter(({ hijos }) => hijos === null).map(({ sinRedondear }) => deClave(sinRedondear));

function empezar(antes: Estado, ahora: Estado, texto: string): Paso {
  const redondeados = ahora.nodos.some(({ valor, sinRedondear }) => valor !== sinRedondear);
  const aviso = ` Lo que no cabía en ${enLetras(ahora.cifras)} cifras se ha redondeado antes de empezar.`;
  return {
    estado: ahora,
    sucesos: [
      { tipo: 'empieza', texto: `${texto}${redondeados ? aviso : ''}`, piezas: cambiadas(antes, ahora) },
    ],
  };
}

function reducir(estado: Estado, accion: Accion): Paso {
  switch (accion.tipo) {
    case 'avanzar': {
      const pareja = parejaQueToca(estado);
      if (pareja !== null) return sumarDos(estado, ...pareja);
      return noProcede(
        estado,
        estado.nodos.length === 0
          ? 'No hay ningún número. Escribe una lista para empezar.'
          : 'Ya está todo sumado. Prueba con otro orden o con otra lista.',
      );
    }
    case 'juntar':
      return juntarLosDelLector(estado, accion.uno, accion.otro);
    case 'manera': {
      const nuevo = ponerEnFila(loEscrito(estado), accion.cual, estado.cifras);
      return empezar(estado, nuevo, `Se vuelve a empezar, ${EN_QUE_ORDEN[accion.cual]}.`);
    }
    case 'cifras': {
      if (!cabeLaPrecision(accion.cuantas)) {
        return noProcede(
          estado,
          `La máquina puede guardar entre ${String(MENOS_CIFRAS)} y ${String(MAS_CIFRAS)} cifras.`,
        );
      }
      const nuevo = ponerEnFila(loEscrito(estado), estado.manera, accion.cuantas);
      return empezar(estado, nuevo, `Ahora la máquina guarda ${enLetras(accion.cuantas)} cifras.`);
    }
    case 'escribir': {
      const lista = leerLista(accion.texto, CUANTOS);
      if ('fallo' in lista) return noProcede(estado, lista.fallo);
      const nuevo = ponerEnFila(lista.valores, estado.manera, estado.cifras);
      return empezar(estado, nuevo, `Hay ${String(lista.valores.length)} números nuevos para sumar.`);
    }
  }
}

function describir(accion: Accion, estado: Estado): string {
  switch (accion.tipo) {
    case 'avanzar': {
      const pareja = parejaQueToca(estado);
      if (pareja === null) return 'Seguir';
      const [uno, otro] = pareja;
      return `Sumar ${decimal(valorDe(estado, uno))} y ${decimal(valorDe(estado, otro))}`;
    }
    case 'juntar': {
      const { uno, otro } = accion;
      const estan = [uno, otro].every((id) => estado.raices.includes(id));
      return estan
        ? `Sumar ${decimal(valorDe(estado, uno))} y ${decimal(valorDe(estado, otro))}`
        : 'Sumar dos números';
    }
    case 'manera':
      return `Volver a empezar, ${EN_QUE_ORDEN[accion.cual]}`;
    case 'cifras':
      return `Volver a empezar con ${String(accion.cuantas)} cifras`;
    case 'escribir':
      return 'Sumar otra lista';
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-orden-de-suma',
  iniciar,
  reducir,
  siguiente: (estado) => (parejaQueToca(estado) === null ? null : { tipo: 'avanzar' }),
  describir,
  narrar: ({ texto, piezas: tocadas }) => (tocadas.length === 0 ? { texto } : { texto, piezas: tocadas }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'el error de cada resultado queda dentro de su cota',
      seCumple: (estado) => estado.raices.every((id) => !seSaleDeLaCota(estado, id)),
    },
    {
      nombre: 'cada número está en un solo sitio del árbol',
      seCumple: ({ nodos, raices }) => {
        const colocados = [...raices, ...nodos.flatMap(({ hijos }) => hijos ?? [])];
        return colocados.length === nodos.length && new Set(colocados).size === nodos.length;
      },
    },
    {
      nombre: 'juntar los números no cambia la suma exacta que les corresponde',
      seCumple: (estado) =>
        estado.nodos.every(
          ({ id, hijos }) =>
            hijos === null ||
            comparar(
              sumaExactaDe(estado, id),
              hijos.map((hijo) => sumaExactaDe(estado, hijo)).reduce(sumar),
            ) === 0,
        ),
    },
  ],
};
