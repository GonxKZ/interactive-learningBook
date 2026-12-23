/** Lo que contesta cada cosa que se puede señalar en la mesa de los componentes. */
import type { Cifra } from '../../../anatomia/anatomia.ts';
import type { PiezaViva } from '../../nucleo/motor.ts';
import { cifra, contar, tamano } from '../comun/texto.ts';
import { COMPONENTES } from './componentes.ts';
import type { Componente } from './componentes.ts';
import { grupoPara, lugarDe, quienLlevaLaConsulta } from './dispersos.ts';
import { vivaEn } from './entidades.ts';
import { generacionQueVe, medidasDe } from './estado.ts';
import type { Cuenta, Destino, Estado } from './estado.ts';
import { combinacion, conArticulo, conGeneracion, deEl, EL, ROTULO } from './palabras.ts';
import { recorridos, resolver } from './recorridos.ts';
import { componentesDe, sitioDe } from './tablas.ts';

const enMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

type RelacionViva = PiezaViva['relaciones'][number];

const enNumero = (nombre: string, valor: string, matiz?: string): Cifra => ({
  nombre,
  valor,
  categoria: 'ilustracion',
  ...(matiz === undefined ? {} : { matiz }),
});

const loGastado = ({ copias, bytes, lineas }: Cuenta): readonly Cifra[] => [
  enNumero('Componentes copiados', cifra(copias), 'de un sitio a otro, desde el principio'),
  enNumero('Bytes copiados', tamano(bytes)),
  enNumero('Líneas de caché', cifra(lineas), 'las distintas de cada cambio, sumadas'),
];

function dispersos({ dispersos: suyos, gasto, cambios }: Estado): PiezaViva {
  return {
    id: 'dispersos',
    padre: null,
    nombre: 'Los conjuntos dispersos',
    valor: `${contar(cambios, 'cambio', 'cambios')}, ${tamano(gasto.dispersos.bytes)} copiados`,
    explicacion:
      'Cada componente tiene su propio conjunto, como en EnTT. Ponerle algo a una entidad solo toca el conjunto de ese algo.',
    categoria: 'implementacion',
    cifras: loGastado(gasto.dispersos),
    partes: [...COMPONENTES.map((uno) => `dispersos/${uno}`), ...(suyos.grupo === null ? [] : ['grupo'])],
    relaciones: [
      { tipo: 'equivale', hacia: 'tablas', explicacion: 'Guardan lo mismo de las mismas entidades.' },
    ],
  };
}

function conjunto({ dispersos: { conjuntos }, configuracion }: Estado, cual: Componente): PiezaViva {
  const { densa, dispersa } = conjuntos[cual];
  const huecos = dispersa.length - densa.length;
  return {
    id: `dispersos/${cual}`,
    padre: 'dispersos',
    nombre: `El conjunto ${deEl(cual)}`,
    valor: contar(densa.length, 'entidad', 'entidades'),
    explicacion:
      'Dos arrays sin huecos que van a la par, las entidades y sus valores, y otro disperso con una casilla por entidad que dice en qué lugar de los primeros está.',
    categoria: 'implementacion',
    cifras: [
      enNumero('Bytes de cada valor', cifra(medidasDe(configuracion)[cual])),
      enNumero('Casillas del disperso', cifra(dispersa.length), '4 bytes cada una'),
      enNumero('Casillas vacías', cifra(huecos), 'de entidades que no lo tienen'),
    ],
    partes: densa.map((_, lugar) => `dispersos/${cual}/lugar-${lugar}`),
    relaciones: [],
  };
}

function lugar(
  { dispersos: { conjuntos, grupo } }: Estado,
  cual: Componente,
  numero: number,
): PiezaViva | null {
  const { densa, valores } = conjuntos[cual];
  const indice = densa[numero];
  const valor = valores[numero];
  if (indice === undefined || valor === undefined) return null;
  const enElGrupo = grupo?.de.includes(cual) === true && numero < grupo.cuantas;
  return {
    id: `dispersos/${cual}/lugar-${numero}`,
    padre: `dispersos/${cual}`,
    nombre: `${ROTULO[cual]}, lugar ${cifra(numero)}`,
    valor: `Entidad ${cifra(indice)}, dato ${cifra(valor)}`,
    explicacion: enElGrupo
      ? 'Está en la parte del grupo: en los demás conjuntos del grupo, el mismo lugar es de la misma entidad.'
      : 'Su sitio depende de cuándo se puso y de los huecos que ha ido tapando. En otro conjunto estará en otro lugar.',
    categoria: 'implementacion',
    partes: [],
    relaciones: [{ tipo: 'describe', hacia: `entidad-${indice}`, explicacion: 'Este valor es suyo.' }],
  };
}

function grupo({ dispersos: { grupo: suyo } }: Estado): PiezaViva | null {
  if (suyo === null) return null;
  return {
    id: 'grupo',
    padre: 'dispersos',
    nombre: 'El grupo',
    valor: contar(suyo.cuantas, 'entidad', 'entidades'),
    explicacion:
      `Es dueño de los conjuntos de ${conArticulo(suyo.de)}. Las entidades que lo tienen todo van delante y en el mismo orden en cada uno, y recorrerlas no obliga a preguntar nada. ` +
      'A cambio, cada vez que una entra o sale hay que mover cosas en todos.',
    categoria: 'implementacion',
    partes: [],
    relaciones: suyo.de.map((uno) => ({
      tipo: 'controla',
      hacia: `dispersos/${uno}`,
      explicacion: 'Decide en qué orden está. Un conjunto solo puede ser de un grupo.',
    })),
  };
}

function tablas({ tablas: { tablas: suyas }, gasto, cambios }: Estado): PiezaViva {
  const vacias = suyas.filter(({ filas }) => filas.length === 0).length;
  return {
    id: 'tablas',
    padre: null,
    nombre: 'Las tablas por combinación',
    valor: `${contar(cambios, 'cambio', 'cambios')}, ${tamano(gasto.tablas.bytes)} copiados`,
    explicacion:
      'Las entidades que tienen justo los mismos componentes están en la misma tabla, como en Flecs. Se les llama arquetipos. Cambiar de componentes es cambiar de tabla.',
    categoria: 'implementacion',
    cifras: [
      ...loGastado(gasto.tablas),
      enNumero('Tablas', cifra(suyas.length)),
      enNumero('Tablas vacías', cifra(vacias), 'se quedan por si vuelven a hacer falta'),
    ],
    partes: [...suyas.map((_, cual) => `tabla-${cual}`), 'registro'],
    relaciones: [
      { tipo: 'equivale', hacia: 'dispersos', explicacion: 'Guardan lo mismo de las mismas entidades.' },
    ],
  };
}

function tabla(
  { tablas: { tablas: suyas, consulta }, configuracion }: Estado,
  cual: number,
): PiezaViva | null {
  const suya = suyas[cual];
  if (suya === undefined) return null;
  const medidas = medidasDe(configuracion);
  const { componentes, filas } = suya;
  const encaja = consulta.encajan.includes(cual);
  return {
    id: `tabla-${cual}`,
    padre: 'tablas',
    nombre: `Tabla ${cifra(cual)}: ${combinacion(componentes)}`,
    valor: contar(filas.length, 'fila', 'filas'),
    explicacion:
      componentes.length === 0
        ? 'Para las entidades que no tienen nada. Solo guarda quiénes son.'
        : `Una columna por componente y una fila por entidad. ${encaja ? 'Está en la lista de la consulta guardada.' : 'A la consulta guardada no le sirve.'}`,
    categoria: 'implementacion',
    cifras: [
      enNumero(
        'Bytes de cada fila',
        cifra(componentes.reduce((suma, uno) => suma + medidas[uno], 0)),
        'lo que se muda con la entidad',
      ),
    ],
    partes: filas.map((_, fila) => `tabla-${cual}/fila-${fila}`),
    relaciones: [],
  };
}

function fila({ tablas: { tablas: suyas } }: Estado, cual: number, numero: number): PiezaViva | null {
  const suya = suyas[cual];
  const encontrada = suya?.filas[numero];
  if (suya === undefined || encontrada === undefined) return null;
  const { indice, valores } = encontrada;
  return {
    id: `tabla-${cual}/fila-${numero}`,
    padre: `tabla-${cual}`,
    nombre: `Fila ${cifra(numero)} de la tabla ${cifra(cual)}`,
    valor: `Entidad ${cifra(indice)}`,
    explicacion: 'Sus componentes están a la misma altura en cada columna. Con la fila se encuentran todos.',
    categoria: 'implementacion',
    cifras: suya.componentes.map((uno) => enNumero(ROTULO[uno], `dato ${cifra(valores[uno] ?? 0)}`)),
    partes: [],
    relaciones: [{ tipo: 'describe', hacia: `entidad-${indice}`, explicacion: 'Estos valores son suyos.' }],
  };
}

function registro({ tablas: { registro: suyo } }: Estado): PiezaViva {
  const apuntadas = suyo.flatMap((sitio) => (sitio === null ? [] : [sitio]));
  return {
    id: 'registro',
    padre: 'tablas',
    nombre: 'El registro de entidades',
    valor: contar(apuntadas.length, 'entidad', 'entidades'),
    explicacion:
      'Dice en qué tabla y en qué fila está cada entidad. Se corrige cada vez que una se muda o tapa un hueco.',
    categoria: 'implementacion',
    cifras: [enNumero('Bytes por entidad', '16', 'los de Flecs 4 en 64 bits')],
    partes: [],
    relaciones: suyo.flatMap((sitio, indice): RelacionViva[] =>
      sitio === null
        ? []
        : [
            {
              tipo: 'apunta',
              hacia: `tabla-${sitio.tabla}/fila-${sitio.fila}`,
              explicacion: `Aquí está la entidad ${cifra(indice)}.`,
            },
          ],
    ),
  };
}

function consulta(estado: Estado): PiezaViva {
  const { configuracion, dispersos: suyos, tablas: suyas, consulta: parada } = estado;
  const { consulta: de } = configuracion;
  const { enDispersos, enTablas, lineas, preguntas, encontradas } = recorridos(estado);
  const enLosConjuntos =
    grupoPara(suyos, de) === null
      ? `En los conjuntos empieza por el más corto, el ${deEl(quienLlevaLaConsulta(suyos, de))}, y por cada entidad pregunta a los demás si la tienen.`
      : 'Los conjuntos tienen un grupo con justo lo que pide, y recorren solo su parte.';
  return {
    id: 'consulta',
    padre: null,
    nombre: `La consulta: ${combinacion(de)}`,
    valor: parada === null ? contar(encontradas, 'entidad', 'entidades') : `Parada ${cifra(parada)}`,
    explicacion: `${enLosConjuntos} En las tablas guarda la lista de las que encajan, ${cifra(suyas.consulta.encajan.length)}, y las recorre enteras.`,
    categoria: 'implementacion',
    cifras: [
      enNumero('Entidades por las que pasan los conjuntos', cifra(enDispersos.length)),
      enNumero('Preguntas a otros conjuntos', cifra(preguntas)),
      enNumero('Líneas que leen los conjuntos', cifra(lineas.dispersos)),
      enNumero('Entidades por las que pasan las tablas', cifra(enTablas.length)),
      enNumero('Líneas que leen las tablas', cifra(lineas.tablas)),
    ],
    partes: [],
    relaciones: suyas.consulta.encajan.map((cual) => ({
      tipo: 'apunta',
      hacia: `tabla-${cual}`,
      explicacion: 'Está en su lista: todas sus filas encajan.',
    })),
  };
}

function entidades({ entidades: { lista, vivas } }: Estado): PiezaViva {
  return {
    id: 'entidades',
    padre: null,
    nombre: 'Las entidades',
    valor: `${contar(vivas, 'viva', 'vivas')} y ${contar(lista.length - vivas, 'índice libre', 'índices libres')}`,
    explicacion:
      'Una entidad es un número. Al destruirla, su índice pasa a la parte de los libres, y el último que se suelta es el primero que se vuelve a dar.',
    categoria: 'implementacion',
    partes: lista.slice(0, vivas).map(({ indice }) => `entidad-${indice}`),
    relaciones: [],
  };
}

function entidad(estado: Estado, indice: number): PiezaViva | null {
  const { entidades: suyas, dispersos: conjuntos, tablas: guardadas } = estado;
  const suya = vivaEn(suyas, indice);
  if (suya === undefined) return null;
  const tiene = componentesDe(guardadas, indice);
  const sitio = sitioDe(guardadas, indice);
  return {
    id: `entidad-${indice}`,
    padre: 'entidades',
    nombre: `Entidad ${cifra(indice)}`,
    valor: tiene.length === 0 ? 'Sin componentes' : tiene.map((uno) => ROTULO[uno]).join(', '),
    explicacion:
      'No guarda nada dentro. Es un índice con su generación, y sus componentes están repartidos por los arrays.',
    categoria: 'implementacion',
    cifras: [
      enNumero(
        estado.configuracion.bitsDeGeneracion === 0 ? 'Índice' : 'Índice y generación',
        conGeneracion(indice, generacionQueVe(estado.configuracion, suya.generacion)),
      ),
    ],
    partes: [],
    relaciones: [
      ...tiene.map((uno) => ({
        tipo: 'necesita' as const,
        hacia: `dispersos/${uno}/lugar-${lugarDe(conjuntos, uno, indice) ?? 0}`,
        explicacion: `En los conjuntos, aquí está ${EL[uno]}.`,
      })),
      ...(sitio === null
        ? []
        : [
            {
              tipo: 'necesita' as const,
              hacia: `tabla-${sitio.tabla}/fila-${sitio.fila}`,
              explicacion: 'En las tablas, todo lo suyo está en esta fila.',
            },
          ]),
    ],
  };
}

const LLEVA_A: Readonly<Record<Destino, string>> = {
  'la-suya': 'lleva a su entidad',
  nadie: 'no lleva a nadie',
  otra: 'lleva a otra entidad',
};

function apuntes(estado: Estado): PiezaViva {
  const { apuntes: suyos, configuracion } = estado;
  return {
    id: 'apuntes',
    padre: null,
    nombre: 'Los apuntes',
    valor: contar(suyos.length, 'apunte', 'apuntes'),
    explicacion:
      configuracion.bitsDeGeneracion === 0
        ? 'Lo que el programa se guarda para volver a una entidad. Aquí solo es el índice.'
        : 'Lo que el programa se guarda para volver a una entidad: su índice y la generación que tenía. En inglés se le llama «handle».',
    categoria: 'implementacion',
    partes: suyos.map((_, cual) => `apunte-${cual}`),
    relaciones: [],
  };
}

function apunte(estado: Estado, cual: number): PiezaViva | null {
  const suyo = estado.apuntes[cual];
  if (suyo === undefined) return null;
  const { indice, generacion } = suyo;
  const { destino, ahora } = resolver(estado, suyo);
  const { configuracion } = estado;
  return {
    id: `apunte-${cual}`,
    padre: 'apuntes',
    nombre: `Apunte ${cifra(cual + 1)}`,
    valor: `${enMayuscula(conGeneracion(indice, generacionQueVe(configuracion, generacion)))}: ${LLEVA_A[destino]}`,
    explicacion:
      ahora === null
        ? `En el índice ${cifra(indice)} no hay nadie ahora.`
        : configuracion.bitsDeGeneracion === 0
          ? `En el índice ${cifra(indice)} hay alguien, y no hay manera de saber si es la misma.`
          : `En el índice ${cifra(indice)} está ahora la generación ${cifra(ahora)}.`,
    categoria: 'implementacion',
    partes: [],
    relaciones:
      destino === 'nadie'
        ? []
        : [{ tipo: 'apunta', hacia: `entidad-${indice}`, explicacion: 'Si se usa, el programa irá a esta.' }],
  };
}

export const piezas = ({ configuracion, apuntes: suyos }: Estado): readonly string[] => [
  'entidades',
  'dispersos',
  'tablas',
  'consulta',
  ...(suyos.length > 0 || configuracion.guion.some(({ tipo }) => tipo === 'apuntar') ? ['apuntes'] : []),
];

const esComponente = (texto: string): texto is Componente => COMPONENTES.some((uno) => uno === texto);

const NUMERADAS: Readonly<Record<string, (estado: Estado, numero: number) => PiezaViva | null>> = {
  tabla,
  entidad,
  apunte,
};

/** Las que llevan número: una fila, un lugar, una entidad… */
function numerada(estado: Estado, id: string): PiezaViva | null {
  const suelta = /^(tabla|entidad|apunte)-(0|[1-9]\d*)$/u.exec(id);
  if (suelta !== null) return NUMERADAS[suelta[1] ?? '']?.(estado, Number(suelta[2])) ?? null;
  const enTabla = /^tabla-(0|[1-9]\d*)\/fila-(0|[1-9]\d*)$/u.exec(id);
  if (enTabla !== null) return fila(estado, Number(enTabla[1]), Number(enTabla[2]));
  const [, cual = '', numero] = /^dispersos\/([a-z]+)(?:\/lugar-(0|[1-9]\d*))?$/u.exec(id) ?? [];
  if (!esComponente(cual)) return null;
  return numero === undefined ? conjunto(estado, cual) : lugar(estado, cual, Number(numero));
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  switch (id) {
    case 'dispersos':
      return dispersos(estado);
    case 'grupo':
      return grupo(estado);
    case 'tablas':
      return tablas(estado);
    case 'registro':
      return registro(estado);
    case 'consulta':
      return consulta(estado);
    case 'entidades':
      return entidades(estado);
    case 'apuntes':
      return apuntes(estado);
    default:
      return numerada(estado, id);
  }
}
