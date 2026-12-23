/** Cómo se cuenta lo que pasa en la mesa `cerrojos`. */
import type { Narracion } from '../../nucleo/motor.ts';
import { escribirLinea } from './programa.ts';
import type {
  Accion,
  Escritura,
  Esperando,
  Estado,
  Freno,
  LecturaPropia,
  Memoria,
  Meta,
  Motivo,
  Suceso,
} from './tipos.ts';
import { frenoDe, lineaDe } from './maquina.ts';

export const conMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

/** «1», «1 y 2», «1, 2 y 3». */
export function enumerar(partes: readonly string[]): string {
  const ultima = partes.at(-1) ?? '';
  return partes.length < 2 ? ultima : `${partes.slice(0, -1).join(', ')} y ${ultima}`;
}

/** «el hilo 1», «los hilos 1 y 3». */
export const losHilos = (hilos: readonly number[]): string =>
  hilos.length === 1 ? `el hilo ${hilos[0]}` : `los hilos ${enumerar(hilos.map(String))}`;

/** «1 paso», «3 pasos». */
export const cuantos = (cantidad: number, uno: string, varios: string): string =>
  `${cantidad} ${cantidad === 1 ? uno : varios}`;

/** `quiere[2]` se señala como `lugar-quiere-2`. */
export const idDeLugar = (lugar: string): string =>
  `lugar-${lugar.replace(/\[(\d+)\]/u, '-$1').toLowerCase()}`;
export const idDeCerrojo = (cerrojo: string): string => `cerrojo-${cerrojo}`;
const idDeHilo = (hilo: number): string => `hilo-${hilo}`;
const idDeBufer = (hilo: number): string => `${idDeHilo(hilo)}/bufer`;

/** «1 en `turno`»: lo que lee un hilo en cada vuelta de su bucle. */
export const contarLecturas = (lecturas: readonly Escritura[]): string =>
  enumerar(lecturas.map(({ lugar, valor }) => `${valor} en \`${lugar}\``));

const ESPERA_A: Readonly<Record<Freno['tipo'], (freno: Freno) => string>> = {
  terminado: () => 'ya ha acabado',
  girando: (freno) =>
    freno.tipo === 'girando' ? `da vueltas leyendo ${contarLecturas(freno.lecturas)}` : '',
  dormido: (freno) => (freno.tipo === 'dormido' ? `duerme en \`${freno.en}\`` : ''),
  'cerrojo-ocupado': (freno) =>
    freno.tipo === 'cerrojo-ocupado' ? `espera \`${freno.cerrojo}\`, que tiene el hilo ${freno.dueno}` : '',
  'bufer-lleno': (freno) =>
    freno.tipo === 'bufer-lleno'
      ? `espera a que salgan de su búfer ${cuantos(freno.quedan, 'escritura', 'escrituras')}`
      : '',
};

/** Qué frena a un hilo, dicho detrás de «el hilo 1». */
export const contarFreno = (freno: Freno): string => ESPERA_A[freno.tipo](freno);

export const NOMBRES_DE_META: Readonly<Record<Meta, string>> = {
  'dos-dentro': 'que haya dos dentro a la vez',
  atasco: 'que todos se queden esperando para siempre',
};

export const NOMBRES_DE_MEMORIA: Readonly<Record<Memoria, string>> = {
  'en-orden': 'Cada escritura llega en el acto',
  x86: 'x86-64, con un búfer de escrituras por núcleo',
};

function explicarMotivo(hilo: number, motivo: Motivo): string {
  switch (motivo.tipo) {
    case 'no-hay-hilo':
      return `No hay ningún hilo ${hilo}.`;
    case 'bufer-vacio':
      return `El hilo ${hilo} no tiene nada en su búfer.`;
    case 'ya-se-busca':
      return 'Ya se estaba buscando eso.';
    case 'no-se-busca':
      return 'Aquí se cuentan cosas y no se busca nada.';
    case 'girando':
      return `El hilo ${hilo} ${contarFreno(motivo)}. Con eso no sale del bucle, y ningún valor cambia.`;
    case 'dormido':
      return `El hilo ${hilo} ${contarFreno(motivo)}. Tiene que despertarlo otro.`;
    case 'bufer-lleno':
    case 'cerrojo-ocupado':
    case 'terminado':
      return `El hilo ${hilo} ${contarFreno(motivo)}.`;
  }
}

function contarQuienGiraba({ releen, prueban }: Esperando): string {
  const leyendo =
    releen.length === 0
      ? ''
      : ` ${conMayuscula(losHilos(releen))} ${releen.length === 1 ? 'daba' : 'daban'} vueltas leyéndola y ${releen.length === 1 ? 'tiene' : 'tienen'} que traerla otra vez.`;
  const probando =
    prueban.length === 0
      ? ''
      : ` ${conMayuscula(losHilos(prueban))} ${prueban.length === 1 ? 'daba' : 'daban'} vueltas con ella, escribiendo en cada una.`;
  return leyendo + probando;
}

const aunNoLlega = (otra: LecturaPropia | null): string =>
  otra === null ? '' : ` El hilo ${otra.hilo} ya ha escrito ${otra.valor}, pero sigue en su búfer.`;

const quienLoLee = (salvo: readonly LecturaPropia[]): string =>
  salvo.length === 0
    ? 'Ahora lo leen todos.'
    : salvo.map(({ hilo, valor }) => `El hilo ${hilo} todavía lee ${valor}, de su propio búfer.`).join(' ');

function contar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'escribe': {
      const { hilo, lugar, valor, enElBufer } = suceso;
      return enElBufer === null
        ? `El hilo ${hilo} escribe ${valor} en \`${lugar}\`.${contarQuienGiraba(suceso)}`
        : `El hilo ${hilo} escribe ${valor} en \`${lugar}\`, y se queda en su búfer. En la memoria sigue habiendo ${enElBufer}.`;
    }
    case 'lee': {
      const { hilo, lugar, valor, registro, deSuBufer } = suceso;
      const donde = deSuBufer ? ', de su propio búfer,' : '';
      return `El hilo ${hilo} lee ${valor} en \`${lugar}\`${donde} y lo guarda en \`${registro}\`.${aunNoLlega(suceso.sinLlegar)}`;
    }
    case 'sale-del-bucle': {
      const { hilo, lugar, valor, deja } = suceso;
      return deja === null
        ? `El hilo ${hilo} lee ${valor} en \`${lugar}\` y sale del bucle.${aunNoLlega(suceso.sinLlegar)}`
        : `El hilo ${hilo} encuentra ${valor} en \`${lugar}\`, deja un ${deja} en la misma operación y sale del bucle.${contarQuienGiraba(suceso)}`;
    }
    case 'cambia': {
      const { hilo, lugar, antes, despues, esperado, registro } = suceso;
      if (esperado !== null && antes !== esperado) {
        return `El hilo ${hilo} esperaba ${esperado} en \`${lugar}\` y encuentra ${antes}. No escribe nada y se guarda el ${antes} en \`${registro}\`.`;
      }
      const loQueHabia = esperado === null ? '' : ', como esperaba,';
      return `El hilo ${hilo} encuentra ${antes} en \`${lugar}\`${loQueHabia} y deja ${despues}. Lo que había va a \`${registro}\`.${contarQuienGiraba(suceso)}`;
    }
    case 'valla':
      return `El hilo ${suceso.hilo} pasa la valla con el búfer vacío.`;
    case 'entra': {
      const { hilo, con, choca } = suceso;
      if (con.length === 0) return `El hilo ${hilo} entra.`;
      const estaban = `${losHilos(con)} ${con.length === 1 ? 'seguía' : 'seguían'} dentro`;
      return choca
        ? `El hilo ${hilo} entra, y ${estaban}. Hay ${con.length + 1} a la vez.`
        : `El hilo ${hilo} entra. También ${losHilos(con)} ${con.length === 1 ? 'está' : 'están'} dentro, y no comparten nada.`;
    }
    case 'sale':
      return `El hilo ${suceso.hilo} acaba lo que hacía dentro.`;
    case 'toma':
      return suceso.alDespertar
        ? `El hilo ${suceso.hilo} vuelve a coger \`${suceso.cerrojo}\` antes de seguir.`
        : `El hilo ${suceso.hilo} coge \`${suceso.cerrojo}\`.`;
    case 'suelta':
      return `El hilo ${suceso.hilo} suelta \`${suceso.cerrojo}\`.`;
    case 'duerme': {
      const { hilo, en, porque, suelta } = suceso;
      if (porque !== null) return `\`${en}\` vale ${porque}, y el núcleo duerme al hilo ${hilo}.`;
      return suelta === null
        ? `El hilo ${hilo} se duerme en \`${en}\`.`
        : `El hilo ${hilo} suelta \`${suelta}\` y se duerme en \`${en}\`, en un solo paso.`;
    }
    case 'no-duerme':
      return `El hilo ${suceso.hilo} pide dormirse si \`${suceso.en}\` vale ${suceso.esperado}. El núcleo mira, ve ${suceso.hay} y no lo duerme.`;
    case 'avisa':
      return suceso.a === null
        ? `El hilo ${suceso.hilo} avisa en \`${suceso.en}\` y no hay nadie dormido. El aviso se pierde.`
        : `El hilo ${suceso.hilo} avisa en \`${suceso.en}\` y despierta al hilo ${suceso.a}.`;
    case 'llega':
      return `El ${suceso.valor} que el hilo ${suceso.hilo} escribió en \`${suceso.lugar}\` llega a la memoria. ${quienLoLee(suceso.salvo)}${contarQuienGiraba(suceso)}`;
    case 'termina':
      return `El hilo ${suceso.hilo} ha acabado.`;
    case 'atasco':
      return `Nadie puede seguir. ${suceso.frenos.map(({ hilo, freno }) => `El hilo ${hilo} ${contarFreno(freno)}.`).join(' ')}`;
    case 'busca':
      return suceso.meta === null
        ? 'El piloto deja de buscar y hace avanzar al hilo más atrasado.'
        : `Desde ahora el piloto va por el camino más corto a ${NOMBRES_DE_META[suceso.meta]}.`;
    case 'no-procede':
      return explicarMotivo(suceso.hilo, suceso.motivo);
  }
}

/** El lugar y los que daban vueltas con él, si se escribe un valor distinto del que había. */
const loEscrito = (
  lugar: string,
  antes: number,
  ahora: number,
  { releen, prueban }: Esperando,
): readonly string[] => (antes === ahora ? [] : [idDeLugar(lugar), ...[...releen, ...prueban].map(idDeHilo)]);

/**
 * Las piezas que cambian con un suceso. No están las que solo se leen, ni los hilos que ya estaban parados
 * cuando llega el atasco: en esas no hay nada nuevo que mirar.
 */
function piezasDe(suceso: Suceso): readonly string[] {
  switch (suceso.tipo) {
    case 'no-procede':
    case 'busca':
      return [];
    case 'atasco':
      return ['meta-atasco'];
    case 'escribe': {
      const { hilo, lugar, antes, valor, enElBufer } = suceso;
      if (enElBufer !== null) return [idDeHilo(hilo), idDeBufer(hilo)];
      return [idDeHilo(hilo), ...loEscrito(lugar, antes, valor, suceso)];
    }
    case 'llega': {
      const { hilo, lugar, antes, valor } = suceso;
      return [idDeBufer(hilo), ...loEscrito(lugar, antes, valor, suceso)];
    }
    case 'cambia': {
      const { hilo, lugar, antes, despues } = suceso;
      return [idDeHilo(hilo), ...loEscrito(lugar, antes, despues, suceso)];
    }
    case 'sale-del-bucle': {
      const { hilo, lugar, valor, deja } = suceso;
      return [idDeHilo(hilo), ...loEscrito(lugar, valor, deja ?? valor, suceso)];
    }
    case 'toma':
    case 'suelta':
      return [idDeHilo(suceso.hilo), idDeCerrojo(suceso.cerrojo)];
    case 'avisa':
      return [suceso.hilo, ...(suceso.a === null ? [] : [suceso.a])].map(idDeHilo);
    case 'duerme': {
      const { hilo, suelta } = suceso;
      return [idDeHilo(hilo), 'dormidos', ...(suelta === null ? [] : [idDeCerrojo(suelta)])];
    }
    case 'entra':
    case 'sale':
      return [idDeHilo(suceso.hilo), 'dentro'];
    case 'lee':
    case 'no-duerme':
    case 'valla':
    case 'termina':
      return [idDeHilo(suceso.hilo)];
  }
}

export function narrar(suceso: Suceso): Narracion {
  const piezas = piezasDe(suceso);
  const texto = contar(suceso);
  return piezas.length === 0 ? { texto } : { texto, piezas };
}

export function describir(accion: Accion, { algoritmo, maquina }: Estado): string {
  if (accion.tipo === 'buscar') {
    return accion.meta === null ? 'Dejar de buscar' : `Buscar ${NOMBRES_DE_META[accion.meta]}`;
  }
  const { hilo } = accion;
  if (accion.tipo === 'vaciar') {
    const [primera] = maquina.hilos[hilo - 1]?.bufer ?? [];
    return primera === undefined
      ? `Vaciar el búfer del hilo ${hilo}, que no tiene nada`
      : `Llega a la memoria \`${primera.lugar} = ${primera.valor}\`, del hilo ${hilo}`;
  }
  const freno = frenoDe(algoritmo, maquina, hilo);
  const linea = lineaDe(algoritmo, maquina, hilo);
  if (freno !== null || linea === undefined) {
    return `El hilo ${hilo} no puede seguir: ${contarFreno(freno ?? { tipo: 'terminado' })}`;
  }
  if (linea.tipo === 'dentro') return `El hilo ${hilo} acaba lo que hace dentro`;
  // El `if` de delante ya se ha cumplido.
  const { cuando: _, ...cuerpo } = linea;
  return `El hilo ${hilo} ejecuta \`${escribirLinea(cuerpo)}\``;
}
