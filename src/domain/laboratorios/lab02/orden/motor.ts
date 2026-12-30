/**
 * Motor de la mesa `lab02/orden`.
 *
 * En cada paso avanza un núcleo o sale una escritura de un búfer, y lo elige el lector. Cuando ya no puede
 * pasar nada, la ronda ha acabado en un final, que se apunta. `otra-ronda` vuelve a empezar sin borrarlo.
 */
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { rastrearCambios } from '../comun/piezas.ts';
import { crearCaches, enLasCaches } from './caches.ts';
import { invariantes } from './invariantes.ts';
import {
  crearMaquina,
  finalDe,
  finalesAlcanzables,
  finalesImaginables,
  mismoFinal,
  movimientosPosibles,
  mover,
  registrosDe,
  cuantosImaginables,
} from './modelo.ts';
import { examinar, piezas } from './piezas.ts';
import { contarImpedimento, contarMovimiento, describirMovimiento } from './textos.ts';
import {
  HUECOS_COMO_MUCHO,
  INSTRUCCIONES_COMO_MUCHO,
  NUCLEOS_COMO_MUCHO,
  VARIABLES_COMO_MUCHO,
} from './tipos.ts';
import type { Accion, Configuracion, Estado, Movimiento, Suceso } from './tipos.ts';

type Resultado = Transicion<Estado, Suceso>;

/** Todo lo que impide usar una configuración, en frases que dicen qué cambiar. Vacío si vale. */
export function defectosDe(configuracion: Configuracion): readonly string[] {
  const { variables, programas, alFinal } = configuracion;
  const defectos: string[] = [];
  if (programas.length < 1 || programas.length > NUCLEOS_COMO_MUCHO) {
    defectos.push(`Tiene que haber entre 1 y ${NUCLEOS_COMO_MUCHO} núcleos.`);
  }
  if (variables.length < 1 || variables.length > VARIABLES_COMO_MUCHO) {
    defectos.push(`Tiene que haber entre 1 y ${VARIABLES_COMO_MUCHO} variables.`);
  }
  const registros = programas.flatMap(registrosDe);
  const nombres = [...variables, ...registros];
  if (nombres.some((nombre) => !/^[a-z][a-z0-9]*$/u.test(nombre))) {
    defectos.push('Los nombres llevan solo letras minúsculas y cifras, y empiezan por una letra.');
  }
  if (new Set(nombres).size !== nombres.length) {
    defectos.push('Cada variable y cada registro tiene que tener su propio nombre.');
  }
  const usadas = programas
    .flat()
    .flatMap((instruccion) => (instruccion.tipo === 'barrera' ? [] : [instruccion.variable]));
  if ([...usadas, ...alFinal].some((variable) => variables[variable] === undefined)) {
    defectos.push('Hay una instrucción con una variable que no existe.');
  }
  const escritos = programas
    .flat()
    .flatMap((instruccion) => ('valor' in instruccion ? [instruccion.valor] : []));
  if (escritos.some((valor) => !Number.isInteger(valor) || valor < 0 || valor > 9)) {
    defectos.push('Los valores que se escriben van del 0 al 9.');
  }
  const cuantas = programas.flat().length;
  if (cuantas > INSTRUCCIONES_COMO_MUCHO) {
    defectos.push(
      `Entre todos los núcleos caben ${INSTRUCCIONES_COMO_MUCHO} instrucciones, y hay ${numeroEscrito(cuantas)}.`,
    );
  }
  if (defectos.length > 0) return defectos;
  const huecos = cuantosImaginables(configuracion);
  return huecos <= HUECOS_COMO_MUCHO
    ? []
    : [
        `El tablero tendría ${numeroEscrito(huecos)} huecos, y caben ${HUECOS_COMO_MUCHO}. Quita alguna lectura.`,
      ];
}

const cambios = rastrearCambios<Estado>({ piezas, examinar });

const noProcede = (estado: Estado, texto: string): Resultado => ({
  estado,
  sucesos: [{ tipo: 'no-procede', texto, piezas: [] }],
});

const mismoMovimiento = (uno: Movimiento, otro: Movimiento): boolean =>
  uno.tipo === otro.tipo && uno.nucleo === otro.nucleo;

/** El guion sin el primer movimiento que es como este. */
function tachar(guion: readonly Movimiento[], hecho: Movimiento): readonly Movimiento[] {
  const donde = guion.findIndex((movimiento) => mismoMovimiento(movimiento, hecho));
  return guion.filter((_, sitio) => sitio !== donde);
}

function empezarRonda(estado: Estado): Resultado {
  const { configuracion, maquina } = estado;
  const sinEmpezar = maquina.nucleos.every(({ hechas }) => hechas === 0);
  if (sinEmpezar) return noProcede(estado, 'Esta ronda está todavía sin empezar.');
  const nueva: Estado = {
    ...estado,
    maquina: crearMaquina(configuracion),
    caches: crearCaches(configuracion),
    guion: configuracion.guion,
    ronda: estado.ronda + 1,
  };
  const texto =
    'Empieza otra ronda. Las variables vuelven a valer 0 y los registros se borran. Los finales que has conseguido se quedan.';
  return { estado: nueva, sucesos: [{ tipo: 'ronda', texto, piezas: cambios(estado, nueva) }] };
}

function reducir(estado: Estado, accion: Accion): Resultado {
  if (accion.tipo === 'otra-ronda') return empezarRonda(estado);
  const { configuracion, conseguidos } = estado;
  const { nucleo } = accion;
  const resultado = mover(configuracion, estado.maquina, accion);
  if (!resultado.ok)
    return noProcede(estado, contarImpedimento(configuracion, nucleo, resultado.impedimento));

  const { maquina, hecho } = resultado;
  const enCaches = estado.caches === null ? null : enLasCaches(configuracion, estado.caches, nucleo, hecho);
  const valores = finalDe(configuracion, maquina);
  const esNuevo = valores !== null && !conseguidos.some((otro) => mismoFinal(otro, valores));
  const despues: Estado = {
    ...estado,
    maquina,
    caches: enCaches?.caches ?? estado.caches,
    guion: tachar(estado.guion, accion),
    conseguidos: esNuevo ? [...conseguidos, valores] : conseguidos,
  };
  const texto = contarMovimiento({
    configuracion,
    nucleo,
    hecho,
    maquina,
    enCaches,
    final:
      valores === null
        ? null
        : {
            valores,
            antes: conseguidos,
            alcanzables: finalesAlcanzables(configuracion),
            imaginables: finalesImaginables(configuracion).length,
          },
  });
  return {
    estado: despues,
    sucesos: [{ tipo: 'movimiento', texto, piezas: cambios(estado, despues) }],
  };
}

const alternativas = ({ configuracion, maquina }: Estado): readonly Movimiento[] =>
  movimientosPosibles(configuracion, maquina);

export const motorDeOrden: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'lab02/orden',
  iniciar: (configuracion) => {
    const defectos = defectosDe(configuracion);
    if (defectos.length > 0) throw new RangeError(defectos.join(' '));
    return {
      configuracion,
      maquina: crearMaquina(configuracion),
      caches: crearCaches(configuracion),
      guion: configuracion.guion,
      conseguidos: [],
      ronda: 1,
    };
  },
  reducir,
  siguiente: (estado) => {
    const posibles = alternativas(estado);
    const delGuion = estado.guion.find((movimiento) =>
      posibles.some((posible) => mismoMovimiento(posible, movimiento)),
    );
    return delGuion ?? posibles[0] ?? null;
  },
  alternativas,
  describir: (accion, { configuracion, maquina }) =>
    accion.tipo === 'otra-ronda' ? 'Empezar otra ronda' : describirMovimiento(configuracion, maquina, accion),
  narrar: ({ texto, piezas: citadas }) => ({ texto, piezas: citadas }),
  piezas,
  examinar,
  invariantes,
};
