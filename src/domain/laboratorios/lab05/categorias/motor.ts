/** El motor de la mesa: reparte cada acción a la actividad que está en marcha y cuenta lo que ha pasado. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Ejecucion, Suceso as SucesoDePrograma } from '../comun/programa.ts';
import { clasificando, estudiarExpresion, ligadurasDe } from './clasificar.ts';
import { ejecucionDe, ejecutando, instanteEn } from './ejecutar.ts';
import type { Accion, Configuracion, Estado, Maquina, Suceso } from './modelo.ts';

/** Ejecuta `usar` con la máquina que corresponde al estado, sin perder el tipo de ninguno de los dos. */
function conSuMaquina<Resultado>(
  estado: Estado,
  usar: <E extends Estado>(maquina: Maquina<E>, estado: E) => Resultado,
): Resultado {
  return estado.actividad === 'clasificar' ? usar(clasificando, estado) : usar(ejecutando, estado);
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  return conSuMaquina<Transicion<Estado, Suceso>>(estado, (maquina, suyo) => {
    const aplicada = maquina.aplicar(suyo, accion);
    if (!aplicada.procede)
      return { estado, sucesos: [{ clase: 'rechazo', texto: aplicada.texto, piezas: [] }] };
    const cambiadas = [...new Set(aplicada.tocadas)].filter((id: IdPieza) =>
      haCambiado(maquina.examinar(suyo, id), maquina.examinar(aplicada.estado, id)),
    );
    return {
      estado: aplicada.estado,
      sucesos: [{ clase: 'hecho', texto: aplicada.texto, piezas: cambiadas }],
    };
  });
}

const sinRepetir = (lista: readonly unknown[]): boolean => new Set(lista).size === lista.length;

/**
 * ¿Se queda la historia a medias? Si se usa un objeto muerto o una cuenta desborda, la norma no dice cómo sigue el
 * programa, y si hay algo que la mesa no sabe ejecutar, se para ahí.
 */
const seCorta = ({ sucesos, fallo }: Ejecucion): boolean =>
  fallo !== null || ['indefinido', 'desborda'].includes(sucesos.at(-1)?.clase ?? '');

/** ¿Hay alguna referencia ligada a un temporal al que ninguna le alarga la vida? */
function dejaColgando(sucesos: readonly SucesoDePrograma[]): boolean {
  const temporales = new Set(
    sucesos.flatMap((uno) =>
      uno.clase === 'nace' && uno.objeto.clase === 'temporal' ? [uno.objeto.numero] : [],
    ),
  );
  const ligaduras = sucesos.flatMap((uno) => (uno.clase === 'liga' ? [uno] : []));
  return ligaduras.some(
    ({ objeto }) =>
      temporales.has(objeto) && !ligaduras.some((otra) => otra.objeto === objeto && otra.alarga),
  );
}

export const motorDeCategorias: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'lab05/categorias',
  iniciar: (configuracion) =>
    configuracion.actividad === 'clasificar'
      ? { ...configuracion, juzgados: [], probadas: [] }
      : { ...configuracion, hechos: 0 },
  reducir,
  siguiente: (estado) => conSuMaquina(estado, (maquina, suyo) => maquina.siguiente(suyo)),
  describir: (accion, estado) => conSuMaquina(estado, (maquina, suyo) => maquina.describir(accion, suyo)),
  narrar: ({ texto, piezas }) => (piezas.length === 0 ? { texto } : { texto, piezas }),
  piezas: (estado) => conSuMaquina(estado, (maquina, suyo) => maquina.piezas(suyo)),
  examinar: (estado, id) => conSuMaquina(estado, (maquina, suyo) => maquina.examinar(suyo, id)),
  invariantes: [
    {
      nombre: 'nada se clasifica antes que lo que lleva dentro',
      seCumple: (estado) => {
        if (estado.actividad !== 'clasificar') return true;
        const { padres, juicios } = estudiarExpresion(estado.cabecera, estado.expresion);
        return (
          sinRepetir(estado.juzgados) &&
          estado.juzgados.every((id, posicion) =>
            [...juicios.keys()].every(
              (dentro) => padres.get(dentro) !== id || estado.juzgados.indexOf(dentro) < posicion,
            ),
          )
        );
      },
    },
    {
      nombre: 'una referencia sin `const` y con un solo `&` nunca se liga a un rvalue',
      seCumple: (estado) => {
        if (estado.actividad !== 'clasificar') return true;
        const estudio = estudiarExpresion(estado.cabecera, estado.expresion);
        const [primera] = ligadurasDe(estudio);
        const juicio = estudio.raiz === null ? undefined : estudio.juicios.get(estudio.raiz.id);
        return primera === undefined || primera.conversion === null || juicio?.categoria === 'lvalue';
      },
    },
    {
      nombre: 'cada objeto nace una vez, y nadie muere sin haber nacido ni muere dos veces',
      seCumple: (estado) => {
        if (estado.actividad !== 'ejecutar') return true;
        const sucesos = ejecucionDe(estado).sucesos.slice(0, estado.hechos);
        const nacen = sucesos.flatMap((suceso) => (suceso.clase === 'nace' ? [suceso.objeto.numero] : []));
        const mueren = sucesos.flatMap((suceso) => (suceso.clase === 'muere' ? [suceso.objeto] : []));
        return sinRepetir(nacen) && sinRepetir(mueren) && mueren.every((numero) => nacen.includes(numero));
      },
    },
    {
      nombre: 'un objeto `const` nunca se vacía',
      seCumple: (estado) => {
        if (estado.actividad !== 'ejecutar') return true;
        const { objetos } = instanteEn(ejecucionDe(estado), estado.hechos);
        return [...objetos.values()].every(({ objeto, vaciado }) => !objeto.constante || !vaciado);
      },
    },
    {
      nombre: 'cuando el programa acaba no queda ningún objeto vivo',
      seCumple: (estado) => {
        if (estado.actividad !== 'ejecutar') return true;
        const ejecucion = ejecucionDe(estado);
        if (estado.hechos < ejecucion.sucesos.length || seCorta(ejecucion)) return true;
        const { objetos } = instanteEn(ejecucion, estado.hechos);
        return [...objetos.values()].every(({ vive }) => !vive);
      },
    },
    {
      nombre: 'todo objeto que se usa sigue vivo',
      // Solo una referencia ligada a un temporal que no vive por ella puede llevar a un objeto muerto.
      exigible: (estado) => estado.actividad !== 'ejecutar' || !dejaColgando(ejecucionDe(estado).sucesos),
      seCumple: (estado) =>
        estado.actividad !== 'ejecutar' ||
        !ejecucionDe(estado)
          .sucesos.slice(0, estado.hechos)
          .some(({ clase }) => clase === 'indefinido'),
    },
  ],
};
