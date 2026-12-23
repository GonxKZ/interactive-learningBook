/** La memoria de C++: objetos y tablas con las reglas de la ABI de Itanium, o valores sin tabla. */
import type { ClaseCpp, EntradaDeTabla } from '../../comun/cpp.ts';
import { disponerClase, grupoDeTablas } from '../../comun/cpp.ts';
import { FIGURAS, tiposDe } from '../../comun/figuras.ts';
import type { TipoDeFigura } from '../../comun/figuras.ts';
import { DESTINO, OPERACIONES } from '../tipos.ts';
import type { Configuracion, Familia, Modo, Mundo, Orden } from '../tipos.ts';
import { calcular, enHexadecimal, enMemoria, saltar } from './instrucciones.ts';
import { colocarFiguras, crearMonton } from './monton.ts';
import { camposDePlano, Obra } from './obra.ts';
import type { NuevaPalabra, Plano } from './obra.ts';

type ModoCpp = Extract<Modo, { llamada: 'virtual' | 'final' | 'plantilla' }>;

export const MONTON_CPP = 0x55555556b020;
/** Donde acaba lo que el sistema ha dado al montón hasta ahora: la página 33 de las que pidió. */
const FIN_DEL_MONTON = 0x55555557a000;
export const CODIGO_CPP = 0x555555555370;
const TABLAS = 0x555555557c68;

const BASES: Readonly<Record<Familia, readonly string[]>> = {
  forma: ['Forma'],
  'forma-y-nombrado': ['Forma', 'Nombrado'],
  'nombrado-y-forma': ['Nombrado', 'Forma'],
};

function jerarquia(
  tipo: TipoDeFigura,
  familia: Familia,
  operaciones: readonly string[],
  conTabla: boolean,
): readonly ClaseCpp[] {
  const { clase, campos } = FIGURAS[tipo];
  const suyos = campos.map((nombre) => ({ nombre, tipo: 'double' }) as const);
  const id = { nombre: 'id', tipo: 'long' } as const;
  if (!conTabla) {
    return [
      { nombre: clase, bases: [], campos: familia === 'forma' ? suyos : [id, ...suyos], virtuales: [] },
    ];
  }
  return [
    {
      nombre: 'Forma',
      bases: [],
      campos: [],
      virtuales: operaciones,
      puras: operaciones,
      destructorVirtual: 'antes',
    },
    { nombre: 'Nombrado', bases: [], campos: [id], virtuales: ['codigo'], destructorVirtual: 'antes' },
    { nombre: clase, bases: BASES[familia], campos: suyos, virtuales: operaciones },
  ];
}

/** El destructor que además libera la memoria no tiene nombre propio en C++: aquí se escribe lo que hace. */
const nombreDelDestructor = (tipo: TipoDeFigura, corto: 'destruir' | 'destruir-y-liberar'): string => {
  const { clase } = FIGURAS[tipo];
  return `${clase}::~${clase}${corto === 'destruir' ? '' : ' + delete'}`;
};

const cortoDeBase = (clase: string): string => (clase === 'Forma' ? 'forma' : 'nombrado');

function planear(
  tipo: TipoDeFigura,
  { llamada }: ModoCpp,
  { familia }: Configuracion,
  operaciones: readonly string[],
): Plano {
  const { clase } = FIGURAS[tipo];
  const clases = jerarquia(tipo, familia, operaciones, llamada !== 'plantilla');
  const disposicion = disponerClase(clases, clase);
  const conPartes = disposicion.bases.length > 1;
  const bases = conPartes
    ? disposicion.bases.map((base) => ({
        corto: cortoDeBase(base.clase),
        nombre: `Parte \`${base.clase}\``,
        desplazamiento: base.desplazamiento,
        tamano: disponerClase(clases, base.clase).tamano,
      }))
    : [];
  const dentroDe = (desplazamiento: number): { readonly base: string } | object => {
    const base = bases.find(
      (una) => desplazamiento >= una.desplazamiento && desplazamiento < una.desplazamiento + una.tamano,
    );
    return base === undefined ? {} : { base: base.corto };
  };
  const id = disposicion.campos.find(({ nombre }) => nombre === 'id');
  return {
    tamano: disposicion.tamano,
    bases,
    palabras: [
      ...disposicion.punteros.map(({ desplazamiento }, cual) => ({
        corto: 'vptr',
        nombre: 'Puntero a la tabla',
        papel: 'puntero-a-tabla' as const,
        desplazamiento,
        octetos: 8,
        // Lleva detrás de las dos primeras entradas, al primer puntero a función.
        valor: { hacia: `tabla-${tipo}${cual === 0 ? '' : '/segunda'}`, mas: 16 },
        ...dentroDe(desplazamiento),
      })),
      ...(id === undefined
        ? []
        : [
            {
              corto: 'id',
              nombre: 'Campo `id`',
              papel: 'campo' as const,
              desplazamiento: id.desplazamiento,
              octetos: 8,
              valor: 'numero-de-objeto' as const,
              ...dentroDe(id.desplazamiento),
            },
          ]),
      ...camposDePlano(
        tipo,
        (campo) => disposicion.campos.find(({ nombre }) => nombre === campo)?.desplazamiento ?? 0,
      ),
    ],
    vista: disposicion.bases.find((base) => base.clase === 'Forma')?.desplazamiento ?? 0,
  };
}

/** El plano de una figura sin funciones virtuales: solo sus campos. */
export const planearSinTabla = (tipo: TipoDeFigura, configuracion: Configuracion): Plano =>
  planear(tipo, { lenguaje: 'cpp', llamada: 'plantilla' }, configuracion, []);

/** Con una sola base guarda tres palabras; con dos, dos palabras y un registro de dieciséis bytes por base. */
const BYTES_DE_DESCRIPCION: Readonly<Record<Familia, number>> = {
  forma: 24,
  'forma-y-nombrado': 56,
  'nombrado-y-forma': 56,
};

const PRIMERA_FUNCION = 0x10;

const BUCLE_VIRTUAL: readonly Orden[] = [
  {
    tipo: 'leer',
    idea: 'elemento',
    lecturas: [{ registro: 'rdi', base: 'elemento', mas: 0, octetos: 8 }],
    instrucciones: ['mov rdi,QWORD PTR [rbx]'],
  },
  {
    tipo: 'leer',
    idea: 'tabla',
    lecturas: [{ registro: 'rax', base: 'rdi', mas: 0, octetos: 8 }],
    instrucciones: ['mov rax,QWORD PTR [rdi]'],
  },
  {
    tipo: 'leer',
    idea: 'funcion',
    lecturas: [{ registro: DESTINO, base: 'rax', mas: PRIMERA_FUNCION, octetos: 8 }],
    instrucciones: [`call ${enMemoria('rax', PRIMERA_FUNCION)}`],
  },
  saltar,
];

type EntradaEscrita = Omit<NuevaPalabra, 'desplazamiento' | 'octetos'>;

export function mundoDeCpp(franja: string, modo: ModoCpp, configuracion: Configuracion): Mundo {
  const { figuras, familia, ajuste } = configuracion;
  const obra = new Obra(franja, CODIGO_CPP);
  const operaciones = OPERACIONES.slice(0, configuracion.operaciones);
  const tipos = tiposDe(figuras);
  const conTabla = modo.llamada !== 'plantilla';
  const planos = {
    circulo: planear('circulo', modo, configuracion, operaciones),
    rectangulo: planear('rectangulo', modo, configuracion, operaciones),
    triangulo: planear('triangulo', modo, configuracion, operaciones),
  };
  const campos = (tipo: TipoDeFigura) =>
    planos[tipo].palabras
      .filter(({ corto }) => FIGURAS[tipo].campos.includes(corto))
      .map(({ corto, desplazamiento }) => ({ nombre: corto, mas: desplazamiento }));

  for (const tipo of tipos) {
    const { clase } = FIGURAS[tipo];
    for (const operacion of operaciones) {
      obra.funcion(`funcion-${tipo}-${operacion}`, {
        nombre: `${clase}::${operacion}`,
        papel: 'funcion',
        figura: tipo,
        ordenes: operacion === 'area' ? [calcular(tipo, 'rdi', campos(tipo))] : [],
      });
    }
    if (conTabla) {
      for (const corto of ['destruir', 'destruir-y-liberar'] as const) {
        obra.funcion(`funcion-${tipo}-${corto}`, {
          nombre: nombreDelDestructor(tipo, corto),
          papel: 'funcion',
          figura: tipo,
          ordenes: [],
        });
      }
    }
  }
  if (familia !== 'forma' && conTabla) {
    obra.funcion('funcion-codigo', {
      nombre: 'Nombrado::codigo',
      papel: 'funcion',
      figura: null,
      ordenes: [],
    });
  }
  if (modo.llamada === 'virtual') {
    obra.funcion('sumar', { nombre: 'sumar', papel: 'bucle', figura: null, ordenes: BUCLE_VIRTUAL });
  } else {
    for (const tipo of tipos) {
      const { clase } = FIGURAS[tipo];
      const elemento: Orden = {
        tipo: 'leer',
        idea: 'elemento',
        lecturas: [{ registro: 'rdx', base: 'elemento', mas: 0, octetos: 8 }],
        instrucciones: ['mov rdx,QWORD PTR [rax]'],
      };
      obra.funcion(`sumar-${tipo}`, {
        nombre: modo.llamada === 'plantilla' ? `sumar<${clase}>` : `sumar(vector<${clase}*>)`,
        papel: 'bucle',
        figura: tipo,
        ordenes:
          modo.llamada === 'plantilla'
            ? [calcular(tipo, 'elemento', campos(tipo), { direccion: 'rax' })]
            : [elemento, calcular(tipo, 'rdx', campos(tipo))],
      });
    }
  }

  /** La función a la que lleva una entrada, o el trozo que corrige `this` antes de seguir a ella. */
  const destino = (tipo: TipoDeFigura, corto: string, ajustar: number, nombreCorregido: string): string => {
    if (ajustar === 0 || !ajuste) return corto;
    const trozo = corto.replace('funcion-', 'ajuste-');
    obra.funcion(trozo, {
      nombre: nombreCorregido,
      papel: 'ajuste',
      figura: tipo,
      ordenes: [
        {
          tipo: 'restar',
          registro: 'rdi',
          cuanto: 0 - ajustar,
          sigue: obra.direccionDe(corto),
          instrucciones: [`sub rdi,${enHexadecimal(0 - ajustar)}`, `jmp ${nombreCorregido}`],
        },
      ],
    });
    return trozo;
  };
  const escribir = (tipo: TipoDeFigura, entrada: EntradaDeTabla): EntradaEscrita => {
    switch (entrada.tipo) {
      case 'desplazamiento':
        return {
          corto: 'cima',
          nombre: 'Distancia al principio',
          papel: 'cima',
          valor: { entero: entrada.valor },
        };
      case 'tipo':
        return {
          corto: 'tipo',
          nombre: 'Descripción del tipo',
          papel: 'tipo',
          valor: { hacia: `tipo-${tipo}` },
        };
      case 'destructor': {
        const corto = entrada.cual === 'completo' ? 'destruir' : 'destruir-y-liberar';
        return {
          corto,
          nombre: entrada.cual === 'completo' ? 'Destruir' : 'Destruir y liberar',
          papel: entrada.cual === 'completo' ? 'destructor' : 'destructor-con-borrado',
          valor: {
            hacia: destino(
              tipo,
              `funcion-${tipo}-${corto}`,
              entrada.ajuste,
              nombreDelDestructor(tipo, corto),
            ),
          },
        };
      }
      case 'pura':
      case 'funcion': {
        const deNombrado = entrada.tipo === 'funcion' && entrada.clase === 'Nombrado';
        return {
          corto: entrada.funcion,
          nombre: `Dirección de \`${entrada.funcion}\``,
          papel: 'funcion',
          valor: {
            hacia: deNombrado
              ? 'funcion-codigo'
              : destino(
                  tipo,
                  `funcion-${tipo}-${entrada.funcion}`,
                  entrada.tipo === 'funcion' ? entrada.ajuste : 0,
                  `${FIGURAS[tipo].clase}::${entrada.funcion}`,
                ),
          },
        };
      }
    }
  };
  if (conTabla) {
    const grupos = tipos.map((tipo) => {
      const grupo = grupoDeTablas(jerarquia(tipo, familia, operaciones, true), FIGURAS[tipo].clase);
      return { tipo, grupo, palabras: grupo.reduce((suma, { entradas }) => suma + entradas.length, 0) };
    });
    // El enlazador pone las descripciones detrás de todas las tablas, que llevan a ellas.
    let descripcion = TABLAS + 8 * grupos.reduce((suma, { palabras }) => suma + palabras, 0);
    const tamano = BYTES_DE_DESCRIPCION[familia];
    for (const { tipo } of grupos) {
      obra.bloque(`tipo-${tipo}`, {
        nombre: `Descripción de \`${FIGURAS[tipo].clase}\``,
        papel: 'descripcion',
        direccion: descripcion,
        tamano,
        figura: tipo,
      });
      descripcion += tamano;
    }
    let direccion = TABLAS;
    for (const { tipo, grupo, palabras } of grupos) {
      const { clase } = FIGURAS[tipo];
      let desde = direccion;
      grupo.forEach(({ entradas }, cual) => {
        const corto = `tabla-${tipo}${cual === 0 ? '' : '/segunda'}`;
        obra.bloque(corto, {
          nombre: cual === 0 ? `Tabla virtual de \`${clase}\`` : `Segunda tabla de \`${clase}\``,
          papel: 'tabla',
          direccion: desde,
          tamano: 8 * (cual === 0 ? palabras : entradas.length),
          figura: tipo,
          ...(cual === 0 ? {} : { dentroDe: `tabla-${tipo}` }),
        });
        obra.tabla(
          corto,
          entradas.map((entrada) => escribir(tipo, entrada)),
        );
        desde += 8 * entradas.length;
      });
      direccion = desde;
    }
  }

  const monton = crearMonton(obra, MONTON_CPP);
  const directa = modo.llamada !== 'virtual';
  const visitas = colocarFiguras(obra, monton, figuras, planos, {
    porTipo: directa,
    dentro: modo.llamada === 'plantilla',
    bytesPorElemento: 8,
    ...(modo.llamada === 'plantilla'
      ? {}
      : {
          elemento: (objeto: string, tipo: TipoDeFigura) => [
            {
              papel: 'elemento' as const,
              desplazamiento: 0,
              octetos: 8,
              valor: { hacia: directa || planos[tipo].bases.length === 0 ? objeto : `${objeto}/forma` },
            },
          ],
        }),
  });
  if (!ajuste) {
    obra.bloque('resto', {
      nombre: 'Lo que queda del montón',
      papel: 'resto',
      direccion: monton.fin(),
      tamano: 8,
      figura: null,
    });
    obra.palabra('resto', {
      corto: 'trozo',
      nombre: 'Tamaño del trozo',
      papel: 'trozo',
      desplazamiento: -8,
      octetos: 8,
      valor: { entero: FIN_DEL_MONTON - monton.fin() + 8 + 1 },
    });
    obra.palabra('resto', {
      corto: 'sin-usar',
      nombre: 'Sin usar',
      papel: 'sobrante',
      desplazamiento: 0,
      octetos: 8,
      valor: { entero: 0 },
    });
  }
  return obra.terminar(visitas, modo.llamada === 'plantilla' ? null : 8);
}
