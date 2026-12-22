/** La memoria de Rust: `Box<dyn Forma>`, que son dos palabras, o valores seguidos si el tipo se sabe. */
import type { Campo } from '../../comun/c.ts';
import { FIGURAS, tiposDe } from '../../comun/figuras.ts';
import type { TipoDeFigura } from '../../comun/figuras.ts';
import { disponerStructRust, tablaDyn } from '../../comun/rust.ts';
import type { EntradaDyn, TipoRust } from '../../comun/rust.ts';
import { DESTINO, OPERACIONES } from '../tipos.ts';
import type { Configuracion, Familia, Modo, Mundo, Orden } from '../tipos.ts';
import { calcular, enMemoria, saltar } from './instrucciones.ts';
import { colocarFiguras, crearMonton } from './monton.ts';
import { camposDePlano, Obra } from './obra.ts';
import type { NuevaPalabra, Plano } from './obra.ts';

type ModoRust = Extract<Modo, { lenguaje: 'rust' }>;

const MONTON = 0x5555555add50;
const CODIGO = 0x5555555695c0;
const TABLAS = 0x5555555a83d8;
const BYTES_DE_PUNTERO_ANCHO = 16;
/** Detrás de cómo destruir el valor, su tamaño y su alineación. */
const PRIMER_METODO = 0x18;

function disponer(tipo: TipoDeFigura, familia: Familia) {
  const medidas = FIGURAS[tipo].campos.map((nombre): Campo<TipoRust> => ({ nombre, tipo: 'f64' }));
  return disponerStructRust(familia === 'forma' ? medidas : [{ nombre: 'id', tipo: 'u64' }, ...medidas]);
}

function planear(tipo: TipoDeFigura, familia: Familia): Plano {
  const { tamano, campos } = disponer(tipo, familia);
  const sitio = (campo: string): number => campos.find(({ nombre }) => nombre === campo)?.desplazamiento ?? 0;
  return {
    tamano,
    bases: [],
    palabras: [
      ...(familia === 'forma'
        ? []
        : [
            {
              corto: 'id',
              nombre: 'Campo `id`',
              papel: 'campo' as const,
              desplazamiento: sitio('id'),
              octetos: 8,
              valor: 'numero-de-objeto' as const,
            },
          ]),
      ...camposDePlano(tipo, sitio),
    ],
    vista: 0,
  };
}

const BUCLE_DYN: readonly Orden[] = [
  {
    tipo: 'leer',
    idea: 'elemento-doble',
    lecturas: [
      { registro: 'rdi', base: 'elemento', mas: 0, octetos: 8 },
      { registro: 'rax', base: 'elemento', mas: 8, octetos: 8 },
    ],
    instrucciones: ['mov rdi,QWORD PTR [r14]', 'mov rax,QWORD PTR [r14+0x8]'],
  },
  {
    tipo: 'leer',
    idea: 'funcion',
    lecturas: [{ registro: DESTINO, base: 'rax', mas: PRIMER_METODO, octetos: 8 }],
    instrucciones: [`call ${enMemoria('rax', PRIMER_METODO)}`],
  },
  saltar,
];

function escribirEntrada(
  entrada: EntradaDyn,
  haciaDe: (metodo: string) => string,
): Omit<NuevaPalabra, 'desplazamiento' | 'octetos'> {
  switch (entrada.tipo) {
    case 'destruir':
      return { corto: 'destruir', nombre: 'Cómo destruirlo', papel: 'destruir', valor: { entero: 0 } };
    case 'tamano':
      return { corto: 'tamano', nombre: 'Tamaño', papel: 'tamano', valor: { entero: entrada.valor } };
    case 'alineacion':
      return {
        corto: 'alineacion',
        nombre: 'Alineación',
        papel: 'alineacion',
        valor: { entero: entrada.valor },
      };
    case 'metodo':
      return {
        corto: entrada.metodo,
        nombre: `Dirección de \`${entrada.metodo}\``,
        papel: 'funcion',
        valor: { hacia: haciaDe(entrada.metodo) },
      };
  }
}

export function mundoDeRust(franja: string, modo: ModoRust, configuracion: Configuracion): Mundo {
  const { figuras, familia } = configuracion;
  const obra = new Obra(franja, CODIGO);
  const operaciones = OPERACIONES.slice(0, configuracion.operaciones);
  const tipos = tiposDe(figuras);
  const planos = {
    circulo: planear('circulo', familia),
    rectangulo: planear('rectangulo', familia),
    triangulo: planear('triangulo', familia),
  };
  const campos = (tipo: TipoDeFigura) =>
    planos[tipo].palabras
      .filter(({ corto }) => FIGURAS[tipo].campos.includes(corto))
      .map(({ corto, desplazamiento }) => ({ nombre: corto, mas: desplazamiento }));

  for (const tipo of tipos) {
    const { clase } = FIGURAS[tipo];
    for (const operacion of operaciones) {
      obra.funcion(`funcion-${tipo}-${operacion}`, {
        nombre: `<${clase} as Forma>::${operacion}`,
        papel: 'funcion',
        figura: tipo,
        ordenes: operacion === 'area' ? [calcular(tipo, 'rdi', campos(tipo))] : [],
      });
    }
    if (familia !== 'forma') {
      obra.funcion(`funcion-${tipo}-codigo`, {
        nombre: `<${clase} as Nombrado>::codigo`,
        papel: 'funcion',
        figura: tipo,
        ordenes: [],
      });
    }
  }
  if (modo.llamada === 'dyn') {
    obra.funcion('sumar', { nombre: 'sumar', papel: 'bucle', figura: null, ordenes: BUCLE_DYN });
    let direccion = TABLAS;
    for (const tipo of tipos) {
      const { clase } = FIGURAS[tipo];
      const rasgos = [
        { rasgo: 'Forma', corto: `tabla-${tipo}`, metodos: operaciones },
        ...(familia === 'forma'
          ? []
          : [{ rasgo: 'Nombrado', corto: `tabla-${tipo}-nombrado`, metodos: ['codigo'] }]),
      ];
      for (const { rasgo, corto, metodos } of rasgos) {
        const entradas = tablaDyn(disponer(tipo, familia), false, metodos);
        obra.bloque(corto, {
          nombre: `Tabla de \`${clase}\` como \`${rasgo}\``,
          papel: 'tabla',
          direccion,
          tamano: 8 * entradas.length,
          figura: tipo,
        });
        obra.tabla(
          corto,
          entradas.map((entrada) => escribirEntrada(entrada, (metodo) => `funcion-${tipo}-${metodo}`)),
        );
        direccion += 8 * entradas.length;
      }
    }
  } else {
    for (const tipo of tipos) {
      obra.funcion(`sumar-${tipo}`, {
        nombre: `sumar::<${FIGURAS[tipo].clase}>`,
        papel: 'bucle',
        figura: tipo,
        ordenes: [
          calcular(tipo, 'elemento', campos(tipo), {
            direccion: 'rax',
            registros: ['xmm2', tipo === 'triangulo' ? 'xmm2' : 'xmm1'],
          }),
        ],
      });
    }
  }

  const dentro = modo.llamada === 'generico';
  const visitas = colocarFiguras(obra, crearMonton(obra, MONTON), figuras, planos, {
    porTipo: dentro,
    dentro,
    bytesPorElemento: BYTES_DE_PUNTERO_ANCHO,
    ...(dentro
      ? {}
      : {
          elemento: (objeto: string, tipo: TipoDeFigura) => [
            { papel: 'elemento' as const, desplazamiento: 0, octetos: 8, valor: { hacia: objeto } },
            {
              papel: 'tabla-del-elemento' as const,
              desplazamiento: 8,
              octetos: 8,
              valor: { hacia: `tabla-${tipo}` },
            },
          ],
        }),
  });
  return obra.terminar(visitas, dentro ? null : BYTES_DE_PUNTERO_ANCHO);
}
