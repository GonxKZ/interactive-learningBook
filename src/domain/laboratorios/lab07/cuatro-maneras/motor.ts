/** El motor de la mesa «cuatro maneras»: el mismo programa, línea a línea, en todos los lenguajes a la vez. */
import { haCambiado } from '../../nucleo/motor.ts';
import type { Invariante, Motor, Transicion } from '../../nucleo/motor.ts';
import { ambitoDe, impedimento, primerImpedimento } from './ambito.ts';
import {
  abiertos,
  alcanzados,
  buscar,
  ejecucionInicial,
  ejecutarInstruccion,
  ejecutarSeguido,
  ocupadas,
  recolectarPorSuCuenta,
  seguirConLoPendiente,
  sujeta,
} from './ejecucion.ts';
import type { Resultado } from './ejecucion.ts';
import { examinar, piezas, piezasDeUnHecho } from './piezas.ts';
import { compilar } from './rust.ts';
import { describir, narrar } from './textos.ts';
import type {
  Accion,
  Configuracion,
  Ejecucion,
  Estado,
  Hecho,
  Instruccion,
  Lenguaje,
  Motivo,
  Suceso,
} from './tipos.ts';

type Paso = Transicion<Estado, Suceso>;

const noProcede = (estado: Estado, motivo: Motivo): Paso => ({
  estado,
  sucesos: [{ tipo: 'no-procede', motivo }],
});

/** Si a un lenguaje le queda algo por hacer: ni ha fallado ni se ha quedado sin compilar. */
const sigue = ({ errores }: Pick<Estado, 'errores'>, { lenguaje, fallo }: Ejecucion): boolean =>
  fallo === null && (lenguaje !== 'rust' || errores.length === 0);

const compilarSiHaceFalta = (
  lenguajes: readonly Lenguaje[],
  programa: readonly Instruccion[],
): Estado['errores'] => (lenguajes.includes('rust') ? compilar(programa) : []);

function iniciar({ programa, ...reglas }: Configuracion): Estado {
  const ejecuciones = reglas.lenguajes.map(ejecucionInicial);
  const errores = compilarSiHaceFalta(reglas.lenguajes, programa);
  return {
    reglas,
    programa,
    siguiente: 0,
    terminado: !ejecuciones.some((una) => sigue({ errores }, una)),
    ejecuciones,
    errores,
    espontaneas: 0,
  };
}

// ------------------------------------------------------------------------------------- Avanzar

const CERRAR: Instruccion = { tipo: 'cerrar' };

/** Junta lo que ocurre igual en varios lenguajes, sin cambiar el orden en que ocurre en cada uno. */
function juntar(
  porLenguaje: readonly { readonly lenguaje: Lenguaje; readonly hechos: readonly Hecho[] }[],
): readonly Suceso[] {
  const colas = porLenguaje.map(({ lenguaje, hechos }) => ({ lenguaje, hechos: [...hechos] }));
  const sucesos: Suceso[] = [];
  for (;;) {
    const primera = colas.find(({ hechos }) => hechos.length > 0);
    const hecho = primera?.hechos[0];
    if (hecho === undefined) return sucesos;
    const escrito = JSON.stringify(hecho);
    const iguales = colas.filter(({ hechos: [suyo] }) => JSON.stringify(suyo) === escrito);
    for (const { hechos } of iguales) hechos.shift();
    sucesos.push({ tipo: 'hecho', lenguajes: iguales.map(({ lenguaje }) => lenguaje), hecho, piezas: [] });
  }
}

/** Aplica un paso a los lenguajes que siguen y pueden darlo, y anota lo que ocurre. */
function enTodos(
  estado: Estado,
  leToca: (ejecucion: Ejecucion) => boolean,
  paso: (ejecucion: Ejecucion) => Resultado,
): Paso {
  const pasos = estado.ejecuciones.map((ejecucion) =>
    sigue(estado, ejecucion) && leToca(ejecucion) ? paso(ejecucion) : { ejecucion, hechos: [] },
  );
  return {
    estado: { ...estado, ejecuciones: pasos.map(({ ejecucion }) => ejecucion) },
    sucesos: juntar(pasos.map(({ ejecucion: { lenguaje }, hechos }) => ({ lenguaje, hechos }))),
  };
}

const quedaAlgo = ({ ejecuciones }: Estado): boolean =>
  ejecuciones.some(({ pendientes }) => pendientes.length > 0);

/** Lo que cada lenguaje deja en memoria al acabar `main`, junto si es lo mismo. */
function balances(estado: Estado): readonly Suceso[] {
  const grupos = new Map<string, Extract<Suceso, { readonly tipo: 'balance' }>>();
  for (const ejecucion of estado.ejecuciones.filter((una) => sigue(estado, una))) {
    const quedan = ejecucion.objetos.filter(({ ocupa }) => ocupa).map(({ id }) => id);
    const sinCerrar = abiertos(ejecucion);
    const clave = JSON.stringify([quedan, sinCerrar]);
    const lenguajes = [...(grupos.get(clave)?.lenguajes ?? []), ejecucion.lenguaje];
    grupos.set(clave, { tipo: 'balance', lenguajes, quedan, abiertos: sinCerrar });
  }
  return [...grupos.values()];
}

/** Si ya no queda nadie que pueda seguir, el programa ha terminado; si es porque se ha cerrado `main`, se hace balance. */
function cerrarCuentas({ estado, sucesos }: Paso): Paso {
  const cerrado = estado.siguiente > estado.programa.length;
  const nadie = !estado.ejecuciones.some((una) => sigue(estado, una));
  if (!nadie && (!cerrado || quedaAlgo(estado))) return { estado, sucesos };
  return {
    estado: { ...estado, terminado: true },
    sucesos: [...sucesos, ...(cerrado ? balances(estado) : [])],
  };
}

function avanzar(estado: Estado): Paso {
  if (estado.terminado) return noProcede(estado, { tipo: 'programa-terminado' });
  const { reglas, programa, siguiente } = estado;
  if (quedaAlgo(estado)) {
    return cerrarCuentas(
      enTodos(
        estado,
        ({ pendientes }) => pendientes.length > 0,
        (ejecucion) => seguirConLoPendiente(reglas, ejecucion),
      ),
    );
  }
  // Una llave sin cerrar no compila en ningún lenguaje: las que falten se escriben al llegar al final.
  if (siguiente === programa.length && ambitoDe(programa).length > 1) {
    return avanzar({ ...estado, programa: [...programa, CERRAR] });
  }
  const instruccion = programa[siguiente];
  const paso = enTodos(
    { ...estado, siguiente: siguiente + 1 },
    () => true,
    (ejecucion) => ejecutarInstruccion(reglas, ejecucion, instruccion ?? CERRAR),
  );
  const primero: Suceso =
    instruccion === undefined ? { tipo: 'cierra-main' } : { tipo: 'ejecuta', instruccion, numero: siguiente };
  const antes: readonly Suceso[] =
    siguiente === 0 && reglas.lenguajes.includes('rust')
      ? [{ tipo: 'compila', errores: estado.errores }]
      : [];
  return cerrarCuentas({ estado: paso.estado, sucesos: [...antes, primero, ...paso.sucesos] });
}

function instruccionEntera(estado: Estado): Paso {
  let paso = avanzar(estado);
  const sucesos = [...paso.sucesos];
  while (!paso.estado.terminado && quedaAlgo(paso.estado)) {
    paso = avanzar(paso.estado);
    sucesos.push(...paso.sucesos);
  }
  return { estado: paso.estado, sucesos };
}

const deJava = (estado: Estado): Ejecucion | undefined =>
  estado.ejecuciones.find((una) => una.lenguaje === 'java' && sigue(estado, una));

function pasaElRecolector(estado: Estado): Paso {
  if (estado.terminado) return noProcede(estado, { tipo: 'programa-terminado' });
  if (deJava(estado) === undefined) return noProcede(estado, { tipo: 'sin-recolector-propio' });
  return enTodos(
    { ...estado, espontaneas: estado.espontaneas + 1 },
    ({ lenguaje }) => lenguaje === 'java',
    (ejecucion) => recolectarPorSuCuenta(estado.reglas, ejecucion),
  );
}

/** Mete una instrucción en el punto en el que está el programa, y la ejecuta. */
function escribir(estado: Estado, instruccion: Instruccion): Paso {
  const { reglas, siguiente, errores } = estado;
  if (estado.terminado || siguiente > estado.programa.length) {
    return noProcede(estado, { tipo: 'programa-terminado' });
  }
  if (quedaAlgo(estado)) return noProcede(estado, { tipo: 'instruccion-a-medias' });
  const antes = estado.programa.slice(0, siguiente);
  const motivo = impedimento(reglas.clase, antes, instruccion);
  if (motivo !== null) return noProcede(estado, motivo);
  const programa = [...antes, instruccion, ...estado.programa.slice(siguiente)];
  const estropeada = primerImpedimento(reglas.clase, programa);
  if (estropeada !== null) {
    return noProcede(estado, { tipo: 'estropea-lo-que-sigue', numero: estropeada.numero });
  }
  const nuevos = compilarSiHaceFalta(reglas.lenguajes, programa);
  const ejecuciones = estado.ejecuciones.map((una) =>
    // Si ahora compila, el programa de Rust llega hasta aquí de un tirón; si ya no, no ha llegado a empezar.
    una.lenguaje === 'rust' && (errores.length > 0 || nuevos.length > 0)
      ? nuevos.length > 0
        ? ejecucionInicial('rust')
        : ejecutarSeguido(reglas, ejecucionInicial('rust'), antes).ejecucion
      : una,
  );
  const listo: Estado = { ...estado, programa, errores: nuevos, ejecuciones };
  const paso = avanzar(listo);
  const cambia = siguiente > 0 && JSON.stringify(nuevos) !== JSON.stringify(errores);
  return cambia ? { ...paso, sucesos: [{ tipo: 'compila', errores: nuevos }, ...paso.sucesos] } : paso;
}

function actuar(estado: Estado, accion: Accion): Paso {
  switch (accion.tipo) {
    case 'avanzar':
      return avanzar(estado);
    case 'instruccion-entera':
      return instruccionEntera(estado);
    case 'pasa-el-recolector':
      return pasaElRecolector(estado);
    case 'escribir':
      return escribir(estado, accion.instruccion);
  }
}

/** Añade a cada hecho las piezas que ha cambiado. Un contador que sube y baja en el mismo paso no cuenta. */
function reducir(estado: Estado, accion: Accion): Paso {
  const { estado: despues, sucesos } = actuar(estado, accion);
  const cambia = new Map<string, boolean>();
  const haCambiadoLaPieza = (id: string): boolean => {
    const sabido = cambia.get(id) ?? haCambiado(examinar(estado, id), examinar(despues, id));
    cambia.set(id, sabido);
    return sabido;
  };
  return {
    estado: despues,
    sucesos: sucesos.map((suceso) =>
      suceso.tipo === 'hecho'
        ? {
            ...suceso,
            piezas: suceso.lenguajes
              .flatMap((lenguaje) => piezasDeUnHecho(lenguaje, suceso.hecho))
              .filter(haCambiadoLaPieza),
          }
        : suceso,
    ),
  };
}

// -------------------------------------------------------------------------------- Quién avanza

const AVANZAR: Accion = { tipo: 'avanzar' };
const RECOLECTOR: Accion = { tipo: 'pasa-el-recolector' };

/** El recolector de Java puede pasar entre dos líneas si hay algo que llevarse. */
function puedePasar(estado: Estado): boolean {
  const java = deJava(estado);
  if (java === undefined || quedaAlgo(estado) || estado.espontaneas >= (estado.reglas.recolecciones ?? 0)) {
    return false;
  }
  const vivos = alcanzados(java, (vinculo) => sujeta('java', vinculo));
  return java.objetos.some(({ id, ocupa }) => ocupa && !vivos.has(id));
}

const siguiente = ({ terminado }: Estado): Accion | null => (terminado ? null : AVANZAR);

const alternativas = (estado: Estado): readonly Accion[] =>
  estado.terminado ? [] : [AVANZAR, ...(puedePasar(estado) ? [RECOLECTOR] : [])];

// --------------------------------------------------------------------------- Lo que se cumple siempre

/** Cuántos punteros de cada clase tiene cada objeto, contados uno a uno. */
function recuentoCuadra({ lenguaje, marcos, objetos }: Ejecucion): boolean {
  const punteros = [
    ...marcos.flat().map(({ puntero }) => puntero),
    ...objetos.flatMap(({ campos }) => campos),
  ];
  return objetos
    .filter(({ ocupa, bloque }) => ocupa || bloque)
    .every(({ id, cuentas }) => {
      if (cuentas === null) return true;
      const cuantos = (vale: (vinculo: string) => boolean): number =>
        punteros.filter((puntero) => puntero?.objeto === id && vale(puntero.vinculo)).length;
      return (
        cuentas.fuertes ===
          cuantos((vinculo) => (lenguaje === 'python' ? vinculo !== 'debil' : vinculo === 'compartido')) &&
        (lenguaje === 'python' || cuentas.debiles === cuantos((vinculo) => vinculo === 'debil'))
      );
    });
}

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'fuera de C, ningún puntero que sujeta lleva a un objeto destruido',
    seCumple: ({ ejecuciones }) =>
      ejecuciones.every((una) =>
        una.objetos
          .filter(({ destruido }) => !destruido)
          .flatMap(({ campos }) => campos)
          .concat(una.marcos.flat().map(({ puntero }) => puntero))
          .every(
            (puntero) =>
              puntero === null ||
              !sujeta(una.lenguaje, puntero.vinculo) ||
              buscar(una, puntero.objeto)?.destruido === false,
          ),
      ),
  },
  {
    nombre: 'cada contador vale lo que el número de punteros que cuenta',
    seCumple: ({ ejecuciones }) => ejecuciones.every(recuentoCuadra),
  },
  {
    nombre: 'ningún lenguaje ocupa más celdas ni abre más archivos de los que hay',
    seCumple: ({ reglas, ejecuciones }) =>
      ejecuciones.every(
        (una) =>
          ocupadas(una) <= (reglas.memoria ?? Infinity) &&
          abiertos(una).length <= (reglas.archivos ?? Infinity),
      ),
  },
  {
    nombre: 'un programa de Rust que no compila no pide memoria',
    seCumple: ({ ejecuciones, errores }) =>
      errores.length === 0 ||
      ejecuciones.every(({ lenguaje, trabajo }) => lenguaje !== 'rust' || trabajo.pedidas === 0),
  },
  {
    nombre: 'todos los lenguajes van por la misma línea y con los mismos bloques abiertos',
    seCumple: (estado) =>
      quedaAlgo(estado) ||
      estado.siguiente > estado.programa.length ||
      estado.ejecuciones
        .filter((una) => sigue(estado, una))
        .every(({ marcos }) => marcos.length === ambitoDe(estado.programa.slice(0, estado.siguiente)).length),
  },
];

export const motorDeCuatroManeras: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'lab07/cuatro-maneras',
  iniciar,
  reducir,
  siguiente,
  alternativas,
  describir,
  reloj: {
    momento: ({ siguiente: linea }) => linea,
    describir: (linea) => (linea === 0 ? 'antes de la primera línea' : `línea ${linea}`),
  },
  narrar,
  piezas,
  examinar,
  invariantes,
};
