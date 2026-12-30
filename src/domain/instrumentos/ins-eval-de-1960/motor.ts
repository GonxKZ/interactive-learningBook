/** El `eval` de 1960: qué se calcula en cada paso y en qué lista se busca cada nombre. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { calcular } from './evaluador.ts';
import type { Apunte, Definicion, Fallo, Historia, Regla } from './evaluador.ts';
import { NIL, escribir, leer, limpiar, seLee } from './expresion.ts';
import type { Expresion } from './expresion.ts';
import { enCodigo, escribirValor, examinar, listaDe, pilaDe, recorrer, todas } from './piezas.ts';

export interface Configuracion {
  readonly programa: string;
  /** Las funciones que ya están en la lista al empezar. */
  readonly definiciones: readonly Definicion[];
  readonly regla: Regla;
}

export interface Estado extends Configuracion {
  readonly historia: Historia;
  /** Cuántos pasos se han dado. */
  readonly paso: number;
}

export type Accion =
  | { readonly tipo: 'sigue' }
  | { readonly tipo: 'cambia-el-programa'; readonly programa: string }
  | { readonly tipo: 'cambia-la-regla'; readonly regla: Regla };

export type Suceso =
  | { readonly tipo: 'apunte'; readonly apunte: Apunte; readonly piezas: readonly IdPieza[] }
  | { readonly tipo: 'vuelve-a-empezar'; readonly porque: string; readonly piezas: readonly IdPieza[] }
  | { readonly tipo: 'no-se-lee'; readonly porque: string }
  | { readonly tipo: 'ya-esta' };

/** Lo más largo que se admite, para que un texto pegado sin querer no ocupe toda la página. */
const LETRAS = 400;

function empezar({ programa, definiciones, regla }: Configuracion): Estado {
  const leido = leer(programa);
  const expresion = seLee(leido) ? leido : NIL;
  const texto = escribir(expresion);
  return {
    programa: texto,
    definiciones,
    regla,
    historia: calcular(expresion, definiciones, regla, texto),
    paso: 0,
  };
}

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  [...new Set([...todas(antes), ...todas(ahora)])].filter((id) =>
    haCambiado(examinar(antes, id), examinar(ahora, id)),
  );

function volverAEmpezar(
  estado: Estado,
  nueva: Partial<Configuracion>,
  porque: string,
): Transicion<Estado, Suceso> {
  const siguiente = empezar({ ...estado, ...nueva });
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'vuelve-a-empezar', porque, piezas: cambiadas(estado, siguiente) }],
  };
}

const REGLAS: Readonly<Record<Regla, string>> = {
  'quien-llama': 'Las funciones buscan ahora en la lista de quien las llama, como en 1960',
  'donde-se-escribe': 'Las funciones buscan ahora en la lista que había donde se escribieron',
};

const cuantos = (n: number): string => (n === 1 ? 'un valor' : `${n} valores`);

function contarFallo(fallo: Fallo): string {
  switch (fallo.tipo) {
    case 'sin-nombre':
      return `Se busca ${enCodigo(fallo.nombre)} hasta el final de la lista, y no está. Aquí se para.`;
    case 'atomo-sin-partes':
      return `A ${enCodigo(fallo.orden)} le llega ${enCodigo(fallo.atomo)}, que es un átomo y no tiene partes. Aquí se para.`;
    case 'faltan-valores':
      return `La función pide ${cuantos(fallo.nombres)}, y ${fallo.valores === 0 ? 'no le llega ninguno' : `le llegan ${fallo.valores === 1 ? 'uno' : String(fallo.valores)}`}. Aquí se para.`;
    case 'no-es-una-funcion':
      return `Se quiere usar ${enCodigo(escribir(fallo.expresion))} como función, y no lo es. Aquí se para.`;
    case 'mal-escrita':
      return `A ${enCodigo(escribir(fallo.expresion))} le falta algo dentro. Aquí se para.`;
    case 'ningun-caso':
      return 'No se cumple ninguna de las condiciones, y no hay nada que devolver. Aquí se para.';
    case 'demasiado-largo':
      return 'Son demasiados pasos para verlos aquí, y puede que no acabe nunca.';
    case 'demasiado-grande':
      return 'El valor ha crecido tanto que ya no cabe en la página. Aquí se para.';
  }
}

const saltando = (saltadas: number): string =>
  saltadas === 0
    ? 'a la primera'
    : saltadas === 1
      ? 'después de pasar por otra pareja'
      : `después de pasar por otras ${saltadas} parejas`;

/** Lo que se empieza a calcular. Lo primero es el programa entero, y ya se ve escrito. */
const loQueEmpieza = (expresion: Expresion, { pila }: Apunte): string =>
  pila.length === 1 ? 'el programa' : enCodigo(escribir(expresion));

function contar(apunte: Apunte): string {
  const { hecho } = apunte;
  switch (hecho.tipo) {
    case 'empieza':
      return `Para saber cuánto vale ${loQueEmpieza(hecho.expresion, apunte)} hay que calcular antes lo que lleva dentro.`;
    case 'tal-cual':
      return `${enCodigo(escribir(hecho.expresion))} está citado y no se calcula. Vale lo que pone.`;
    case 'se-lleva-la-lista':
      return `La función ${enCodigo(escribir(hecho.funcion))} se guarda ${
        hecho.desde === null
          ? 'con la lista vacía'
          : `con la lista que hay ahora, desde la pareja ${hecho.desde}`
      }.`;
    case 'encuentra':
      return `Se busca ${enCodigo(hecho.pareja.nombre)} y está en la pareja ${hecho.pareja.numero}, ${saltando(hecho.saltadas)}. Vale ${escribirValor(hecho.pareja.valor)}.`;
    case 'calcula':
      return `Ya se sabe lo que hacía falta. ${enCodigo(escribir(hecho.expresion))} vale ${escribirValor(hecho.valor)}.`;
    case 'prueba':
      return hecho.cierta
        ? `La condición ${enCodigo(escribir(hecho.condicion))} se cumple. Lo que valga su otra mitad es el resultado.`
        : `La condición ${enCodigo(escribir(hecho.condicion))} no se cumple. Se pasa a la siguiente.`;
    case 'entra': {
      const { nombres, conLaSuya, cuerpo } = hecho;
      const donde = conLaSuya ? 'a la lista que la función traía' : 'a la lista de ahora';
      const que =
        nombres.length === 0
          ? `La función no tiene parámetros, y no se añade nada ${donde}`
          : nombres.length === 1
            ? `Se añade una pareja ${donde}, con ${enCodigo(nombres[0] ?? '')}`
            : `Se añaden ${nombres.length} parejas ${donde}, con ${nombres.map(enCodigo).join(' y ')}`;
      return `${que}. Con eso se calcula ${enCodigo(escribir(cuerpo))}.`;
    }
    case 'sale':
      return `La función devuelve ${escribirValor(hecho.valor)}, y la lista vuelve a ser la de quien la llamó.`;
    case 'falla':
      return contarFallo(hecho.fallo);
  }
}

function anunciar(apunte: Apunte | undefined): string {
  if (apunte === undefined) return 'No queda nada por calcular';
  const { hecho } = apunte;
  switch (hecho.tipo) {
    case 'empieza':
      return `Empieza con ${loQueEmpieza(hecho.expresion, apunte)}`;
    case 'tal-cual':
      return `Coge tal cual ${enCodigo(escribir(hecho.expresion))}`;
    case 'se-lleva-la-lista':
      return 'Guarda la función con su lista';
    case 'encuentra':
      return `Busca ${enCodigo(hecho.pareja.nombre)}`;
    case 'calcula':
      return `Acaba ${enCodigo(escribir(hecho.expresion))}`;
    case 'prueba':
      return `Mira si se cumple ${enCodigo(escribir(hecho.condicion))}`;
    case 'entra':
      return `Entra en la función y calcula ${enCodigo(escribir(hecho.cuerpo))}`;
    case 'sale':
      return `Sale de la función con ${escribirValor(hecho.valor)}`;
    case 'falla':
      return 'Se para';
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-eval-de-1960',
  iniciar: empezar,
  reducir: (estado, accion) => {
    switch (accion.tipo) {
      case 'sigue': {
        const apunte = estado.historia.apuntes[estado.paso];
        if (apunte === undefined) return { estado, sucesos: [{ tipo: 'ya-esta' }] };
        const siguiente = { ...estado, paso: estado.paso + 1 };
        return {
          estado: siguiente,
          sucesos: [{ tipo: 'apunte', apunte, piezas: cambiadas(estado, siguiente) }],
        };
      }
      case 'cambia-el-programa': {
        const leido = leer(accion.programa.slice(0, LETRAS));
        return seLee(leido)
          ? volverAEmpezar(estado, { programa: accion.programa.slice(0, LETRAS) }, 'El programa es otro')
          : { estado, sucesos: [{ tipo: 'no-se-lee', porque: leido.porque }] };
      }
      case 'cambia-la-regla':
        return volverAEmpezar(estado, { regla: accion.regla }, REGLAS[accion.regla]);
    }
  },
  siguiente: ({ historia, paso }) => (paso < historia.apuntes.length ? { tipo: 'sigue' } : null),
  describir: (accion, { historia, paso }) => {
    if (accion.tipo === 'cambia-el-programa')
      return `Cambia el programa por ${enCodigo(limpiar(accion.programa.slice(0, LETRAS)) || 'nada')}`;
    if (accion.tipo === 'cambia-la-regla')
      return accion.regla === 'quien-llama'
        ? 'Busca en la lista de quien llama'
        : 'Busca en la lista de donde se escribió la función';
    return anunciar(historia.apuntes[paso]);
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'apunte':
        return { texto: contar(suceso.apunte), piezas: suceso.piezas };
      case 'vuelve-a-empezar':
        return { texto: `${suceso.porque}. Se empieza otra vez.`, piezas: suceso.piezas };
      case 'no-se-lee':
        return { texto: `${suceso.porque}. El programa se queda como estaba.` };
      case 'ya-esta':
        return { texto: 'No queda nada por calcular.' };
    }
  },
  piezas: () => ['programa', 'pila', 'lista', 'ultimo'],
  examinar,
  invariantes: [
    {
      nombre: 'un nombre vale lo que dice la primera pareja que se llama así',
      seCumple: (estado) => {
        const hecho = estado.historia.apuntes[estado.paso - 1]?.hecho;
        if (hecho?.tipo !== 'encuentra') return true;
        const primera = [...recorrer(listaDe(estado))].find(({ nombre }) => nombre === hecho.pareja.nombre);
        return primera === hecho.pareja;
      },
    },
    {
      nombre: 'al acabar no queda nada a medias, y la lista es la del principio',
      seCumple: (estado) => {
        const { historia, paso } = estado;
        const fallo = historia.apuntes.at(-1)?.hecho.tipo === 'falla';
        return paso < historia.apuntes.length || fallo || pilaDe(estado).length === 0;
      },
    },
  ],
};
