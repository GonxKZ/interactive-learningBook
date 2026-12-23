/** Lo que cuenta el servidor: qué está a punto de pasar y qué acaba de pasar. */
import type { IdPieza } from '../../../compartido/identificadores.ts';
import { escritor } from '../../../texto/numeros.ts';
import type { Narracion } from '../../nucleo/motor.ts';
import type { Hecha } from './nucleo.ts';
import { conexionDe, proximo } from './reducir.ts';
import type { AccionDeSucesos, EstadoDeSucesos, Papel, SucesoDeSucesos, Tarea } from './tipos.ts';

export const enCifras = escritor({ maximumFractionDigits: 1 });

const US_POR_MS = 1000;
/** Un tiempo del modelo, en la unidad que se lee mejor. */
export const enTiempo = (micros: number): string =>
  micros < US_POR_MS ? `${enCifras(micros)} µs` : `${enCifras(micros / US_POR_MS)} ms`;

/** «1», «1 y 14», «1, 14 y 37». */
export function enLista(cosas: readonly string[]): string {
  const ultima = cosas.at(-1) ?? '';
  return cosas.length < 2 ? ultima : `${cosas.slice(0, -1).join(', ')} y ${ultima}`;
}

export const contar = (cuantos: number, uno: string, varios: string): string =>
  `${enCifras(cuantos)} ${cuantos === 1 ? uno : varios}`;

/** Por dentro se cuenta desde cero, y en la página, desde uno. */
const alaVista = (indice: number): string => String(indice + 1);
export const laConexion = (indice: number): string => `la conexión ${alaVista(indice)}`;
const lasConexiones = (indices: readonly number[]): string =>
  indices.length === 1
    ? `de ${laConexion(indices[0] ?? 0)}`
    : `de las conexiones ${enLista(indices.map(alaVista))}`;

export const idDeConexion = (indice: number): IdPieza => `conexion-${alaVista(indice)}`;
export const idDeBuzon = (indice: number): IdPieza => `sistema-${alaVista(indice)}`;
export const idDeBufer = (indice: number): IdPieza => `bufer-${alaVista(indice)}`;
export const idDeHilo = (indice: number): IdPieza => `hilo-${alaVista(indice)}`;

/** El hilo que reparte es el primero, así que el segundo es el trabajador 1. */
export const elHilo = (hilo: number, papel: Papel): string =>
  papel === 'avisos' ? 'el hilo' : papel === 'grupo' ? `el trabajador ${hilo}` : `el hilo ${alaVista(hilo)}`;
export const ElHilo = (hilo: number, papel: Papel): string => `E${elHilo(hilo, papel).slice(1)}`;

const llegan = (bytes: number, conexion: number): string =>
  `${bytes === 1 ? 'Llega' : 'Llegan'} ${contar(bytes, 'byte', 'bytes')} a ${laConexion(conexion)}`;

function describirTarea(quien: string, tarea: Tarea | undefined): string {
  switch (tarea?.tipo) {
    case 'despertar':
      return `${quien} se pone en marcha`;
    case 'recoger':
      return `${quien} recoge lo que tiene el sistema para él`;
    case 'leer':
      return `${quien} lee ${laConexion(tarea.conexion)}`;
    case 'disco':
      return `El disco termina la lectura para ${laConexion(tarea.conexion)}`;
    case 'calcular':
      return `${quien} termina el cálculo para ${laConexion(tarea.conexion)}`;
    case 'escribir':
      return `${quien} contesta a ${laConexion(tarea.conexion)}`;
    case 'encargar':
      return `${quien} pasa ${laConexion(tarea.conexion)} al grupo de trabajo`;
    case undefined:
      return `${quien} sigue durmiendo`;
  }
}

function describirProximo(estado: EstadoDeSucesos): string {
  const suceso = proximo(estado);
  switch (suceso?.tipo) {
    case 'llegada': {
      const { conexion, bytes } = suceso.llegada;
      return llegan(bytes, conexion);
    }
    case 'disco':
      return `El disco termina la lectura para ${laConexion(suceso.conexion)}`;
    case 'hilo': {
      const hilo = estado.hilos[suceso.numero];
      return describirTarea(ElHilo(suceso.numero, hilo?.papel ?? 'avisos'), hilo?.tareas[0]);
    }
    case undefined:
      return 'No queda nada previsto';
  }
}

export function describir(accion: AccionDeSucesos, estado: EstadoDeSucesos): string {
  switch (accion.tipo) {
    case 'sigue':
      return describirProximo(estado);
    case 'cuelga':
      return `El cliente de ${laConexion(accion.conexion)} cuelga`;
    case 'habla': {
      const { enviados, completa } = conexionDe(estado, accion.conexion);
      if (enviados > 0 && completa === null) {
        return `El cliente de ${laConexion(accion.conexion)} manda lo que le faltaba`;
      }
      const que = {
        corta: 'pide algo sencillo',
        'con-disco': 'pide algo que está en el disco',
        'con-calculo': 'pide algo que hay que calcular',
        'a-medias': 'manda media petición y se calla',
      };
      return `El cliente de ${laConexion(accion.conexion)} ${que[accion.clase]}`;
    }
  }
}

function contarLlegada(suceso: Extract<SucesoDeSucesos, { tipo: 'llega' }>): Narracion {
  const { conexion, bytes, faltan, encuentra } = suceso;
  const aMedias = faltan > 0 ? ` El cliente todavía tiene que mandar ${enCifras(faltan)} más.` : '';
  const lo = `${llegan(bytes, conexion)}.`;
  const suyas = [idDeConexion(conexion), idDeBuzon(conexion)];
  switch (encuentra) {
    case 'aviso':
      return {
        texto: `${lo} El sistema los guarda y la apunta en la lista de avisos.${aMedias}`,
        piezas: [...suyas, 'lista'],
      };
    case 'ya-avisado':
      return {
        texto: `${lo} Ya estaba en la lista de avisos, y no se apunta dos veces.${aMedias}`,
        piezas: suyas,
      };
    case 'bufer':
      return {
        texto: `${lo} El sistema los deja en el búfer que el programa le había dado, y apunta que esa lectura está hecha.${aMedias}`,
        piezas: [idDeConexion(conexion), idDeBufer(conexion), 'hechas'],
      };
    case 'sin-bufer':
      return {
        texto: `${lo} El sistema no tiene encargada ninguna lectura de esa conexión, así que se quedan en su búfer.${aMedias}`,
        piezas: suyas,
      };
    case 'su-hilo':
      return {
        texto: `${lo} Era lo que esperaba el hilo que la atiende.${aMedias}`,
        piezas: suyas,
      };
    case 'su-hilo-ocupado':
      return { texto: `${lo} Su hilo está con otra cosa y los leerá después.${aMedias}`, piezas: suyas };
    case 'nadie':
      return {
        texto: `${lo} Ningún hilo atiende todavía esa conexión: se quedan esperando en el sistema.${aMedias}`,
        piezas: suyas,
      };
  }
}

/** «2 lecturas y 1 respuesta enviada». */
export function contarHechas(hechas: readonly Hecha[]): string {
  const cuantas = (que: Hecha['que']): number => hechas.filter((una) => una.que === que).length;
  const grupos = [
    { hay: cuantas('lectura'), uno: 'lectura', varios: 'lecturas' },
    { hay: cuantas('disco'), uno: 'lectura de disco', varios: 'lecturas de disco' },
    { hay: cuantas('respuesta'), uno: 'respuesta enviada', varios: 'respuestas enviadas' },
  ];
  return enLista(grupos.filter(({ hay }) => hay > 0).map(({ hay, uno, varios }) => contar(hay, uno, varios)));
}

/** La cola de lo hecho, si se la ve cambiar. */
const laCola = ({ colaIgual }: { readonly colaIgual: boolean }): readonly IdPieza[] =>
  colaIgual ? [] : ['hechas'];

function contarRecogida(
  suceso: Extract<SucesoDeSucesos, { tipo: 'recoge-avisos' | 'recoge-hechas' }>,
): Narracion {
  const quien = ElHilo(suceso.hilo, suceso.papel);
  const suyo = idDeHilo(suceso.hilo);
  if (suceso.tipo === 'recoge-hechas') {
    const como = suceso.sinLlamar
      ? 'mira la cola, sin llamar al sistema, y encuentra'
      : 'llama al sistema y recoge';
    return {
      texto: `${quien} ${como} ${contarHechas(suceso.hechas)}.`,
      // El hilo puede quedarse recogiendo otra vez: lo que cambia es la cola y las conexiones de las lecturas.
      piezas: [
        ...laCola(suceso),
        ...suceso.hechas.filter(({ que }) => que !== 'disco').map(({ conexion }) => idDeConexion(conexion)),
      ],
    };
  }
  const { avisos, quedan } = suceso;
  const resto =
    quedan === 0
      ? ''
      : ` ${quedan === 1 ? 'Queda' : 'Quedan'} ${contar(quedan, 'conexión', 'conexiones')} para la próxima vez.`;
  return {
    texto: `${quien} pregunta y recoge ${contar(avisos.length, 'aviso', 'avisos')}, ${lasConexiones(avisos)}.${resto}`,
    // Con el aviso repetido, los que recoge vuelven a la lista, que se queda como estaba.
    piezas: suceso.vuelven ? [suyo] : [suyo, 'lista'],
  };
}

function contarLectura(suceso: Extract<SucesoDeSucesos, { tipo: 'lee' | 'ya-estaba' }>): Narracion {
  const { hilo, papel, conexion, bytes, faltan } = suceso;
  const cuantos = contar(bytes, 'byte', 'bytes');
  if (suceso.tipo === 'ya-estaba') {
    const son = bytes === 1 ? 'está su byte' : `están sus ${cuantos}`;
    const queda = faltan === 0 ? 'la petición entera' : `y a la petición le faltan ${enCifras(faltan)}`;
    return {
      texto: `En el búfer de ${laConexion(conexion)} ya ${son}, ${queda}.`,
      piezas: [idDeConexion(conexion)],
    };
  }
  const queda = faltan === 0 ? ' La petición está entera.' : ` A la petición le faltan ${enCifras(faltan)}.`;
  const dentro =
    suceso.quedan === 0
      ? ''
      : ` En el búfer no cabía más, y ${suceso.quedan === 1 ? 'queda' : 'quedan'} ${enCifras(suceso.quedan)} en el sistema.`;
  return {
    texto: `${ElHilo(hilo, papel)} lee ${cuantos} de ${laConexion(conexion)}.${dentro}${dentro === '' ? queda : ''}`,
    piezas: [idDeConexion(conexion), idDeBuzon(conexion), idDeBufer(conexion)],
  };
}

function contarLecturaEnElActo(suceso: Extract<SucesoDeSucesos, { tipo: 'lee-en-el-acto' }>): Narracion {
  const { conexion, bytes, quedan } = suceso;
  const pide = `El programa pide otra lectura de ${laConexion(conexion)}`;
  if (bytes === 0) {
    return {
      texto: `${pide}, y el sistema le contesta en el acto que el cliente ha colgado.`,
      piezas: laCola(suceso),
    };
  }
  const resto =
    quedan === 0
      ? ''
      : ` En el búfer no cabía más, y ${quedan === 1 ? 'queda' : 'quedan'} ${enCifras(quedan)} en el sistema.`;
  return {
    texto: `${pide}. Ya había ${contar(bytes, 'byte', 'bytes')} esperando, y el sistema ${bytes === 1 ? 'lo' : 'los'} pasa a su búfer en el acto.${resto}`,
    piezas: [...laCola(suceso), idDeBuzon(conexion), idDeBufer(conexion)],
  };
}

function contarSueno(suceso: Extract<SucesoDeSucesos, { tipo: 'se-duerme' }>): Narracion {
  const { hilo, papel, espera, conexion } = suceso;
  const quien = ElHilo(hilo, papel);
  const piezas = [idDeHilo(hilo)];
  switch (espera) {
    case 'cliente':
      return {
        texto: `${quien} se duerme hasta que diga algo el cliente de ${laConexion(conexion ?? 0)}.`,
        piezas,
      };
    case 'avisos':
      return { texto: `${quien} no tiene nada que hacer y se duerme hasta que el sistema lo avise.`, piezas };
    case 'encargos':
      return { texto: `${quien} se duerme hasta que haya otro encargo.`, piezas };
    case 'disco':
      return { texto: `${quien} se duerme hasta que conteste el disco.`, piezas };
  }
}

export function narrar(suceso: SucesoDeSucesos): Narracion {
  switch (suceso.tipo) {
    case 'llega':
      return contarLlegada(suceso);
    case 'cuelga':
      return {
        texto: `El cliente de ${laConexion(suceso.conexion)} cuelga. Para el sistema es una novedad como otra cualquiera.`,
        piezas: [idDeConexion(suceso.conexion), idDeBuzon(suceso.conexion)],
      };
    case 'despierta': {
      const { hilo, papel, dormido } = suceso;
      return {
        texto: `${ElHilo(hilo, papel)} se pone en marcha. Llevaba dormido ${enTiempo(dormido)}.`,
        piezas: [idDeHilo(hilo)],
      };
    }
    case 'sin-nucleo': {
      const { hilo, papel, delante } = suceso;
      const cola = delante === 0 ? '' : `, con ${enCifras(delante)} delante`;
      return {
        texto: `${ElHilo(hilo, papel)} ya tiene qué hacer, pero todos los núcleos están ocupados: espera turno${cola}.`,
        piezas: [idDeHilo(hilo)],
      };
    }
    case 'recoge-avisos':
    case 'recoge-hechas':
      return contarRecogida(suceso);
    case 'lee':
    case 'ya-estaba':
      return contarLectura(suceso);
    case 'lee-en-el-acto':
      return contarLecturaEnElActo(suceso);
    case 'nada-que-leer':
      return {
        texto: `${ElHilo(suceso.hilo, suceso.papel)} intenta leer ${laConexion(suceso.conexion)} y no hay nada.`,
        piezas: [idDeHilo(suceso.hilo)],
      };
    case 'va-al-disco': {
      const { hilo, papel, conexion, tarda } = suceso;
      const mientras = papel === 'avisos' ? ' Mientras duerme, nadie atiende a los demás.' : '';
      return {
        texto: `${ElHilo(hilo, papel)} necesita algo del disco para ${laConexion(conexion)} y se duerme hasta tenerlo, dentro de ${enTiempo(tarda)}.${mientras}`,
        piezas: [idDeHilo(hilo)],
      };
    }
    case 'pide-al-disco':
      return {
        texto: `El programa le pide al sistema la lectura de disco que necesita ${laConexion(suceso.conexion)}. Tardará ${enTiempo(suceso.tarda)}, y nadie se para a esperarla.`,
        // La petición entra y sale de la cola en el mismo paso: lo que se ve cambiar es la conexión.
        piezas: [idDeConexion(suceso.conexion)],
      };
    case 'trae-el-disco':
      return {
        texto: `El disco termina la lectura para ${laConexion(suceso.conexion)}.`,
        piezas: [suceso.hilo === null ? 'hechas' : idDeHilo(suceso.hilo)],
      };
    case 'empieza-a-calcular': {
      const { hilo, papel, conexion, tarda } = suceso;
      const mientras = papel === 'avisos' ? ' Mientras tanto, nadie atiende a los demás.' : '';
      return {
        texto: `${ElHilo(hilo, papel)} se pone a calcular la respuesta para ${laConexion(conexion)}. Tardará ${enTiempo(tarda)}.${mientras}`,
        piezas: [idDeHilo(hilo)],
      };
    }
    case 'calculado':
      return {
        texto: `${ElHilo(suceso.hilo, suceso.papel)} termina el cálculo para ${laConexion(suceso.conexion)}.`,
        piezas: [idDeHilo(suceso.hilo)],
      };
    case 'encarga': {
      const { hilo, papel, conexion, delante } = suceso;
      const cola = delante === 0 ? '' : `, con ${enCifras(delante)} delante`;
      return {
        texto: `${ElHilo(hilo, papel)} deja ${laConexion(conexion)} en la cola del grupo de trabajo${cola}, y vuelve a lo suyo.`,
        piezas: [idDeHilo(hilo), 'encargos'],
      };
    }
    case 'coge':
      return {
        texto: `${ElHilo(suceso.hilo, suceso.papel)} coge el encargo de ${laConexion(suceso.conexion)}.`,
        piezas: [idDeHilo(suceso.hilo), 'encargos'],
      };
    case 'contesta': {
      const { hilo, papel, conexion, tardo, yaEnviada } = suceso;
      return {
        texto: yaEnviada
          ? `El cliente de ${laConexion(conexion)} tiene su respuesta a los ${enTiempo(tardo)}.`
          : `${ElHilo(hilo, papel)} contesta a ${laConexion(conexion)}. El cliente ha esperado ${enTiempo(tardo)}.`,
        piezas: yaEnviada ? [idDeConexion(conexion)] : [idDeHilo(hilo), idDeConexion(conexion)],
      };
    }
    case 'se-despide':
      return {
        texto: `${ElHilo(suceso.hilo, suceso.papel)} se entera de que el cliente de ${laConexion(suceso.conexion)} ha colgado, y la cierra.`,
        piezas: [idDeConexion(suceso.conexion)],
      };
    case 'se-duerme':
      return contarSueno(suceso);
    case 'acaba':
      return {
        texto: `${ElHilo(suceso.hilo, suceso.papel)} ya no tiene a quién atender y termina.`,
        piezas: [idDeHilo(suceso.hilo)],
      };
    case 'no-procede':
      return { texto: suceso.porque };
  }
}
