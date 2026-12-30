/**
 * Lo que hace `javac` con unas clases genéricas y lo que ocurre después al usarlas.
 *
 * Primero se compilan las clases, método a método: se borran los tipos y se añaden los puentes. Después
 * se ejecutan las líneas: cada una se compila mirando el tipo de la variable, y la máquina virtual busca
 * el método en la clase del objeto por su nombre y su descriptor.
 */
import type { IdPieza } from '../../../compartido/identificadores.ts';
import { haCambiado } from '../../nucleo/motor.ts';
import type { Motor, Transicion } from '../../nucleo/motor.ts';
import { descriptorDe, linajeDe } from '../comun/genericos-java.ts';
import { compilarLinea } from './compilar.ts';
import type { PasoDeCompilar } from './compilar.ts';
import { describir } from './describir.ts';
import {
  buscar,
  claseDe,
  clasesDelObjeto,
  contamina,
  esUn,
  haAcabado,
  lineaPendiente,
  pasoPendiente,
} from './estado.ts';
import type { EnMarcha, Estado, Resultado } from './estado.ts';
import { narrar } from './narrar.ts';
import {
  borrarMetodo,
  declaracionDe,
  enId,
  escribirMetodo,
  metodoDelDescriptor,
  porQueQueda,
} from './nombres.ts';
import { examinar, piezas } from './piezas.ts';
import { programaDe, VALORES } from './programas.ts';
import type { Valor } from './programas.ts';
import type { Accion, Suceso } from './sucesos.ts';
import type { Configuracion, Linea } from './tipos.ts';

const MAXIMO_DE_LINEAS = 12;

type Paso = Transicion<Estado, Suceso>;

const iniciar = ({ programa, puentes, lineas }: Configuracion): Estado => ({
  configuracion: { programa, puentes, lineas: lineas.slice(0, MAXIMO_DE_LINEAS) },
  compilados: 0,
  resultados: [],
  enMarcha: null,
  dentro: programaDe(programa).dentro,
  cuenta: 0,
});

/** De las piezas de las que habla un suceso, las que han quedado distintas. */
const lasQueCambian = (antes: Estado, despues: Estado, candidatas: readonly IdPieza[]): readonly IdPieza[] =>
  candidatas.filter((id) => haCambiado(examinar(antes, id), examinar(despues, id)));

const lineaActual = ({ resultados }: Estado): IdPieza => `lineas/linea-${resultados.length + 1}`;

const terminar = (estado: Estado, resultado: Resultado): Estado => ({
  ...estado,
  resultados: [...estado.resultados, resultado],
  enMarcha: null,
});

function compilarMetodo(estado: Estado, paso: PasoDeCompilar): Paso {
  const despues = { ...estado, compilados: estado.compilados + 1 };
  const { nombre: clase, variables } = paso.clase;
  const donde = `clases/${enId(clase)}`;
  if (paso.que === 'metodo') {
    const { metodo } = paso.metodo;
    return {
      estado: despues,
      sucesos: [
        {
          tipo: 'borra',
          clase,
          antes: escribirMetodo(metodo),
          despues: escribirMetodo(borrarMetodo(metodo, variables)),
          porque: porQueQueda(metodo, variables),
          piezas: [`${donde}/${enId(metodo.nombre)}`],
        },
      ],
    };
  }
  const { nombre, descriptor, por, llama, conversiones } = paso.puente;
  return {
    estado: despues,
    sucesos: [
      {
        tipo: 'puente',
        clase,
        por,
        pedido: metodoDelDescriptor(nombre, descriptor),
        escrito: metodoDelDescriptor(nombre, llama.descriptor),
        conversiones: conversiones.flatMap((una) => una ?? []),
        piezas: [`${donde}/puente-${enId(nombre)}`],
      },
    ],
  };
}

function empezar(estado: Estado, linea: Linea): Paso {
  const compilada = compilarLinea(estado.configuracion.programa, linea);
  const pieza = lineaActual(estado);
  if (compilada === null) return { estado, sucesos: [{ tipo: 'sin-variable' }] };
  const variable = declaracionDe(estado.configuracion.programa, linea);
  if (!compilada.compila) {
    const { escrita, error } = compilada;
    return {
      estado: terminar(estado, { acaba: 'sin-compilar', error }),
      sucesos: [{ tipo: 'no-compila', variable, escrita, error, piezas: [pieza] }],
    };
  }
  const { llamada } = compilada;
  const { escrita, instruccion, alVolver, sinComprobar } = llamada;
  return {
    estado: { ...estado, enMarcha: { llamada, fase: 'busca' } },
    sucesos: [{ tipo: 'compila', variable, escrita, instruccion, alVolver, sinComprobar, piezas: [pieza] }],
  };
}

type EnFase<Fase extends EnMarcha['fase']> = Extract<EnMarcha, { fase: Fase }>;

function encontrar(estado: Estado, { llamada }: EnFase<'busca'>): Paso {
  const { metodo: nombre, descriptor } = llamada;
  const objeto = clasesDelObjeto(estado)[0]?.nombre ?? '';
  const metodo = metodoDelDescriptor(nombre, descriptor);
  const encontrado = buscar(estado, nombre, descriptor);
  const piezas = [lineaActual(estado)];
  if (encontrado === null) {
    return {
      estado: terminar(estado, {
        acaba: 'mal',
        excepcion: 'AbstractMethodError',
        mensaje: `Receiver class ${objeto} does not define or inherit an implementation of the resolved method`,
        donde: 'busqueda',
      }),
      sucesos: [{ tipo: 'no-encuentra', objeto, metodo, piezas }],
    };
  }
  const { clase, puente } = encontrado;
  const enMarcha: EnMarcha =
    puente === null
      ? { llamada, fase: 'ejecuta', clase, descriptor }
      : { llamada, fase: 'convierte', por: puente };
  return {
    estado: { ...estado, enMarcha },
    sucesos: [{ tipo: 'encuentra', objeto, metodo, clase, esPuente: puente !== null, piezas }],
  };
}

const noEncaja = (llega: string, espera: string, donde: 'puente' | 'linea'): Resultado => ({
  acaba: 'mal',
  excepcion: 'ClassCastException',
  mensaje: `class ${llega.replace(/^(?=String|Integer)/u, 'java.lang.')} cannot be cast to class ${espera.replace(/^(?=String|Integer|Comparable)/u, 'java.lang.')}`,
  donde,
});

const argumentoDe = (estado: Estado): Valor | null => {
  const linea = lineaPendiente(estado);
  return linea === undefined || linea.metodo === 'dame' ? null : linea.argumento;
};

function cruzar(estado: Estado, { llamada, por }: EnFase<'convierte'>): Paso {
  const valor = argumentoDe(estado);
  const [espera] = por.conversiones.flatMap((una) => una ?? []);
  const llega = valor === null ? '' : claseDe(valor);
  const sirve = espera === undefined || esUn(estado, valor, espera);
  const { clase, descriptor } = por.llama;
  return {
    estado: sirve
      ? { ...estado, enMarcha: { llamada, fase: 'ejecuta', clase, descriptor } }
      : terminar(estado, noEncaja(llega, espera, 'puente')),
    sucesos: [
      {
        tipo: 'convierte',
        espera: espera ?? 'Object',
        llega,
        sirve,
        metodo: metodoDelDescriptor(por.nombre, descriptor),
        piezas: [lineaActual(estado)],
      },
    ],
  };
}

function guardar(estado: Estado, clase: string, metodo: string, valor: Valor): Paso {
  const { cuenta: nombre, promete } = programaDe(estado.configuracion.programa);
  const sube = nombre !== null && clase !== 'Buzon';
  const cuenta = estado.cuenta + (sube ? VALORES[valor].cuenta : 0);
  const despues = terminar({ ...estado, dentro: valor, cuenta }, { acaba: 'bien', ejecuta: clase, da: null });
  return {
    estado: despues,
    sucesos: [
      {
        tipo: 'guarda',
        clase,
        metodo,
        valor: VALORES[valor].escrito,
        cuenta: nombre === null ? null : { nombre, vale: cuenta, sube },
        prometia: valor === promete ? null : claseDe(promete),
        piezas: lasQueCambian(estado, despues, [lineaActual(estado), 'objeto/dentro', 'objeto/cuenta']),
      },
    ],
  };
}

function ejecutar(estado: Estado, { llamada, clase, descriptor }: EnFase<'ejecuta'>): Paso {
  const metodo = metodoDelDescriptor(llamada.metodo, descriptor);
  const argumento = argumentoDe(estado);
  if (llamada.metodo === 'echa' && argumento !== null) return guardar(estado, clase, metodo, argumento);
  // Las dos cajas guardan un 42: compararlas da cero.
  const valor = llamada.metodo === 'dame' ? escribirValor(estado.dentro) : '0';
  const { alVolver } = llamada;
  return {
    estado:
      alVolver === null
        ? terminar(estado, { acaba: 'bien', ejecuta: clase, da: valor })
        : { ...estado, enMarcha: { llamada, fase: 'comprueba', clase } },
    sucesos: [
      {
        tipo: 'devuelve',
        compara: llamada.metodo === 'compareTo',
        metodo,
        valor,
        queda: alVolver !== null,
        piezas: [lineaActual(estado)],
      },
    ],
  };
}

const escribirValor = (valor: Valor | null): string => (valor === null ? 'null' : VALORES[valor].escrito);

function comprobar(estado: Estado, { llamada, clase }: EnFase<'comprueba'>): Paso {
  const espera = llamada.alVolver ?? 'Object';
  const { dentro } = estado;
  const llega = dentro === null ? null : claseDe(dentro);
  const valor = escribirValor(dentro);
  const sirve = esUn(estado, dentro, espera);
  return {
    estado: terminar(
      estado,
      sirve ? { acaba: 'bien', ejecuta: clase, da: valor } : noEncaja(llega ?? 'null', espera, 'linea'),
    ),
    sucesos: [{ tipo: 'comprueba', espera, llega, valor, sirve, piezas: [lineaActual(estado)] }],
  };
}

function seguirLinea(estado: Estado, enMarcha: EnMarcha): Paso {
  switch (enMarcha.fase) {
    case 'busca':
      return encontrar(estado, enMarcha);
    case 'convierte':
      return cruzar(estado, enMarcha);
    case 'ejecuta':
      return ejecutar(estado, enMarcha);
    case 'comprueba':
      return comprobar(estado, enMarcha);
  }
}

function dar(estado: Estado): Paso {
  const paso = pasoPendiente(estado);
  if (paso !== undefined) return compilarMetodo(estado, paso);
  if (estado.enMarcha !== null) return seguirLinea(estado, estado.enMarcha);
  const linea = lineaPendiente(estado);
  return linea === undefined ? { estado, sucesos: [{ tipo: 'acabado' }] } : empezar(estado, linea);
}

/** Da pasos hasta acabar las clases o la línea que toque. */
function darSeguido(estado: Estado): Paso {
  const compilaba = pasoPendiente(estado) !== undefined;
  const sucesos: Suceso[] = [];
  let ahora = estado;
  do {
    const paso = dar(ahora);
    ahora = paso.estado;
    sucesos.push(...paso.sucesos);
  } while (compilaba ? pasoPendiente(ahora) !== undefined : ahora.enMarcha !== null);
  return { estado: ahora, sucesos };
}

function escribir(estado: Estado, linea: Linea): Paso {
  const { configuracion } = estado;
  const compilada = compilarLinea(configuracion.programa, linea);
  if (compilada === null) return { estado, sucesos: [{ tipo: 'sin-variable' }] };
  const cuantas = configuracion.lineas.length;
  if (cuantas >= MAXIMO_DE_LINEAS) return { estado, sucesos: [{ tipo: 'lleno', maximo: MAXIMO_DE_LINEAS }] };
  const escrita = compilada.compila ? compilada.llamada.escrita : compilada.escrita;
  return {
    estado: { ...estado, configuracion: { ...configuracion, lineas: [...configuracion.lineas, linea] } },
    sucesos: [{ tipo: 'escribe', escrita, piezas: [`lineas/linea-${cuantas + 1}`] }],
  };
}

function reducir(estado: Estado, accion: Accion): Paso {
  switch (accion.tipo) {
    case 'paso':
      return dar(estado);
    case 'seguido':
      return darSeguido(estado);
    case 'escribir':
      return escribir(estado, accion.linea);
  }
}

/** Si todo método heredado, llamado con el descriptor de su padre, lleva al que lo sobrescribe. */
function llegaAlDeVerdad(estado: Estado): boolean {
  if (pasoPendiente(estado) !== undefined) return true;
  const { clases } = programaDe(estado.configuracion.programa);
  const cadena = clasesDelObjeto(estado);
  return cadena.slice(0, 1).every((propia) =>
    linajeDe(clases, propia).every(({ clase }) =>
      clase.metodos.every((heredado) => {
        const deVerdad = cadena.find(({ metodos }) =>
          metodos.some(({ nombre }) => nombre === heredado.nombre),
        );
        const hay = buscar(estado, heredado.nombre, descriptorDe(heredado, clase.variables));
        return (hay?.puente?.llama.clase ?? hay?.clase) === deVerdad?.nombre;
      }),
    ),
  );
}

const cumpleLoPrometido = ({ configuracion, dentro }: Estado): boolean =>
  dentro === null || dentro === programaDe(configuracion.programa).promete;

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'lab06/el-puente',
  iniciar,
  reducir,
  siguiente: (estado) => (haAcabado(estado) ? null : { tipo: 'paso' }),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'llamar con el tipo del padre lleva al método que lo sobrescribe',
      seCumple: llegaAlDeVerdad,
      exigible: ({ configuracion }) => configuracion.puentes,
    },
    {
      nombre: 'lo que hay guardado es del tipo que se prometió',
      seCumple: cumpleLoPrometido,
      exigible: (estado) => !estado.configuracion.lineas.some((linea) => contamina(estado, linea)),
    },
    {
      nombre: 'solo se ejecutan líneas cuando las clases están compiladas',
      seCumple: (estado) =>
        pasoPendiente(estado) === undefined || (estado.resultados.length === 0 && estado.enMarcha === null),
    },
  ],
};
