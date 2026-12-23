/**
 * Motor de la mesa `lab02/coherencia`.
 *
 * Cada núcleo tiene su programa. Una operación que se resuelve en su propia caché es un paso; si no, es un
 * paso por cada tanda de mensajes que llega. Entre una operación y otra, el lector elige qué núcleo sigue.
 */
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { rastrearCambios } from '../comun/piezas.ts';
import { invariantes } from './invariantes.ts';
import { examinar, idDeCasilla, piezas } from './piezas.ts';
import { crearSistema, empezar, entregar, hacerEntera, lineaDe } from './protocolo.ts';
import type { Paso } from './protocolo.ts';
import { contarOperacion, contarPaso, describirEntrega, describirOperacion } from './textos.ts';
import { BYTES_POR_DATO, LINEAS_COMO_MUCHO, NUCLEOS_COMO_MUCHO } from './tipos.ts';
import type { Accion, Configuracion, Estado, Lectura, Operacion, Suceso } from './tipos.ts';

type Resultado = Transicion<Estado, Suceso>;

/** Todo lo que impide usar una configuración, en frases que dicen qué cambiar. Vacío si vale. */
export function defectosDe({ variables, programas, turnos }: Configuracion): readonly string[] {
  const defectos: string[] = [];
  if (programas.length < 1 || programas.length > NUCLEOS_COMO_MUCHO) {
    defectos.push(`Tiene que haber entre 1 y ${NUCLEOS_COMO_MUCHO} núcleos.`);
  }
  if (variables.length === 0) defectos.push('Hace falta alguna variable.');
  const bytes = variables.map(({ byte }) => byte);
  if (bytes.some((byte) => !Number.isInteger(byte / BYTES_POR_DATO) || byte < 0)) {
    defectos.push(`Cada variable tiene que empezar en un múltiplo de ${BYTES_POR_DATO}.`);
  }
  if (variables.some((variable) => lineaDe(variable) >= LINEAS_COMO_MUCHO)) {
    defectos.push(`Las variables tienen que caber en ${LINEAS_COMO_MUCHO} líneas.`);
  }
  if (new Set(bytes).size !== bytes.length) defectos.push('Dos variables no pueden ocupar el mismo sitio.');
  if (programas.flat().some(({ variable }) => variables[variable] === undefined)) {
    defectos.push('Hay una operación con una variable que no existe.');
  }
  programas.forEach((programa, nucleo) => {
    if (turnos.filter((turno) => turno === nucleo).length !== programa.length) {
      defectos.push(`El núcleo ${nucleo} tiene que salir en los turnos una vez por cada operación.`);
    }
  });
  if (turnos.some((turno) => programas[turno] === undefined)) {
    defectos.push('En los turnos hay un núcleo que no existe.');
  }
  return defectos;
}

const quitarElPrimero = (turnos: readonly number[], nucleo: number): readonly number[] => {
  const donde = turnos.indexOf(nucleo);
  return turnos.filter((_, indice) => indice !== donde);
};

const siguienteDelPrograma = (estado: Estado, nucleo: number): Operacion | null =>
  estado.configuracion.programas[nucleo]?.[estado.empezadas[nucleo] ?? 0] ?? null;

const cambios = rastrearCambios<Estado>({ piezas, examinar });

const noProcede = (estado: Estado, texto: string): Resultado => ({
  estado,
  sucesos: [{ tipo: 'no-procede', texto, piezas: [] }],
});

/** Quién ha leído qué en un paso, si alguien ha leído algo. */
function lecturaDe(efectos: Paso['efectos']): Lectura | null {
  for (const efecto of efectos) {
    if (efecto.tipo !== 'usa' && efecto.tipo !== 'acaba') continue;
    const { nucleo, operacion } = efecto.tipo === 'usa' ? efecto : efecto.transaccion;
    if (operacion.tipo === 'leer' && efecto.dato !== null) {
      return { nucleo, variable: operacion.variable, dato: efecto.dato };
    }
  }
  return null;
}

/** Lo que ha dejado un paso, contado: el estado nuevo, qué se dice y qué piezas han cambiado desde `antes`. */
function contado(
  antes: Estado,
  base: Estado,
  { sistema, efectos, consultas }: Paso,
  tipo: Suceso['tipo'],
  texto: string,
): Resultado {
  const casillas = [...new Set(consultas.map(idDeCasilla))];
  const lectura = lecturaDe(efectos);
  const estado: Estado = {
    ...base,
    sistema,
    casillas,
    leido: base.leido.map((suyo, nucleo) => (lectura?.nucleo === nucleo ? lectura : suyo)),
  };
  return { estado, sucesos: [{ tipo, texto, piezas: [...cambios(antes, estado), ...casillas] }] };
}

function operar(antes: Estado, base: Estado, nucleo: number, operacion: Operacion): Resultado {
  const { configuracion, sistema } = base;
  if (configuracion.ritmo === 'operacion') {
    const paso = hacerEntera(configuracion, sistema, nucleo, operacion);
    const texto = contarOperacion(configuracion, sistema, paso.sistema, nucleo, operacion, paso.efectos);
    return contado(antes, base, paso, 'operacion', texto);
  }
  const paso = empezar(configuracion, sistema, nucleo, operacion);
  return contado(
    antes,
    base,
    paso,
    'operacion',
    contarPaso(configuracion, sistema, paso.sistema, paso.efectos),
  );
}

function pedir(estado: Estado, nucleo: number, operacion: Operacion): Resultado {
  const { programas, variables } = estado.configuracion;
  if (programas[nucleo] === undefined) {
    return noProcede(estado, `No hay ningún núcleo ${nucleo}. Van del 0 al ${programas.length - 1}.`);
  }
  if (variables[operacion.variable] === undefined) {
    return noProcede(estado, 'Esa variable no existe en esta escena.');
  }
  if (operacion.tipo === 'escribir' && !Number.isSafeInteger(operacion.valor)) {
    return noProcede(estado, 'En esa variable solo cabe un número entero.');
  }
  return operar(estado, estado, nucleo, operacion);
}

function reducir(estado: Estado, accion: Accion): Resultado {
  const { configuracion, sistema } = estado;
  if (accion.tipo === 'entregar') {
    if (sistema.enCurso === null) return noProcede(estado, 'No hay ningún mensaje de camino.');
    const paso = entregar(configuracion, sistema);
    const texto = contarPaso(configuracion, sistema, paso.sistema, paso.efectos);
    return contado(estado, estado, paso, 'entrega', texto);
  }
  if (sistema.enCurso !== null) {
    return noProcede(estado, 'Hay una petición en marcha. Deja que acabe antes de empezar otra.');
  }
  const { nucleo } = accion;
  if (accion.tipo === 'pedir') return pedir(estado, nucleo, accion.operacion);
  const operacion = siguienteDelPrograma(estado, nucleo);
  if (operacion === null) return noProcede(estado, 'Ese núcleo no tiene nada más que hacer.');
  const empezado: Estado = {
    ...estado,
    empezadas: estado.empezadas.map((hechas, otro) => (otro === nucleo ? hechas + 1 : hechas)),
    turnos: quitarElPrimero(estado.turnos, nucleo),
  };
  return operar(estado, empezado, nucleo, operacion);
}

function alternativas({ sistema, turnos }: Estado): readonly Accion[] {
  if (sistema.enCurso !== null) return [{ tipo: 'entregar' }];
  return [...new Set(turnos)].map((nucleo) => ({ tipo: 'empezar', nucleo }));
}

export const motorDeCoherencia: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'lab02/coherencia',
  iniciar: (configuracion) => {
    const defectos = defectosDe(configuracion);
    if (defectos.length > 0) throw new RangeError(defectos.join(' '));
    return {
      configuracion,
      sistema: crearSistema(configuracion),
      empezadas: configuracion.programas.map(() => 0),
      turnos: configuracion.turnos,
      leido: configuracion.programas.map(() => null),
      casillas: [],
    };
  },
  reducir,
  siguiente: (estado) => alternativas(estado)[0] ?? null,
  alternativas,
  describir: (accion, estado) => {
    if (accion.tipo === 'entregar') return describirEntrega(estado.configuracion, estado.sistema);
    const operacion =
      accion.tipo === 'pedir' ? accion.operacion : siguienteDelPrograma(estado, accion.nucleo);
    return operacion === null
      ? `El núcleo ${accion.nucleo} ya ha terminado`
      : describirOperacion(estado.configuracion, accion.nucleo, operacion);
  },
  narrar: ({ texto, piezas: citadas }) => ({ texto, piezas: citadas }),
  piezas,
  examinar,
  invariantes,
};
