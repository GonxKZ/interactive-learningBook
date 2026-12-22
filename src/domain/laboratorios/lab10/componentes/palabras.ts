/** Lo que se dice de cada orden y de cada suceso de la mesa de los componentes. */
import type { Narracion } from '../../nucleo/motor.ts';
import { cifra, contar, enumerar, tamano } from '../comun/texto.ts';
import type { Componente } from './componentes.ts';
import type { Accion, Cuenta, Estado, Orden, Suceso } from './estado.ts';
import { queToca } from './guion.ts';

/** Con su artículo, como se nombran dentro de una frase. */
export const EL: Readonly<Record<Componente, string>> = {
  posicion: 'la posición',
  velocidad: 'la velocidad',
  vida: 'la vida',
  dibujo: 'el dibujo',
  veneno: 'el veneno',
};

/** «de la vida» o «del dibujo». */
export const deEl = (componente: Componente): string => `de ${EL[componente]}`.replace(/^de el /u, 'del ');

export const ROTULO: Readonly<Record<Componente, string>> = {
  posicion: 'Posición',
  velocidad: 'Velocidad',
  vida: 'Vida',
  dibujo: 'Dibujo',
  veneno: 'Veneno',
};

export const conArticulo = (cuales: readonly Componente[]): string => enumerar(cuales.map((uno) => EL[uno]));

/** «posición + vida»: el nombre de una tabla es lo que tienen sus entidades. */
export const combinacion = (componentes: readonly Componente[]): string =>
  componentes.length === 0 ? 'sin nada' : componentes.map((uno) => ROTULO[uno].toLowerCase()).join(' + ');

const quien = (indice: number): string => `la entidad ${cifra(indice)}`;
const tabla = (cual: number): string => `la tabla ${cifra(cual)}`;

/** En la memoria, un apunte es un número con una parte o con dos. */
export const conGeneracion = (indice: number, generacion: number | null): string =>
  generacion === null ? `índice ${cifra(indice)}` : `${cifra(indice)} · generación ${cifra(generacion)}`;

function describirOrden(orden: Orden): string {
  switch (orden.tipo) {
    case 'poner':
      return `Poner ${EL[orden.componente]} a ${quien(orden.indice)}`;
    case 'quitar':
      return `Quitar ${EL[orden.componente]} a ${quien(orden.indice)}`;
    case 'crear':
      return `Crear una entidad con ${orden.componentes.length === 0 ? 'nada' : conArticulo(orden.componentes)}`;
    case 'destruir':
      return `Destruir ${quien(orden.indice)}`;
    case 'rafaga':
      return `Poner o quitar ${contar(orden.cambios, 'veneno', 'venenos')} al azar`;
    case 'consultar':
      return 'Pasar a la siguiente entidad de la consulta';
    case 'apuntar':
      return `Guardarse quién es ${quien(orden.indice)}`;
    case 'usar':
      return `Buscar a la del apunte ${cifra(orden.apunte + 1)}`;
  }
}

export function describir(accion: Accion, estado: Estado): string {
  const orden = accion.tipo === 'seguir' ? queToca(estado) : accion;
  return orden === null ? 'El guion se ha acabado' : describirOrden(orden);
}

const NO_PROCEDE = {
  'ya-lo-tiene': (indice: number, que: string) => `${quien(indice)} ya tiene ${que}`,
  'no-lo-tiene': (indice: number, que: string) => `${quien(indice)} no tiene ${que}`,
  'no-existe': (indice: number) => `no hay nadie con el índice ${cifra(indice)}`,
  'no-cabe': () => 'no cabe nadie más en esta mesa',
} as const;

const gastado = ({ copias, bytes, lineas }: Cuenta): string =>
  `${contar(copias, 'copia', 'copias')} (${tamano(bytes)}) en ${contar(lineas, 'línea', 'líneas')}`;

const quedan = (cuantas: number): string => {
  if (cuantas === 0) return 'no queda ninguna';
  return cuantas === 1 ? 'queda una' : `quedan ${cifra(cuantas)}`;
};

function narrarUso({ indice, suya, ahora, destino, bits }: Extract<Suceso, { tipo: 'usado' }>): string {
  switch (destino) {
    case 'la-suya':
      return `En el índice ${cifra(indice)} sigue la misma entidad. El apunte vale.`;
    case 'nadie':
      return ahora === null
        ? `En el índice ${cifra(indice)} ya no hay nadie. El apunte no lleva a ningún sitio, y el programa lo sabe.`
        : `En el índice ${cifra(indice)} hay otra: el apunte es de la generación ${cifra(suya)} y la de ahora es la ${cifra(ahora)}. El programa ve que no coinciden y no la toca.`;
    case 'otra':
      return bits === 0
        ? `El índice ${cifra(indice)} se ha reciclado y lo ocupa otra entidad. Sin generación no hay manera de notarlo, y el programa le hace a esta lo que iba para la primera.`
        : `El índice ${cifra(indice)} se ha reciclado tantas veces que la generación ha dado la vuelta: vuelve a ser la ${cifra(suya)}. El programa cree que es la misma, y es otra.`;
  }
}

function narrarTablaNueva({
  tabla: cual,
  componentes,
  encaja,
}: Extract<Suceso, { tipo: 'tabla-nueva' }>): string {
  const con =
    componentes.length === 0 ? 'ninguna entidad sin nada' : `ninguna con solo ${conArticulo(componentes)}`;
  const consulta = encaja ? 'le sirve, y la añade a su lista' : 'no le sirve';
  return `Hasta ahora no había ${con}: se crea ${tabla(cual)}. La consulta guardada la mira y ${consulta}.`;
}

function narrarMudanza({
  indice,
  desde,
  hacia,
  fila,
  equipaje,
}: Extract<Suceso, { tipo: 'mudanza' }>): string {
  if (desde === null) return `En las tablas, ${quien(indice)} es la fila ${cifra(fila)} de ${tabla(hacia)}.`;
  const lleva =
    equipaje === 0
      ? 'No tenía nada más que llevarse.'
      : `Con ella va todo lo que ya tenía: ${contar(equipaje, 'byte', 'bytes')}.`;
  return `En las tablas, ${quien(indice)} se muda de ${tabla(desde)} a la fila ${cifra(fila)} de ${tabla(hacia)}. ${lleva}`;
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'acabado':
      return { texto: 'El guion se ha acabado. Lo que venga ahora lo decides tú.' };
    case 'orden':
      return {
        texto:
          suceso.orden === 'poner'
            ? `A ${quien(suceso.indice)} se le pone ${EL[suceso.componente]}.`
            : `A ${quien(suceso.indice)} se le quita ${EL[suceso.componente]}.`,
        piezas: [`entidad-${suceso.indice}`],
      };
    case 'no-procede': {
      const { motivo, indice, componente } = suceso;
      const que = componente === null ? 'eso' : EL[componente];
      return { texto: `No se puede: ${NO_PROCEDE[motivo](indice, que)}.` };
    }
    case 'puesto':
      return {
        texto: `En los conjuntos, ${EL[suceso.componente]} se escribe al final del suyo, en el lugar ${cifra(suceso.lugar)}. No se mueve nada más.`,
        piezas: [`dispersos/${suceso.componente}`],
      };
    case 'quitado': {
      const { componente, lugar, tapa, bytes } = suceso;
      return {
        texto:
          tapa === null
            ? `En el conjunto ${deEl(componente)} era la última. Basta con acortarlo.`
            : `En el conjunto ${deEl(componente)} queda un hueco en el lugar ${cifra(lugar)}. Lo tapa la última, ${quien(tapa)}, y se copian ${contar(bytes, 'byte', 'bytes')}.`,
        piezas: [`dispersos/${componente}`],
      };
    }
    case 'en-el-grupo': {
      const { entra, indice, cuantas, bytes } = suceso;
      const lleva = bytes === 0 ? 'ya estaba en su sitio' : `se copian ${contar(bytes, 'byte', 'bytes')}`;
      return {
        texto: entra
          ? `Con esto ${quien(indice)} tiene todo lo del grupo. Pasa delante en cada conjunto, y ${lleva}. ${cuantas === 1 ? 'Es la primera' : `Ya son ${cifra(cuantas)}`}.`
          : `La entidad ${cifra(indice)} deja de tenerlo todo y sale del grupo: se cambia por la última que está dentro, y ${lleva}. Dentro ${quedan(cuantas)}.`,
        piezas: ['grupo'],
      };
    }
    case 'tabla-nueva':
      return { texto: narrarTablaNueva(suceso), piezas: [`tabla-${suceso.tabla}`] };
    case 'mudanza':
      return { texto: narrarMudanza(suceso), piezas: [`tabla-${suceso.hacia}`] };
    case 'hueco': {
      const { tabla: cual, fila, tapa, bytes } = suceso;
      return {
        texto: `En ${tabla(cual)} queda libre la fila ${cifra(fila)}. La tapa la última, ${quien(tapa)}, y se copian otros ${contar(bytes, 'byte', 'bytes')}.`,
        piezas: [`tabla-${cual}`],
      };
    }
    case 'nace': {
      const { indice, generacion, reciclada } = suceso;
      const cual = generacion === null ? '' : ` Es la generación ${cifra(generacion)} de ese índice.`;
      return {
        texto: `Nace una entidad en el índice ${cifra(indice)}, que ${reciclada ? `estaba libre.${cual}` : 'no había usado nadie.'}`,
        piezas: [`entidad-${indice}`],
      };
    }
    case 'muere': {
      const { indice, generacion } = suceso;
      const luego =
        generacion === null ? '' : `, y quien lo ocupe después será de la generación ${cifra(generacion)}`;
      return {
        texto: `Se destruye ${quien(indice)}. Su índice queda libre${luego}.`,
        piezas: ['entidades'],
      };
    }
    case 'rafaga':
      return {
        texto:
          suceso.cambios === 0
            ? 'No queda ninguna entidad a la que cambiarle nada.'
            : `${contar(suceso.cambios, 'cambio', 'cambios')}. Los conjuntos: ${gastado(suceso.dispersos)}. Las tablas: ${gastado(suceso.tablas)}.`,
        piezas: ['dispersos', 'tablas'],
      };
    case 'parada': {
      const { indice, encaja, preguntas, falta, conGrupo } = suceso;
      if (conGrupo) {
        return {
          texto: `En los conjuntos, ${quien(indice)} está en el grupo: lo tiene todo y no hay que preguntar nada.`,
          piezas: ['consulta'],
        };
      }
      const preguntado =
        preguntas.length === 0
          ? 'no hay más conjuntos a los que preguntar'
          : `se pregunta por ${conArticulo(preguntas)}`;
      return {
        texto: `En los conjuntos, ${quien(indice)}: ${preguntado}. ${encaja ? 'Lo tiene todo.' : `No tiene ${EL[falta ?? 'posicion']}, y se sigue con otra.`}`,
        piezas: ['consulta'],
      };
    }
    case 'parada-en-tabla':
      return {
        texto: `En las tablas, ${quien(suceso.indice)} es la fila ${cifra(suceso.fila)} de ${tabla(suceso.tabla)}. Todas las de esa tabla lo tienen todo.`,
        piezas: ['consulta'],
      };
    case 'consulta-acabada':
      return {
        texto: `La consulta ha encontrado ${contar(suceso.encontradas, 'entidad', 'entidades')}. Los conjuntos han leído ${contar(suceso.dispersos, 'línea', 'líneas')} y las tablas, ${cifra(suceso.tablas)}.`,
        piezas: ['consulta'],
      };
    case 'apuntada':
      return {
        texto: `Alguien se guarda un apunte: ${conGeneracion(suceso.indice, suceso.generacion)}.`,
        piezas: ['apuntes'],
      };
    case 'usado':
      return { texto: narrarUso(suceso), piezas: ['apuntes'] };
  }
}
