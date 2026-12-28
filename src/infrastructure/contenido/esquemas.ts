/**
 * La forma exacta de cada dato del libro, para comprobarla al cargarlo.
 *
 * Un archivo de `contenido/` llega como un módulo cualquiera: el compilador no puede saber qué exporta.
 * Cada esquema se declara con el tipo del dominio al que corresponde, de modo que si el tipo cambia y el
 * esquema no, el proyecto deja de compilar. Con `z.ZodType` a secas se escapa el campo opcional que falta:
 * para verlo también, `exacto`. Los objetos son estrictos: un campo de más casi siempre es una errata o un
 * nombre antiguo.
 */
import { z } from 'zod';
import type { Diseccion } from '#dominio/anatomia/diseccion.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { DosLados, Matiz, MatizDeLamina, Relacion } from '#dominio/anatomia/relacion.ts';
import { TIPOS_DE_RELACION } from '#dominio/anatomia/relacion.ts';
import { UNIONES } from '#dominio/anatomia/union.ts';
import { BLOQUES, CARPETAS, LABORATORIOS, MITOS, VOLUMENES } from '#dominio/compartido/identificadores.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';
import type { PlanDeCapitulo, PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import { CATEGORIAS_EPISTEMICAS } from '#dominio/epistemologia/categoria.ts';
import type { Expectativa, Tramo } from '#dominio/evidencia/evidencia.ts';
import type { Ecuacion, Simbolo } from '#dominio/explicaciones/ecuacion.ts';
import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';
import type { FichaDeMesa, Laboratorio, MesaRegistrada } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mito } from '#dominio/mitos/mito.ts';
import { MATERIALES } from '#dominio/montaje/montaje.ts';
import { LENGUAJES_COMPARADOS, VINCULOS_ENTRE_TERMINOS } from '#dominio/ontologia/termino.ts';
import type { Termino } from '#dominio/ontologia/termino.ts';
import { exacto } from './exacto.ts';

const texto = z.string();
const opcional = <T extends z.ZodType>(esquema: T) => esquema.exactOptional();
const prefijado = <P extends string>(prefijo: P) => z.templateLiteral([prefijo, z.string()]);

export const cita: z.ZodType<Cita> = z.strictObject({ recurso: texto, lugar: texto });
const categoria = z.enum(CATEGORIAS_EPISTEMICAS);
const idHito = prefijado('ms-');
const idLamina = prefijado('lam-');
const idInstrumento = prefijado('ins-');
const idEjemplo = z.templateLiteral([z.string(), '/', z.string()]);

const capitulo: z.ZodType<PlanDeCapitulo> = z.strictObject({
  id: texto,
  titulo: texto,
  pregunta: texto,
  promesa: texto,
  bloques: z.array(z.enum(BLOQUES)),
  temas: z.tuple(
    [z.strictObject({ id: texto, compromiso: texto })],
    z.strictObject({ id: texto, compromiso: texto }),
  ),
  prerrequisitos: z.array(texto),
  dialogaCon: z.array(texto),
  hitos: z.array(idHito),
  hiperaristas: z.array(prefijado('he-')),
  seccionesOrigen: z.array(z.number()),
  mitos: z.array(z.literal(MITOS)),
  laboratorios: z.array(z.enum(LABORATORIOS)),
  laminas: z.array(idLamina),
  instrumentos: z.array(idInstrumento),
  rayosx: z.array(prefijado('rx-')),
  terminos: z.array(texto),
  fuentes: z.tuple([texto, texto], texto),
  lecturas: z.array(texto),
  hilos: z.array(z.enum(['particulas', 'mini-lenguaje'])),
});

export const volumen: z.ZodType<PlanDeVolumen> = z.strictObject({
  numero: z.literal(VOLUMENES),
  nombre: texto,
  titulo: texto,
  resumen: texto,
  carpetas: z.array(z.enum(CARPETAS)),
  capitulos: z.array(capitulo),
});

const enUnLenguaje = z.union([
  z.strictObject({ como: texto, codigo: opcional(texto) }),
  z.strictObject({ noExiste: texto }),
]);

export const termino: z.ZodType<Termino> = z.strictObject({
  id: texto,
  nombre: texto,
  ingles: texto,
  variantes: z.array(texto),
  necesidad: texto,
  definicion: texto,
  frontera: texto,
  falsosAmigos: z.array(z.strictObject({ palabra: texto, idioma: z.enum(['es', 'en']), aclaracion: texto })),
  lenguajes: z.record(z.enum(LENGUAJES_COMPARADOS), enUnLenguaje).nullable(),
  vecinos: z.array(
    z.strictObject({ termino: texto, vinculo: z.enum(VINCULOS_ENTRE_TERMINOS), explicacion: texto }),
  ),
  citas: z.tuple([cita], cita),
});

const salidaEsperada = z.union([z.strictObject({ contiene: texto }), z.strictObject({ patron: texto })]);

const expectativa: z.ZodType<Expectativa> = z.discriminatedUnion('clase', [
  z.strictObject({ clase: z.literal('exito'), salida: opcional(salidaEsperada) }),
  z.strictObject({ clase: z.literal('avisa'), diagnostico: texto }),
  z.strictObject({ clase: z.literal('no-compila'), diagnostico: texto }),
  z.strictObject({ clase: z.literal('no-enlaza'), diagnostico: texto }),
  z.strictObject({ clase: z.literal('termina-con'), codigo: z.number(), salida: opcional(salidaEsperada) }),
  z.strictObject({
    clase: z.literal('muere-por'),
    senal: z.enum(['SIGSEGV', 'SIGABRT', 'SIGBUS', 'SIGILL', 'SIGFPE', 'SIGTRAP']),
  }),
  z.strictObject({
    clase: z.literal('detectado-por'),
    herramienta: z.enum(['address', 'undefined', 'thread', 'memory', 'leak', 'valgrind', 'miri']),
    aviso: texto,
  }),
]);

const opcionDeMito = z.strictObject({ texto, razonamiento: texto, ocurriria: expectativa });

export const mito: z.ZodType<Mito> = z.strictObject({
  id: z.literal(MITOS),
  creencia: texto,
  porQueConvence: texto,
  reto: z.strictObject({
    situacion: texto,
    pregunta: texto,
    opciones: z.tuple([opcionDeMito, opcionDeMito], opcionDeMito),
  }),
  contraejemplo: z.strictObject({ ejemplo: idEjemplo, paso: texto, archivo: opcional(texto) }),
  queHaPasado: texto,
  verdad: texto,
  dondeSeRompe: texto,
  citas: z.tuple([cita], cita),
});

const cuantos = z.strictObject({ cuantos: z.number(), de: texto });
const lugar = z.union([z.number(), prefijado('0x')]);
const caso = z.strictObject({
  cuando: texto,
  pasa: texto,
  recorrido: opcional(texto),
  cita: opcional(cita),
});

const pieza: z.ZodType<Pieza> = exacto<Pieza>()(
  z.strictObject({
    id: texto,
    padre: texto.nullable(),
    nombre: texto,
    ingles: opcional(texto),
    categoria,
    cifras: opcional(
      z.array(
        z.strictObject({
          nombre: texto,
          valor: texto,
          categoria,
          matiz: opcional(texto),
          cita: opcional(cita),
        }),
      ),
    ),
    termino: opcional(texto),
    capitulo: opcional(texto),
    hito: opcional(idHito),
    abre: opcional(idLamina),
    cita: opcional(cita),
    queEs: texto,
    porQue: texto,
    sinElla: opcional(texto),
    detalle: opcional(z.array(texto)),
    familia: opcional(z.strictObject({ cuantas: z.number(), seDistinguenPor: texto })),
    cabida: opcional(z.tuple([cuantos], cuantos)),
    ocupa: opcional(z.strictObject({ regla: texto, desde: lugar, hasta: lugar })),
    casos: opcional(z.array(caso)),
    material: opcional(z.enum(MATERIALES)),
    union: opcional(z.strictObject({ a: texto, con: z.enum(UNIONES), explicacion: texto })),
  }),
);

const tipoDeRelacion = z.enum(TIPOS_DE_RELACION);

const relacion: z.ZodType<Relacion> = z.strictObject({
  tipo: tipoDeRelacion,
  desde: texto,
  hacia: texto,
  enLamina: opcional(idLamina),
  explicacion: texto,
  matiz: opcional(texto),
  quorum: opcional(z.strictObject({ grupo: texto, minimo: z.number() })),
  categoria: opcional(categoria),
  cita: opcional(cita),
});

const dosLados: z.ZodType<DosLados> = z.strictObject({ directa: texto, inversa: texto });
const deUnMatiz = {
  id: texto,
  verbo: tipoDeRelacion,
  directa: texto,
  inversa: texto,
  ingles: opcional(texto),
  queSignifica: texto,
};
const matiz: z.ZodType<Matiz> = z.strictObject({ ...deUnMatiz, detras: opcional(dosLados) });
const matizDeLamina: z.ZodType<MatizDeLamina> = z.strictObject({ ...deUnMatiz, detras: dosLados });

const paso = z.strictObject({ pieza: texto, texto, aLaVista: opcional(z.array(texto)) });
const entrada = z.strictObject({
  id: texto,
  nombre: texto,
  desde: z.int(),
  hasta: z.int(),
  alEmpezar: z.int(),
});

const anatomia = {
  piezas: z.array(pieza),
  relaciones: z.array(relacion),
  recorridos: z.array(
    z.strictObject({
      id: texto,
      titulo: texto,
      pasos: z.tuple([paso, paso], paso),
      entradas: opcional(z.tuple([entrada], entrada)),
    }),
  ),
  matices: opcional(z.array(matiz)),
};

export const lamina: z.ZodType<Lamina> = z.strictObject({
  ...anatomia,
  matices: opcional(z.array(matizDeLamina)),
  id: idLamina,
  titulo: texto,
  pregunta: texto,
  metros: opcional(z.number()),
  omite: z.tuple([texto], texto),
  fuentes: z.tuple([cita], cita),
});

const tramo: z.ZodType<Tramo> = z.strictObject({
  linea: z.number(),
  columna: z.number(),
  lineaFinal: z.number(),
  columnaFinal: z.number(),
});

export const diseccion: z.ZodType<Diseccion> = z.strictObject({
  ...anatomia,
  id: prefijado('dis-'),
  titulo: texto,
  pregunta: texto,
  texto,
  gramatica: texto,
  tramos: z.record(texto, z.tuple([tramo], tramo)),
  seLee: texto,
  fuentes: z.tuple([cita], cita),
});

const unidad = z.union([texto, z.tuple([texto, texto])]).nullable();
const escala = z.enum(['lineal', 'logaritmica']);

const simbolo: z.ZodType<Simbolo> = z.strictObject({
  id: texto,
  tex: texto,
  nombre: texto,
  seLee: texto,
  queEs: texto,
  unidad,
  minimo: z.number(),
  maximo: z.number(),
  paso: z.number(),
  inicial: z.number(),
  escala,
});

export const ecuacion: z.ZodType<Ecuacion> = z.strictObject({
  id: prefijado('ec-'),
  titulo: texto,
  tex: texto,
  seLee: texto,
  simbolos: z.tuple([simbolo], simbolo),
  resultado: z.strictObject({
    tex: texto,
    nombre: texto,
    seLee: texto,
    unidad,
    queEs: texto,
    escala: opcional(escala),
  }),
  unidadesDentro: opcional(z.boolean()),
  calcular: z.custom<Ecuacion['calcular']>((valor) => typeof valor === 'function', 'debería ser una función'),
  ejemplo: z.strictObject({ valores: z.record(texto, z.number()), desarrollo: z.array(texto) }),
  limites: texto,
  cita,
});

const participante = z.strictObject({ id: texto, nombre: texto, queEs: texto, termino: opcional(texto) });

export const secuencia: z.ZodType<Secuencia> = z.strictObject({
  id: prefijado('sec-'),
  titulo: texto,
  unidadDeTiempo: texto.nullable(),
  participantes: z.tuple([participante, participante], participante),
  intercambios: z.array(
    z.strictObject({
      id: texto,
      de: texto,
      a: texto,
      sale: z.number(),
      llega: z.number().nullable(),
      texto,
      explicacion: texto,
    }),
  ),
  actividades: z.array(
    z.strictObject({
      id: texto,
      de: texto,
      desde: z.number(),
      hasta: z.number(),
      texto,
      explicacion: texto,
      espera: z.boolean(),
    }),
  ),
  citas: z.array(cita),
});

const ficha: z.ZodType<FichaDeMesa> = z.strictObject({
  id: z.union([z.templateLiteral([z.enum(LABORATORIOS), '/', z.string()]), idInstrumento]),
  titulo: texto,
  resumen: texto,
  representa: z.tuple([texto], texto),
  omite: z.tuple([texto], texto),
  matices: opcional(z.array(matiz)),
  fuentes: z.tuple([cita], cita),
});

/** Lo que exporta `labNN/laboratorio.ts`. Que la carpeta y las mesas encajen lo dice el registro. */
export const portada: z.ZodType<Laboratorio> = z.strictObject({
  id: z.enum(LABORATORIOS),
  titulo: texto,
  resumen: texto,
  mesas: z.tuple([texto], texto),
  previstas: opcional(z.array(texto)),
});

/** Lo que exportan `labNN/<mesa>/mesa.ts` e `ins-…/instrumento.ts`: lo que devuelve `registrar`. */
export const mesa: z.ZodType<MesaRegistrada> = z.strictObject({
  ficha,
  usar: z.custom<MesaRegistrada['usar']>((valor) => typeof valor === 'function', 'debería ser una función'),
});
