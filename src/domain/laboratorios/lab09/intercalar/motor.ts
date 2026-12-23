/**
 * El motor de la mesa `intercalar`: el lector elige qué hilo avanza y, cuando una lectura puede devolver
 * varios valores, cuál. Lo que se puede y lo que no lo decide `ejecucion.ts`; aquí se convierte en
 * acciones, sucesos y un piloto automático que sabe ir hacia un final.
 */
import type { Motor, Transicion } from '../../nucleo/motor.ts';
import {
  atrapados,
  CARRERA,
  circuloDeEsperas,
  desenlace,
  iniciarEjecucion,
  opcionesDe,
  pasosPosibles,
  type PasoDado,
} from './ejecucion.ts';
import { explorar, pasoHacia } from './exploracion.ts';
import { buscarEvento, lee, nivelDe, ocurreAntes, todosLosEventos, type IdEvento } from './grafo.ts';
import { aristasDe, hayCiclo } from './ordenes.ts';
import { examinar, piezas } from './piezas.ts';
import { lugarDe, type Instruccion } from './programa.ts';
import { narrar, nombrar, procedencia } from './textos.ts';
import type { Accion, Configuracion, Estado, Suceso } from './tipos.ts';

const instruccionSiguiente = ({ programa, ejecucion }: Estado, hilo: number): Instruccion | undefined =>
  programa.hilos[hilo - 1]?.[ejecucion.hilos[hilo - 1]?.siguiente ?? -1];

/** La escritura que queda justo detrás de `con` en su variable; `null` si `con` es la última. */
function detrasDe({ ejecucion }: Estado, lugar: string, con: IdEvento | null): IdEvento | null {
  const modificaciones = ejecucion.modificaciones[lugar] ?? [];
  return modificaciones[modificaciones.indexOf(con ?? '') + 1] ?? null;
}

/** Lo que ha pasado al dar un paso, en orden: la línea, con quién se sincroniza y lo que se salta después. */
function sucesosDe(estado: Estado, dado: PasoDado): readonly Suceso[] {
  const { evento, paso, saltos } = dado;
  const { hilo, linea, sincronizaCon } = evento;
  const { carrera } = dado.ejecucion;
  if (carrera !== null) return [{ tipo: 'carrera', ...carrera }];
  const suya = { hilo, linea };
  const instruccion = instruccionSiguiente(estado, hilo);
  const variable = evento.variable ?? '';
  const antes = estado.ejecucion.hilos[hilo - 1]?.registros ?? {};
  const despues = dado.ejecucion.hilos[hilo - 1]?.registros ?? {};
  const registro = Object.keys(despues).find((nombre) => despues[nombre] !== antes[nombre]) ?? null;
  const fuente = evento.fuente ?? '';
  const principal = (): Suceso => {
    if (instruccion?.tipo === 'bloquear') return { tipo: 'toma', ...suya, cerrojo: variable, fuente };
    if (instruccion?.tipo === 'desbloquear') {
      return { tipo: 'suelta', ...suya, cerrojo: variable, fuente: null };
    }
    switch (evento.clase) {
      case 'valla':
        return { tipo: 'pasa-valla', ...suya, orden: evento.orden ?? 'seq_cst' };
      case 'escritura':
        return {
          tipo: 'escribe',
          ...suya,
          variable,
          valor: evento.escrito ?? 0,
          delanteDe: detrasDe(estado, variable, paso.con),
        };
      case 'lectura':
        return {
          tipo: 'lee',
          ...suya,
          variable,
          valor: evento.leido ?? 0,
          fuente,
          registro,
          atrasada: detrasDe(estado, variable, paso.con) !== null,
          sale: instruccion?.tipo === 'esperar',
        };
      case 'rmw':
        return {
          tipo: 'lee-y-escribe',
          ...suya,
          variable,
          leido: evento.leido ?? 0,
          escrito: evento.escrito ?? 0,
          fuente,
          registro,
        };
    }
  };
  const esperan = atrapados(estado.programa, dado.ejecucion);
  const alAcabar = (): readonly Suceso[] => {
    if (pasosPosibles(estado.programa, estado.regla, dado.ejecucion).length > 0) {
      return esperan.length === 0 ? [] : [{ tipo: 'da-vueltas', esperan }];
    }
    const circulo = circuloDeEsperas(estado.programa, dado.ejecucion);
    return [{ tipo: 'acaba', final: desenlace(estado.programa, dado.ejecucion), circulo }];
  };
  return [
    principal(),
    ...sincronizaCon.map((con): Suceso => ({ tipo: 'se-sincroniza', ...suya, con })),
    ...saltos.map((salto): Suceso => ({ tipo: 'salta', hilo, ...salto })),
    ...alAcabar(),
  ];
}

const seguir = (estado: Estado, dado: PasoDado): Transicion<Estado, Suceso> => ({
  estado: { ...estado, ejecucion: dado.ejecucion },
  sucesos: sucesosDe(estado, dado),
});

/** Por qué no se puede hacer lo que se ha pedido, con palabras que ayuden a elegir otra cosa. */
function rechazar(estado: Estado, hilo: number, con: IdEvento | null): Suceso {
  const { programa, regla, ejecucion } = estado;
  if (ejecucion.hilos[hilo - 1] === undefined) return { tipo: 'no-existe', hilo };
  if (ejecucion.carrera !== null) return { tipo: 'sin-significado' };
  const instruccion = instruccionSiguiente(estado, hilo);
  if (instruccion === undefined) return { tipo: 'ya-ha-terminado', hilo };
  const linea = (ejecucion.hilos[hilo - 1]?.siguiente ?? 0) + 1;
  const lugar = lugarDe(instruccion) ?? '';
  const opciones = opcionesDe(programa, regla, ejecucion, hilo);
  const posibles = opciones.filter(({ motivo }) => motivo === null);
  if (posibles.length === 0) return { tipo: 'espera', hilo, linea, lugar };
  const pedida = opciones.find(({ paso }) => paso.con === con);
  if (pedida !== undefined && pedida.motivo !== null) {
    const { motivo } = pedida;
    if (instruccion.tipo === 'bloquear') {
      const dueno = motivo.clase === 'sigue-esperando' ? (buscarEvento(ejecucion, con)?.hilo ?? null) : null;
      return { tipo: 'cerrojo-ocupado', hilo, linea, cerrojo: lugar, dueno, regla, motivo };
    }
    return {
      tipo: 'no-puede',
      hilo,
      linea,
      variable: lugar,
      valor: pedida.valor ?? 0,
      lee: instruccion.tipo !== 'guardar',
      regla,
      motivo,
    };
  }
  return { tipo: 'hay-que-elegir', hilo, linea, valores: posibles.map(({ valor }) => valor ?? 0) };
}

/** El paso de esa acción; con `con` a `null` vale el único que haya. */
function elegir({ programa, regla, ejecucion }: Estado, hilo: number, con: IdEvento | null): PasoDado | null {
  const posibles = pasosPosibles(programa, regla, ejecucion).filter(({ paso }) => paso.hilo === hilo);
  const [unico, ...otros] = posibles;
  if (con === null && unico !== undefined && otros.length === 0) return unico;
  return posibles.find(({ paso }) => paso.con === con) ?? null;
}

function avanzar(estado: Estado, hilo: number, con: IdEvento | null): Transicion<Estado, Suceso> {
  const elegido = elegir(estado, hilo, con);
  return elegido === null ? { estado, sucesos: [rechazar(estado, hilo, con)] } : seguir(estado, elegido);
}

/** Un hilo hace todo lo que le queda, o hasta que tiene que esperar. */
function terminar(estado: Estado, hilo: number): Transicion<Estado, Suceso> {
  let actual = estado;
  const sucesos: Suceso[] = [];
  for (;;) {
    const siguiente = pasosPosibles(actual.programa, actual.regla, actual.ejecucion).find(
      ({ paso }) => paso.hilo === hilo,
    );
    if (siguiente === undefined) break;
    const hecho = seguir(actual, siguiente);
    actual = hecho.estado;
    sucesos.push(...hecho.sucesos);
  }
  return sucesos.length === 0
    ? { estado, sucesos: [rechazar(estado, hilo, null)] }
    : { estado: actual, sucesos };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  return accion.tipo === 'avanzar' ? avanzar(estado, accion.hilo, accion.con) : terminar(estado, accion.hilo);
}

const aAccion = ({ paso }: Pick<PasoDado, 'paso'>): Accion => ({ tipo: 'avanzar', ...paso });

const alternativas = ({ programa, regla, ejecucion }: Estado): readonly Accion[] =>
  pasosPosibles(programa, regla, ejecucion).map(aAccion);

/**
 * Hacia el primer final de la escena al que todavía se pueda llegar. Si no hay ninguno, le toca al hilo que
 * menos ha hecho, y lee lo más reciente.
 */
function siguiente({ programa, regla, metas, ejecucion }: Estado): Accion | null {
  for (const meta of metas) {
    // Dando vueltas ya se está en el final que se busca, aunque se pueda seguir.
    if (explorar(programa, regla)?.desde(ejecucion)?.get(meta)?.pasos === 0) return null;
    const paso = pasoHacia(programa, regla, ejecucion, meta);
    if (paso !== null) return aAccion(paso);
  }
  const hechas = ({ paso }: PasoDado): number => ejecucion.hilos[paso.hilo - 1]?.eventos.length ?? 0;
  const [primero] = [...pasosPosibles(programa, regla, ejecucion)].sort((a, b) => hechas(a) - hechas(b));
  return primero === undefined ? null : aAccion(primero);
}

function describirPaso(estado: Estado, hilo: number, con: IdEvento | null): string {
  const instruccion = instruccionSiguiente(estado, hilo);
  const dado = elegir(estado, hilo, con);
  if (instruccion === undefined || dado === null) return `El hilo ${hilo} no puede hacer eso ahora`;
  const { evento } = dado;
  const variable = `\`${evento.variable ?? ''}\``;
  if (dado.ejecucion.carrera !== null) {
    return `El hilo ${hilo} toca ${variable} y choca con ${nombrar(dado.ejecucion.carrera.primera)}`;
  }
  if (instruccion.tipo === 'bloquear') return `El hilo ${hilo} toma ${variable}`;
  if (instruccion.tipo === 'desbloquear') return `El hilo ${hilo} suelta ${variable}`;
  if (evento.clase === 'valla') return `El hilo ${hilo} pasa la valla \`${evento.orden ?? ''}\``;
  const detras = detrasDe(estado, evento.variable ?? '', dado.paso.con);
  if (!lee(evento)) {
    const sitio = detras === null ? '' : `, justo antes que ${nombrar(detras)}`;
    return `El hilo ${hilo} escribe ${evento.escrito ?? 0} en ${variable}${sitio}`;
  }
  const escribe = evento.escrito === null ? '' : `, y escribe ${evento.escrito}`;
  return `El hilo ${hilo} lee ${evento.leido ?? 0} en ${variable}, ${procedencia(evento.fuente ?? '')}${escribe}`;
}

const describir = (accion: Accion, estado: Estado): string =>
  accion.tipo === 'avanzar'
    ? describirPaso(estado, accion.hilo, accion.con)
    : `El hilo ${accion.hilo} hace todo lo que le queda`;

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'lab09/intercalar',
  iniciar: ({ programa, regla, metas }) => ({
    programa,
    regla,
    metas,
    ejecucion: iniciarEjecucion(programa),
  }),
  reducir,
  siguiente,
  alternativas,
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: '«ocurre antes» no da nunca la vuelta',
      seCumple: ({ ejecucion }) => {
        const eventos = todosLosEventos(ejecucion);
        return eventos.every((a) => eventos.every((b) => !(ocurreAntes(a, b) && ocurreAntes(b, a))));
      },
    },
    {
      nombre: 'nadie vuelve a ver en una variable un valor anterior al que ya le consta',
      seCumple: ({ ejecucion }) => {
        if (ejecucion.carrera !== null) return true;
        const eventos = todosLosEventos(ejecucion);
        return eventos.every((a) =>
          eventos.every(
            (b) =>
              a.variable !== b.variable ||
              !ocurreAntes(a, b) ||
              nivelDe(ejecucion, a) <= nivelDe(ejecucion, b),
          ),
        );
      },
    },
    {
      nombre: 'lo que lee y escribe de una vez va justo detrás de lo que ha leído',
      seCumple: ({ ejecucion }) =>
        todosLosEventos(ejecucion).every((evento) => {
          if (evento.clase !== 'rmw') return true;
          const orden = ejecucion.modificaciones[evento.variable ?? ''] ?? [];
          return orden[orden.indexOf(evento.id) - 1] === evento.fuente;
        }),
    },
    {
      nombre: 'lo que tiene que ir en una sola fila cabe en una sola fila',
      seCumple: ({ programa, regla, ejecucion }) => !hayCiclo(aristasDe(regla, programa, ejecucion)),
    },
    {
      nombre: 'no hay carreras de datos',
      seCumple: ({ ejecucion }) => ejecucion.carrera === null,
      exigible: ({ programa, regla }) => !(explorar(programa, regla)?.finales.includes(CARRERA) ?? true),
    },
  ],
};
