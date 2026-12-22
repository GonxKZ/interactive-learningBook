/** La memoria de Java: objetos con cabecera, clases con sus tablas y métodos, como en HotSpot 21. */
import { alinear } from '../../comun/c.ts';
import { FIGURAS, tiposDe } from '../../comun/figuras.ts';
import type { TipoDeFigura } from '../../comun/figuras.ts';
import {
  disponerArregloJava,
  disponerObjetoJava,
  ENTRADA_COMPILADA_JAVA,
  INICIO_DE_TABLA_JAVA,
  LARGO_DE_TABLA_JAVA,
  tablaDeInterfaces,
  tablaJava,
  TABLA_DE_OBJECT,
} from '../../comun/java.ts';
import type { ClaseJava, MetodoJava, PalabraDeInterfaz } from '../../comun/java.ts';
import { DESTINO, OPERACIONES } from '../tipos.ts';
import type { Configuracion, Familia, Modo, Mundo, Orden, Visita } from '../tipos.ts';
import { calcular, enHexadecimal, enMemoria, saltar } from './instrucciones.ts';
import { camposDePlano, numerar, Obra } from './obra.ts';
import type { PalabraDePlano, Plano } from './obra.ts';

type ModoJava = Extract<Modo, { lenguaje: 'java' }>;

const MONTON = 0x63c72ef80;
const CODIGO = 0x7fffe0340600;
/** La JVM pide aparte, con `malloc`, el par de interfaces que se busca. */
const BUSQUEDA = 0x7fffd8114650;
/** A esta dirección se le suman los cuatro bytes de cada cabecera para llegar a la clase. */
const BASE_DE_CLASES = 0x7fff73000000;
const CLASES = 0x7fff74001a10;
const METODOS = 0x7fff6f401df8;
const METODOS_DE_OBJECT = 0x7fff6e0a1450;
const TAMANO_DE_METODO = 0x58;
const BYTES_DE_REFERENCIA = 4;
/** Un objeto recién creado, sin candado, sin código hash y con edad cero. */
const MARCA = 1;

/**
 * Java no tiene herencia múltiple: de las dos familias, la primera es la madre y la segunda, una
 * interfaz. Si `Forma` va en segundo lugar, la llamada pasa por la tabla de interfaces.
 */
function jerarquia(
  tipo: TipoDeFigura,
  familia: Familia,
  operaciones: readonly string[],
  cerrada: boolean,
): readonly ClaseJava[] {
  const { clase, campos } = FIGURAS[tipo];
  const publicos = (nombres: readonly string[]) =>
    nombres.map((nombre): MetodoJava => ({ nombre, acceso: 'public' }));
  const suyos = campos.map((nombre) => ({ nombre, tipo: 'double' }) as const);
  const id = { nombre: 'id', tipo: 'long' } as const;
  const madre: ClaseJava =
    familia === 'nombrado-y-forma'
      ? { nombre: 'Nombrado', padre: null, campos: [id], metodos: publicos(['codigo']) }
      : { nombre: 'Forma', padre: null, campos: [], metodos: publicos(operaciones) };
  const conId = familia === 'forma-y-nombrado';
  return [
    madre,
    {
      nombre: clase,
      padre: madre.nombre,
      campos: conId ? [id, ...suyos] : suyos,
      metodos: publicos(conId ? [...operaciones, 'codigo'] : operaciones),
      final: cerrada,
    },
  ];
}

function planear(tipo: TipoDeFigura, clases: readonly ClaseJava[]): Plano {
  const { clase } = FIGURAS[tipo];
  const { tamano, campos } = disponerObjetoJava(clases, clase);
  const conocidas: readonly PalabraDePlano[] = [
    {
      corto: 'marca',
      nombre: 'Palabra de marca',
      papel: 'marca',
      desplazamiento: 0,
      octetos: 8,
      valor: { entero: MARCA },
    },
    {
      corto: 'clase',
      nombre: 'Puntero a la clase',
      papel: 'clase',
      desplazamiento: 8,
      octetos: 4,
      valor: { hacia: `clase-${tipo}`, mas: 0 - BASE_DE_CLASES },
    },
    ...campos
      .filter(({ nombre }) => nombre === 'id')
      .map(({ desplazamiento }): PalabraDePlano => ({
        corto: 'id',
        nombre: 'Campo `id`',
        papel: 'campo',
        desplazamiento,
        octetos: 8,
        valor: 'numero-de-objeto',
      })),
    ...camposDePlano(tipo, (campo) => campos.find(({ nombre }) => nombre === campo)?.desplazamiento ?? 0),
  ];
  let hasta = 0;
  const huecos: PalabraDePlano[] = [];
  for (const { desplazamiento, octetos } of conocidas) {
    if (desplazamiento > hasta) {
      huecos.push({
        corto: 'relleno',
        nombre: 'Relleno',
        papel: 'relleno',
        desplazamiento: hasta,
        octetos: desplazamiento - hasta,
        valor: { entero: 0 },
      });
    }
    hasta = desplazamiento + octetos;
  }
  return { tamano, bases: [], palabras: [...conocidas, ...huecos], vista: 0 };
}

const LEER_ELEMENTO: Orden = {
  tipo: 'leer',
  idea: 'elemento-comprimido',
  lecturas: [{ registro: 'rsi', base: 'elemento', mas: 0, octetos: 4, escala: 8 }],
  instrucciones: ['mov r10d,DWORD PTR [r11+rbp*4+0x10]', 'mov rsi,r10', 'shl rsi,0x3'],
};

const LEER_ENTRADA: Orden = {
  tipo: 'leer',
  idea: 'entrada',
  lecturas: [{ registro: DESTINO, base: 'rbx', mas: ENTRADA_COMPILADA_JAVA, octetos: 8 }],
  instrucciones: [`jmp ${enMemoria('rbx', ENTRADA_COMPILADA_JAVA)}`],
};

/**
 * El bucle no hace las lecturas que faltan: llama a un trozo de código de la JVM que comparten todas las
 * llamadas del mismo tipo. Si va por una interfaz, antes le deja en `rax` dónde está lo que se busca.
 */
const llamarAlReparto = (reparto: number, busqueda: number | null): readonly Orden[] => [
  LEER_ELEMENTO,
  {
    tipo: 'saltar',
    a: reparto,
    ...(busqueda === null ? {} : { valores: { rax: busqueda } }),
    instrucciones: [
      ...(busqueda === null ? [] : [`movabs rax,${enHexadecimal(busqueda)}`]),
      `call ${enHexadecimal(reparto)}`,
    ],
  },
];

/** Por la tabla de métodos: el hueco se sabe al compilar. */
function porTabla(hueco: number): readonly Orden[] {
  const donde = INICIO_DE_TABLA_JAVA + 8 * hueco;
  return [
    {
      tipo: 'leer',
      idea: 'clase',
      lecturas: [{ registro: 'rax', base: 'rsi', mas: 8, octetos: 4, suma: BASE_DE_CLASES }],
      instrucciones: [
        'mov eax,DWORD PTR [rsi+0x8]',
        `movabs r10,${enHexadecimal(BASE_DE_CLASES)}`,
        'add rax,r10',
      ],
    },
    {
      tipo: 'leer',
      idea: 'metodo',
      lecturas: [{ registro: 'rbx', base: 'rax', mas: donde, octetos: 8 }],
      instrucciones: [`mov rbx,${enMemoria('rax', donde)}`],
    },
    LEER_ENTRADA,
    saltar,
  ];
}

/** Por la tabla de interfaces: hay que encontrarla detrás de la de métodos y buscar en ella. */
const POR_INTERFAZ: readonly Orden[] = [
  {
    tipo: 'leer',
    idea: 'clase-e-interfaz',
    lecturas: [
      { registro: 'r14', base: 'rax', mas: 8, octetos: 8 },
      { registro: 'rax', base: 'rax', mas: 0, octetos: 8 },
      { registro: 'r10', base: 'rsi', mas: 8, octetos: 4, suma: BASE_DE_CLASES },
    ],
    instrucciones: [
      'mov r14,QWORD PTR [rax+0x8]',
      'mov rax,QWORD PTR [rax]',
      'mov r10d,DWORD PTR [rsi+0x8]',
      `movabs r11,${enHexadecimal(BASE_DE_CLASES)}`,
      'add r10,r11',
    ],
  },
  {
    tipo: 'leer',
    idea: 'largo',
    lecturas: [{ registro: 'r11', base: 'r10', mas: LARGO_DE_TABLA_JAVA, octetos: 4 }],
    instrucciones: [`mov r11d,${enMemoria('r10', LARGO_DE_TABLA_JAVA, 'DWORD')}`],
  },
  {
    tipo: 'leer',
    idea: 'pareja',
    lecturas: [
      { registro: 'rbx', base: 'r10', indice: 'r11', mas: INICIO_DE_TABLA_JAVA, octetos: 8 },
      { registro: 'r13', base: 'r10', indice: 'r11', mas: INICIO_DE_TABLA_JAVA + 8, octetos: 4 },
    ],
    instrucciones: [
      `mov rbx,${enMemoria('r10+r11*8', INICIO_DE_TABLA_JAVA)}`,
      `lea r11,[r10+r11*8+${enHexadecimal(INICIO_DE_TABLA_JAVA + 16)}]`,
      'mov r13d,DWORD PTR [r11-0x8]',
    ],
  },
  {
    tipo: 'leer',
    idea: 'metodo-de-interfaz',
    lecturas: [{ registro: 'rbx', base: 'r10', sumando: 'r13', mas: 0, octetos: 8 }],
    instrucciones: ['mov rbx,QWORD PTR [r10+r13*1]'],
  },
  LEER_ENTRADA,
  saltar,
];

export function mundoDeJava(franja: string, modo: ModoJava, configuracion: Configuracion): Mundo {
  const { figuras, familia } = configuracion;
  const obra = new Obra(franja, CODIGO);
  const operaciones = OPERACIONES.slice(0, configuracion.operaciones);
  const tipos = tiposDe(figuras);
  const cerrada = modo.llamada === 'final';
  const interfaz = familia === 'forma' ? null : familia === 'forma-y-nombrado' ? 'Nombrado' : 'Forma';
  const deInterfaz = interfaz === 'Forma' ? operaciones : ['codigo'];
  const clasesDe = (tipo: TipoDeFigura) => jerarquia(tipo, familia, operaciones, cerrada);
  const planos = {
    circulo: planear('circulo', clasesDe('circulo')),
    rectangulo: planear('rectangulo', clasesDe('rectangulo')),
    triangulo: planear('triangulo', clasesDe('triangulo')),
  };
  const campos = (tipo: TipoDeFigura) =>
    planos[tipo].palabras
      .filter(({ corto }) => FIGURAS[tipo].campos.includes(corto))
      .map(({ corto, desplazamiento }) => ({ nombre: corto, mas: desplazamiento }));

  // El código compilado y los métodos que llevan a él.
  let metodo = METODOS;
  const escribirMetodo = (
    corto: string,
    nombre: string,
    figura: TipoDeFigura | null,
    ordenes: readonly Orden[],
  ) => {
    obra.funcion(`funcion-${corto}`, { nombre, papel: 'funcion', figura, ordenes });
    obra.bloque(`metodo-${corto}`, {
      nombre: `Método \`${nombre}\``,
      papel: 'metodo',
      direccion: metodo,
      tamano: TAMANO_DE_METODO,
      figura,
    });
    obra.palabra(`metodo-${corto}`, {
      corto: 'entrada',
      nombre: 'Entrada al código compilado',
      papel: 'entrada',
      desplazamiento: ENTRADA_COMPILADA_JAVA,
      octetos: 8,
      valor: { hacia: `funcion-${corto}` },
    });
    metodo += TAMANO_DE_METODO;
  };
  for (const tipo of tipos) {
    const { clase } = FIGURAS[tipo];
    for (const operacion of operaciones) {
      escribirMetodo(
        `${tipo}-${operacion}`,
        `${clase}.${operacion}`,
        tipo,
        operacion === 'area' ? [calcular(tipo, 'rsi', campos(tipo), { prefijo: 'v' })] : [],
      );
    }
    if (familia === 'forma-y-nombrado') escribirMetodo(`${tipo}-codigo`, `${clase}.codigo`, tipo, []);
  }
  if (familia === 'nombrado-y-forma') escribirMetodo('codigo', 'Nombrado.codigo', null, []);
  const metodoDe = (tipo: TipoDeFigura, nombre: string): string =>
    nombre === 'codigo' && familia === 'nombrado-y-forma' ? 'metodo-codigo' : `metodo-${tipo}-${nombre}`;

  // Las clases, con sus dos tablas pegadas.
  let clase = CLASES;
  if (interfaz !== null) {
    obra.bloque('interfaz', {
      nombre: `La interfaz \`${interfaz}\``,
      papel: 'descripcion',
      direccion: clase,
      tamano: INICIO_DE_TABLA_JAVA,
      figura: null,
    });
    clase += INICIO_DE_TABLA_JAVA;
  }
  for (const tipo of tipos) {
    const { clase: nombre } = FIGURAS[tipo];
    const corto = `clase-${tipo}`;
    const { entradas } = tablaJava(clasesDe(tipo), nombre);
    const segunda = tablaDeInterfaces(
      entradas.length,
      interfaz === null ? [] : [{ nombre: interfaz, metodos: deInterfaz }],
    );
    const tamano = INICIO_DE_TABLA_JAVA + 8 * (entradas.length + segunda.length);
    obra.bloque(corto, {
      nombre: `La clase \`${nombre}\``,
      papel: 'clase',
      direccion: clase,
      tamano,
      figura: tipo,
    });
    obra.palabra(corto, {
      corto: 'largo',
      nombre: 'Huecos de la tabla',
      papel: 'largo',
      desplazamiento: LARGO_DE_TABLA_JAVA,
      octetos: 4,
      valor: { entero: entradas.length },
    });
    entradas.forEach((entrada, hueco) => {
      const heredado = entrada.clase === 'Object';
      obra.palabra(corto, {
        corto: `hueco-${hueco}`,
        nombre: `Hueco ${hueco}, \`${entrada.metodo}\``,
        papel: heredado ? 'heredado' : 'metodo',
        desplazamiento: INICIO_DE_TABLA_JAVA + 8 * hueco,
        octetos: 8,
        valor: heredado
          ? {
              entero:
                METODOS_DE_OBJECT +
                TAMANO_DE_METODO * TABLA_DE_OBJECT.findIndex((uno) => uno === entrada.metodo),
            }
          : { hacia: metodoDe(tipo, entrada.metodo) },
      });
    });
    segunda.forEach((palabra, posicion) => {
      obra.palabra(corto, {
        ...escribirPalabra(palabra, posicion, (deCual) => metodoDe(tipo, deCual)),
        desplazamiento: INICIO_DE_TABLA_JAVA + 8 * (entradas.length + posicion),
        octetos: 8,
      });
    });
    clase += tamano;
  }

  const escribirBucle = (reparto: readonly Orden[], busqueda: number | null): void => {
    obra.funcion('reparto', { nombre: 'El reparto', papel: 'reparto', figura: null, ordenes: reparto });
    obra.funcion('sumar', {
      nombre: 'sumar(Forma[])',
      papel: 'bucle',
      figura: null,
      ordenes: llamarAlReparto(obra.direccionDe('reparto'), busqueda),
    });
  };
  if (cerrada) {
    for (const tipo of tipos) {
      obra.funcion(`sumar-${tipo}`, {
        nombre: `sumar(${FIGURAS[tipo].clase}[])`,
        papel: 'bucle',
        figura: tipo,
        ordenes: [
          {
            tipo: 'leer',
            idea: 'elemento-comprimido',
            lecturas: [{ registro: 'rcx', base: 'elemento', mas: 0, octetos: 4, escala: 8 }],
            instrucciones: ['mov ecx,DWORD PTR [rsi+r9*4+0x10]'],
          },
          calcular(tipo, 'rcx', campos(tipo), { prefijo: 'v', direccion: 'r12+rcx*8' }),
        ],
      });
    }
  } else if (familia === 'nombrado-y-forma') {
    obra.bloque('busqueda', {
      nombre: 'Lo que se busca',
      papel: 'busqueda',
      direccion: BUSQUEDA,
      tamano: 16,
      figura: null,
    });
    obra.tabla('busqueda', [
      {
        corto: 'declara',
        nombre: 'Interfaz que declara el método',
        papel: 'interfaz-que-declara',
        valor: { hacia: 'interfaz' },
      },
      {
        corto: 'llamada',
        nombre: 'Interfaz de la llamada',
        papel: 'interfaz-de-la-llamada',
        valor: { hacia: 'interfaz' },
      },
    ]);
    escribirBucle(POR_INTERFAZ, obra.direccionDe('busqueda'));
  } else {
    escribirBucle(porTabla(TABLA_DE_OBJECT.length), null);
  }

  return obra.terminar(colocarEnElMonton(obra, configuracion, planos, cerrada), BYTES_DE_REFERENCIA);
}

function escribirPalabra(
  palabra: PalabraDeInterfaz,
  posicion: number,
  metodoDe: (metodo: string) => string,
): Pick<Parameters<Obra['palabra']>[1], 'corto' | 'nombre' | 'papel' | 'valor'> {
  switch (palabra.tipo) {
    case 'interfaz':
      return {
        corto: 'interfaz',
        nombre: `Interfaz \`${palabra.interfaz}\``,
        papel: 'interfaz',
        valor: { hacia: 'interfaz' },
      };
    case 'desde':
      return {
        corto: 'desde',
        nombre: `Dónde empieza \`${palabra.interfaz}\``,
        papel: 'desde',
        valor: { entero: palabra.valor },
      };
    case 'fin':
      return {
        corto: `fin-${posicion}`,
        nombre: 'Fin de las interfaces',
        papel: 'fin',
        valor: { entero: 0 },
      };
    case 'metodo':
      return {
        corto: `interfaz-${palabra.metodo}`,
        nombre: `\`${palabra.metodo}\` de \`${palabra.interfaz}\``,
        papel: 'metodo',
        valor: { hacia: metodoDe(palabra.metodo) },
      };
  }
}

/** Los arreglos y los objetos van seguidos en el trozo de montón que tiene reservado cada hilo. */
function colocarEnElMonton(
  obra: Obra,
  { figuras }: Configuracion,
  planos: Readonly<Record<TipoDeFigura, Plano>>,
  porTipo: boolean,
): readonly Visita[] {
  let libre = MONTON;
  const reservar = (bytes: number): number => {
    const direccion = libre;
    libre += alinear(bytes, 8);
    return direccion;
  };
  const numeradas = numerar(figuras);
  const listas = porTipo
    ? tiposDe(figuras).map((tipo) => ({
        corto: `lista-${tipo}`,
        nombre: `Lista de \`${FIGURAS[tipo].clase}\``,
        figura: tipo,
        bucle: `sumar-${tipo}`,
        suyas: numeradas.filter((figura) => figura.tipo === tipo),
      }))
    : [{ corto: 'lista', nombre: 'La lista', figura: null, bucle: 'sumar', suyas: numeradas }];
  for (const { corto, nombre, figura, suyas } of listas) {
    const { tamano } = disponerArregloJava('referencia', suyas.length);
    const direccion = reservar(tamano);
    obra.bloque(corto, { nombre, papel: 'lista', direccion, tamano, figura });
    obra.palabra(corto, {
      corto: 'marca',
      nombre: 'Palabra de marca',
      papel: 'marca',
      desplazamiento: 0,
      octetos: 8,
      valor: { entero: MARCA },
    });
    obra.palabra(corto, {
      corto: 'clase',
      nombre: 'Puntero a la clase',
      papel: 'clase',
      desplazamiento: 8,
      octetos: 4,
      valor: { entero: CLASES - 0x400 - BASE_DE_CLASES },
    });
    obra.palabra(corto, {
      corto: 'longitud',
      nombre: 'Longitud',
      papel: 'longitud',
      desplazamiento: 12,
      octetos: 4,
      valor: { entero: suyas.length },
    });
  }
  for (const { numero, ...figura } of numeradas) {
    const plano = planos[figura.tipo];
    obra.objeto(`objeto-${numero}`, numero, figura, { plano, direccion: reservar(plano.tamano) });
  }
  return listas.flatMap(({ corto, suyas, bucle }) => {
    const { base, tamano } = disponerArregloJava('referencia', suyas.length);
    const fin = base + BYTES_DE_REFERENCIA * suyas.length;
    if (fin < tamano) {
      obra.palabra(corto, {
        corto: 'relleno',
        nombre: 'Relleno',
        papel: 'relleno',
        desplazamiento: fin,
        octetos: tamano - fin,
        valor: { entero: 0 },
      });
    }
    return suyas.map(({ numero, ...figura }, posicion): Visita => {
      const objeto = `objeto-${numero}`;
      const desplazamiento = base + BYTES_DE_REFERENCIA * posicion;
      obra.palabra(corto, {
        corto: String(posicion + 1),
        nombre: `Elemento ${posicion + 1}`,
        papel: 'elemento',
        desplazamiento,
        octetos: BYTES_DE_REFERENCIA,
        valor: { comprimida: objeto },
      });
      return {
        objeto: obra.id(objeto),
        figura,
        elemento: obra.direccionDe(corto) + desplazamiento,
        bucle: obra.id(bucle),
        principio: obra.direccionDe(objeto),
      };
    });
  });
}
