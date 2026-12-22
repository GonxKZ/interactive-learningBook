/** La memoria de C: `struct` escritos a mano, con sus punteros a función o con una tabla por figura. */
import { disponerStruct } from '../../comun/c.ts';
import type { Campo } from '../../comun/c.ts';
import { FIGURAS, tiposDe } from '../../comun/figuras.ts';
import type { TipoDeFigura } from '../../comun/figuras.ts';
import { DESTINO, OPERACIONES } from '../tipos.ts';
import type { Configuracion, Modo, Mundo, Orden } from '../tipos.ts';
import { calcular, enMemoria, saltar } from './instrucciones.ts';
import { colocarFiguras, crearMonton } from './monton.ts';
import { camposDePlano, Obra } from './obra.ts';
import type { PalabraDePlano, Plano } from './obra.ts';

type ModoC = Extract<Modo, { lenguaje: 'c' }>;

const MONTON = 0x555555559010;
const CODIGO = 0x555555555200;
const TABLAS = 0x555555557da8;

interface Parte {
  readonly corto: 'forma' | 'nombrado';
  readonly palabras: readonly Pick<PalabraDePlano, 'corto' | 'nombre' | 'papel' | 'valor'>[];
}

/** Los dos `struct` que puede llevar dentro una figura, cada uno con lo suyo. */
function partes(
  tipo: TipoDeFigura,
  { llamada }: ModoC,
  operaciones: readonly string[],
): Readonly<Record<'forma' | 'nombrado', Parte>> {
  const puntero = (corto: string, hacia: string) =>
    ({ corto, nombre: `Puntero a \`${corto}\``, papel: 'funcion', valor: { hacia } }) as const;
  const tabla = (hacia: string) =>
    ({ corto: 'ops', nombre: 'Puntero a la tabla', papel: 'puntero-a-tabla', valor: { hacia } }) as const;
  const dentro = llamada === 'funcion-en-el-objeto';
  return {
    forma: {
      corto: 'forma',
      palabras: dentro
        ? operaciones.map((operacion) => puntero(operacion, `funcion-${tipo}-${operacion}`))
        : [tabla(`tabla-${tipo}`)],
    },
    nombrado: {
      corto: 'nombrado',
      palabras: [
        dentro ? puntero('codigo', 'funcion-codigo') : tabla('tabla-nombrado'),
        { corto: 'id', nombre: 'Campo `id`', papel: 'campo', valor: 'numero-de-objeto' },
      ],
    },
  };
}

function planear(
  tipo: TipoDeFigura,
  modo: ModoC,
  { familia }: Configuracion,
  operaciones: readonly string[],
): Plano {
  const { forma, nombrado } = partes(tipo, modo, operaciones);
  const orden = {
    forma: [forma],
    'forma-y-nombrado': [forma, nombrado],
    'nombrado-y-forma': [nombrado, forma],
  }[familia];
  const { campos } = FIGURAS[tipo];
  const deLasPartes = orden.flatMap(({ corto, palabras }) =>
    palabras.map((palabra) => ({ ...palabra, base: corto })),
  );
  const { campos: colocados, tamano } = disponerStruct([
    ...deLasPartes.map(({ base, corto }): Campo => ({ nombre: `${base}/${corto}`, tipo: 'puntero' })),
    ...campos.map((nombre): Campo => ({ nombre, tipo: 'double' })),
  ]);
  const sitio = (nombre: string): number =>
    colocados.find((campo) => campo.nombre === nombre)?.desplazamiento ?? 0;
  const bases = orden.map(({ corto, palabras }) => ({
    corto,
    nombre: corto === 'forma' ? 'Parte `struct forma`' : 'Parte `struct nombrado`',
    desplazamiento: sitio(`${corto}/${palabras[0]?.corto ?? ''}`),
    tamano: 8 * palabras.length,
  }));
  return {
    tamano,
    bases: bases.length === 1 ? [] : bases,
    palabras: [
      ...deLasPartes.map((palabra) => ({
        ...palabra,
        desplazamiento: sitio(`${palabra.base}/${palabra.corto}`),
        octetos: 8,
      })),
      ...camposDePlano(tipo, sitio),
    ],
    vista: bases.find(({ corto }) => corto === 'forma')?.desplazamiento ?? 0,
  };
}

function bucle({ llamada }: ModoC): readonly Orden[] {
  if (llamada === 'tabla') {
    return [
      {
        tipo: 'leer',
        idea: 'elemento',
        lecturas: [{ registro: 'rdi', base: 'elemento', mas: 0, octetos: 8 }],
        instrucciones: ['mov rdi,QWORD PTR [r12+rbx*8]'],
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
        lecturas: [{ registro: DESTINO, base: 'rax', mas: 0, octetos: 8 }],
        instrucciones: ['call QWORD PTR [rax]'],
      },
      saltar,
    ];
  }
  return [
    {
      tipo: 'leer',
      idea: 'elemento',
      lecturas: [{ registro: 'rax', base: 'elemento', mas: 0, octetos: 8 }],
      copias: { rdi: 'rax' },
      instrucciones: ['mov rax,QWORD PTR [r12+rbx*8]', 'mov rdi,rax'],
    },
    {
      tipo: 'leer',
      idea: 'funcion-del-objeto',
      lecturas: [{ registro: DESTINO, base: 'rax', mas: 0, octetos: 8 }],
      instrucciones: ['call QWORD PTR [rax]'],
    },
    saltar,
  ];
}

export function mundoDeC(franja: string, modo: ModoC, configuracion: Configuracion): Mundo {
  const { figuras, familia } = configuracion;
  const obra = new Obra(franja, CODIGO);
  const operaciones = OPERACIONES.slice(0, configuracion.operaciones);
  const tipos = tiposDe(figuras);
  const directa = modo.llamada === 'directa';
  const planos = {
    circulo: planear(
      'circulo',
      { ...modo, llamada: directa ? 'tabla' : modo.llamada },
      configuracion,
      operaciones,
    ),
    rectangulo: planear(
      'rectangulo',
      { ...modo, llamada: directa ? 'tabla' : modo.llamada },
      configuracion,
      operaciones,
    ),
    triangulo: planear(
      'triangulo',
      { ...modo, llamada: directa ? 'tabla' : modo.llamada },
      configuracion,
      operaciones,
    ),
  };
  const camposDesde = (tipo: TipoDeFigura, principio: number) =>
    planos[tipo].palabras
      .filter(({ papel, base }) => papel === 'campo' && base === undefined)
      .map(({ corto, desplazamiento }) => ({ nombre: corto, mas: desplazamiento - principio }));

  for (const tipo of tipos) {
    for (const operacion of operaciones) {
      obra.funcion(`funcion-${tipo}-${operacion}`, {
        nombre: `${operacion}_${tipo}`,
        papel: 'funcion',
        figura: tipo,
        ordenes: operacion === 'area' ? [calcular(tipo, 'rdi', camposDesde(tipo, planos[tipo].vista))] : [],
      });
    }
  }
  if (familia !== 'forma') {
    obra.funcion('funcion-codigo', {
      nombre: 'codigo_nombrado',
      papel: 'funcion',
      figura: null,
      ordenes: [],
    });
  }
  if (directa) {
    for (const tipo of tipos) {
      obra.funcion(`sumar-${tipo}`, {
        nombre: `sumar_${tipo}s`,
        papel: 'bucle',
        figura: tipo,
        ordenes: [
          {
            tipo: 'leer',
            idea: 'elemento',
            lecturas: [{ registro: 'rax', base: 'elemento', mas: 0, octetos: 8 }],
            instrucciones: [`mov rax,${enMemoria('rdi', 0)}`],
          },
          calcular(tipo, 'rax', camposDesde(tipo, 0)),
        ],
      });
    }
  } else obra.funcion('sumar', { nombre: 'sumar', papel: 'bucle', figura: null, ordenes: bucle(modo) });

  if (modo.llamada !== 'funcion-en-el-objeto') {
    let tabla = TABLAS;
    const escribir = (
      corto: string,
      nombre: string,
      figura: TipoDeFigura | null,
      funciones: readonly (readonly [string, string])[],
    ) => {
      obra.bloque(corto, { nombre, papel: 'tabla', direccion: tabla, tamano: 8 * funciones.length, figura });
      obra.tabla(
        corto,
        funciones.map(([funcion, hacia]) => ({
          corto: funcion,
          nombre: `Dirección de \`${funcion}\``,
          papel: 'funcion',
          valor: { hacia },
        })),
      );
      tabla += 8 * funciones.length;
    };
    for (const tipo of tipos) {
      escribir(
        `tabla-${tipo}`,
        `Tabla de \`${tipo}\``,
        tipo,
        operaciones.map((operacion) => [operacion, `funcion-${tipo}-${operacion}`]),
      );
    }
    if (familia !== 'forma')
      escribir('tabla-nombrado', 'Tabla de `nombrado`', null, [['codigo', 'funcion-codigo']]);
  }

  const visitas = colocarFiguras(obra, crearMonton(obra, MONTON), figuras, planos, {
    porTipo: directa,
    dentro: false,
    bytesPorElemento: 8,
    elemento: (objeto, tipo) => [
      {
        papel: 'elemento',
        desplazamiento: 0,
        octetos: 8,
        // La lista general solo sabe de `struct forma`; la de un tipo, del `struct` entero.
        valor: { hacia: directa || planos[tipo].bases.length === 0 ? objeto : `${objeto}/forma` },
      },
    ],
  });
  return obra.terminar(visitas, 8);
}
