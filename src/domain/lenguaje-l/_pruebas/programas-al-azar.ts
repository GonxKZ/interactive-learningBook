/**
 * Programas de L bien tipados escritos al azar, para comparar las maneras de ejecutar L.
 *
 * El programa sale de una lista de números: cada decisión gasta uno, y cuando se acaban se elige siempre lo
 * más sencillo. Así fast-check sabe encoger un programa que falla sin conocer L, porque le basta con acortar
 * la lista y bajar los números.
 */

type Basico = 'Ent' | 'Num' | 'Bool' | 'Texto';
interface Funcional {
  readonly parametros: readonly Tipo[];
  readonly retorno: Tipo | null;
}
type Tipo = Basico | 'P' | 'Q' | Funcional;

interface Variable {
  readonly nombre: string;
  readonly tipo: Tipo;
  readonly mutable: boolean;
}

const BASICOS = ['Ent', 'Num', 'Bool', 'Texto'] as const;
const CAMPOS: Readonly<Record<'P' | 'Q', readonly (readonly [string, Tipo])[]>> = {
  P: [
    ['a', 'Ent'],
    ['b', 'Num'],
    ['t', 'Texto'],
  ],
  Q: [
    ['p', 'P'],
    ['ok', 'Bool'],
    ['a', 'Ent'],
  ],
};
const ENTEROS = ['0', '1', '2', '3', '7', '64', '4294967296', '3037000500', '9223372036854775807'];
const REALES = [
  '0.0',
  '1.0',
  '0.1',
  '2.5',
  '1.0e21',
  '1.5e-7',
  '5.0e-324',
  '1.7976931348623157e308',
  '1.0e999',
];
const TEXTOS = ['""', '"a"', '"ñ"', '"€𝛼"', '"a\\n\\"\\\\"', `"${'largo '.repeat(12)}"`];
const NOMBRES = ['a', 'b', 'c', 'x', 'y', 'RADIO', 'raiz', 'entorno'];

const escribir = (tipo: Tipo): string =>
  typeof tipo === 'string'
    ? tipo
    : `fn(${tipo.parametros.map(escribir).join(', ')})${tipo.retorno === null ? '' : ` -> ${escribir(tipo.retorno)}`}`;
const iguales = (a: Tipo | null, b: Tipo | null): boolean =>
  (a === null ? '' : escribir(a)) === (b === null ? '' : escribir(b));

class Escritor {
  private readonly cinta: readonly number[];
  private gastados = 0;
  private hasta = 0;
  private readonly ambitos: Variable[][] = [
    [
      { nombre: 'RADIO', tipo: 'Num', mutable: false },
      { nombre: 'raiz', tipo: { parametros: ['Num'], retorno: 'Num' }, mutable: false },
    ],
    [],
  ];

  constructor(cinta: readonly number[]) {
    this.cinta = cinta;
  }

  /** Un número entre 0 y `opciones - 1`. El cero es siempre lo más sencillo. */
  private elegir(opciones: number): number {
    const numero = this.cinta[this.gastados] ?? 0;
    this.gastados += 1;
    return numero % opciones;
  }

  private de<Dato>(lista: readonly Dato[]): Dato {
    const dato = lista[this.elegir(lista.length)];
    if (dato === undefined) throw new RangeError('No hay entre qué elegir');
    return dato;
  }

  private get quedan(): boolean {
    return this.gastados < this.hasta;
  }

  /** Reparte la cinta: cada parte del programa empieza en su trozo, aunque las anteriores no gasten el suyo. */
  private enTrozo<Dato>(desde: number, hasta: number, hacer: () => Dato): Dato {
    this.gastados = Math.floor(this.cinta.length * desde);
    this.hasta = Math.floor(this.cinta.length * hasta);
    return hacer();
  }

  // Los nombres

  private visibles(): readonly Variable[] {
    const vistas = new Map<string, Variable>();
    for (const ambito of this.ambitos) for (const variable of ambito) vistas.set(variable.nombre, variable);
    return Array.from(vistas.values());
  }

  private declarar(tipo: Tipo, mutable: boolean): string {
    const ambito = this.ambitos.at(-1) ?? [];
    const usado = (nombre: string): boolean => ambito.some((variable) => variable.nombre === nombre);
    const elegido = this.de(NOMBRES);
    const nombre = usado(elegido) ? `v${this.gastados}` : elegido;
    ambito.push({ nombre, tipo, mutable });
    return nombre;
  }

  private enAmbito<Dato>(hacer: () => Dato): Dato {
    this.ambitos.push([]);
    const hecho = hacer();
    this.ambitos.pop();
    return hecho;
  }

  // Los tipos

  private tipoDeDatos(): Tipo {
    return this.de([...BASICOS, 'P', 'Q'] as const);
  }

  private tipo(): Tipo {
    if (this.elegir(4) !== 3) return this.tipoDeDatos();
    const parametros = Array.from({ length: this.elegir(3) }, () => this.tipoDeDatos());
    return { parametros, retorno: this.elegir(4) === 3 ? null : this.tipoDeDatos() };
  }

  // Las expresiones

  private expresion(tipo: Tipo, hondura: number): string {
    const variables = this.visibles().filter((variable) => iguales(variable.tipo, tipo));
    const opciones: (() => string)[] = [() => this.sencilla(tipo, hondura)];
    if (variables.length > 0)
      opciones.push(
        () => this.de(variables).nombre,
        () => this.de(variables).nombre,
      );
    if (hondura > 0 && this.quedan) {
      opciones.push(
        () => this.compuesta(tipo, hondura - 1),
        () => this.compuesta(tipo, hondura - 1),
      );
      const llamables = this.visibles().filter(
        (variable) => typeof variable.tipo === 'object' && iguales(variable.tipo.retorno, tipo),
      );
      if (llamables.length > 0) opciones.push(() => this.llamada(this.de(llamables), hondura - 1));
      const conCampo = (['P', 'Q'] as const).flatMap((deQuien) =>
        CAMPOS[deQuien].filter(([, otro]) => iguales(otro, tipo)).map(([campo]) => [deQuien, campo] as const),
      );
      if (conCampo.length > 0) {
        opciones.push(() => {
          const [deQuien, campo] = this.de(conCampo);
          return `(${this.expresion(deQuien, hondura - 1)}).${campo}`;
        });
      }
    }
    return this.de(opciones)();
  }

  private llamada({ nombre, tipo }: Variable, hondura: number): string {
    if (typeof tipo === 'string') throw new TypeError(`${nombre} no es una función`);
    return `${nombre}(${tipo.parametros.map((parametro) => this.expresion(parametro, hondura)).join(', ')})`;
  }

  private sencilla(tipo: Tipo, hondura: number): string {
    if (typeof tipo === 'object') return this.funcion(tipo, hondura);
    switch (tipo) {
      case 'Ent':
        return this.de(ENTEROS);
      case 'Num':
        return this.de(REALES);
      case 'Bool':
        return this.de(['falso', 'cierto']);
      case 'Texto':
        return this.de(TEXTOS);
      case 'P':
      case 'Q': {
        const campos = CAMPOS[tipo].map(
          ([nombre, deCampo]) => `${nombre}: ${this.expresion(deCampo, Math.max(0, hondura - 1))}`,
        );
        return `(${tipo} { ${(this.elegir(2) === 0 ? campos : campos.reverse()).join(', ')} })`;
      }
    }
  }

  private compuesta(tipo: Tipo, hondura: number): string {
    if (typeof tipo === 'object') return this.funcion(tipo, hondura);
    const dos = (operador: string, de: Tipo): string =>
      `(${this.expresion(de, hondura)} ${operador} ${this.expresion(de, hondura)})`;
    const llamar = (nombre: string, ...de: readonly Tipo[]): string =>
      `${nombre}(${de.map((otro) => this.expresion(otro, hondura)).join(', ')})`;
    switch (tipo) {
      case 'Ent':
        return this.de([
          () => dos(this.de(['+', '-', '*', '/', '%']), 'Ent'),
          () => `(-${this.expresion('Ent', hondura)})`,
          () => llamar(this.de(['min', 'max']), 'Ent', 'Ent'),
          () => llamar('abs', 'Ent'),
          () => llamar('ent', 'Num'),
        ])();
      case 'Num':
        return this.de([
          () => dos(this.de(['+', '-', '*', '/', '%']), 'Num'),
          () => `(-${this.expresion('Num', hondura)})`,
          () => llamar(this.de(['min', 'max']), 'Num', 'Num'),
          () => llamar(this.de(['abs', 'suelo']), 'Num'),
          () => llamar('num', 'Ent'),
        ])();
      case 'Bool':
        return this.de([
          () => dos(this.de(['<', '<=', '>', '>=', '==', '!=']), this.de(['Ent', 'Num'] as const)),
          () => dos(this.de(['==', '!=']), this.de(['Bool', 'Texto'] as const)),
          () => dos(this.de(['y', 'o']), 'Bool'),
          () => `(no ${this.expresion('Bool', hondura)})`,
        ])();
      case 'Texto':
        return this.de([() => dos('++', 'Texto'), () => llamar('texto', this.de(BASICOS))])();
      case 'P':
      case 'Q': {
        const cambios = CAMPOS[tipo].filter(() => this.elegir(2) === 1);
        const dados = cambios.length === 0 ? CAMPOS[tipo].slice(0, 1) : cambios;
        const campos = dados.map(([nombre, deCampo]) => `${nombre}: ${this.expresion(deCampo, hondura)}`);
        return `(${this.expresion(tipo, hondura)} con { ${campos.join(', ')} })`;
      }
    }
  }

  private funcion({ parametros, retorno }: Funcional, hondura: number): string {
    return this.enAmbito(() => {
      const escritos = parametros.map((tipo) => `${this.declarar(tipo, false)}: ${escribir(tipo)}`);
      const cuerpo = this.cuerpo(retorno, Math.max(0, hondura - 1));
      return `fn(${escritos.join(', ')})${retorno === null ? '' : ` -> ${escribir(retorno)}`} ${cuerpo}`;
    });
  }

  // Las sentencias

  /** Un bloque que acaba siempre en `devuelve` si la función devuelve algo. */
  private cuerpo(retorno: Tipo | null, hondura: number): string {
    const sentencias = this.sentencias(retorno, hondura);
    const final = retorno === null ? '' : `devuelve ${this.expresion(retorno, hondura)};`;
    return `{\n${sentencias}${final}\n}`;
  }

  private bloque(retorno: Tipo | null, hondura: number): string {
    return this.enAmbito(() => `{\n${this.sentencias(retorno, hondura)}}`);
  }

  private sentencias(retorno: Tipo | null, hondura: number): string {
    const lineas: string[] = [];
    while (this.quedan && this.elegir(8) !== 0) lineas.push(`${this.sentencia(retorno, hondura)}\n`);
    return lineas.join('');
  }

  private ligadura(hondura: number): string {
    const mutable = this.elegir(2) === 1;
    const tipo = mutable ? this.tipoDeDatos() : this.tipo();
    const valor = this.expresion(tipo, hondura);
    const anotacion = this.elegir(3) === 1 ? `: ${escribir(tipo)}` : '';
    return `${mutable ? 'var' : 'sea'} ${this.declarar(tipo, mutable)}${anotacion} = ${valor};`;
  }

  private sentencia(retorno: Tipo | null, hondura: number): string {
    const opciones: (() => string)[] = [
      () => `escribe(${this.expresion('Texto', hondura)});`,
      () => `escribe(texto(${this.expresion(this.de(BASICOS), hondura)}));`,
      () => this.ligadura(hondura),
      () => this.ligadura(hondura),
    ];
    const mutables = this.visibles().filter(({ mutable }) => mutable);
    if (mutables.length > 0) {
      const asignar = (): string => {
        const { nombre, tipo } = this.de(mutables);
        return `${nombre} = ${this.expresion(tipo, hondura)};`;
      };
      opciones.push(asignar, asignar);
    }
    const llamables = this.visibles().filter(({ tipo }) => typeof tipo === 'object');
    if (llamables.length > 0) {
      const llamar = (): string => `${this.llamada(this.de(llamables), hondura)};`;
      opciones.push(llamar, llamar);
    }
    if (hondura > 0) {
      opciones.push(
        () => this.si(retorno, hondura - 1),
        () => this.para(retorno, hondura - 1),
        () => (retorno === null ? 'devuelve;' : `devuelve ${this.expresion(retorno, hondura)};`),
      );
    }
    return this.de(opciones)();
  }

  private si(retorno: Tipo | null, hondura: number): string {
    const partes = [`si ${this.expresion('Bool', hondura)} ${this.bloque(retorno, hondura)}`];
    while (this.elegir(4) === 3) {
      partes.push(`si ${this.expresion('Bool', hondura)} ${this.bloque(retorno, hondura)}`);
    }
    if (this.elegir(2) === 1) partes.push(this.bloque(retorno, hondura));
    return partes.join(' sino ');
  }

  private para(retorno: Tipo | null, hondura: number): string {
    const rango = this.de([
      '0..3',
      '-1..1',
      '2..2',
      '9223372036854775805..9223372036854775807',
      `${this.expresion('Ent', hondura)}..${this.expresion('Ent', hondura)}`,
    ]);
    return this.enAmbito(() => {
      const variable = this.declarar('Ent', false);
      return `para ${variable} en ${rango} {\n${this.sentencias(retorno, hondura)}}`;
    });
  }

  // El programa

  programa(): string {
    const partes = ['estructura P { a: Ent, b: Num, t: Texto }\nestructura Q { p: P, ok: Bool, a: Ent }'];
    this.enTrozo(0, 0.45, () => {
      while (this.quedan && this.elegir(6) !== 0) partes.push(this.declaracion());
    });
    partes.push(this.enTrozo(0.45, 0.8, () => this.enAmbito(() => `fn principal() ${this.cuerpo(null, 3)}`)));
    partes.push(
      this.enTrozo(0.8, 1, () =>
        this.enAmbito(() => {
          this.ambitos.at(-1)?.push({ nombre: 'dt', tipo: 'Num', mutable: false });
          const sentencias = this.sentencias(null, 0);
          const cambios = ['x', 'vx', 'vy'].map((campo) => `${campo}: ${this.expresion('Num', 2)}`);
          return `regla mueve(p: Particula, dt: Num) -> Particula {\n${sentencias}devuelve p con { ${cambios.join(', ')} };\n}`;
        }),
      ),
    );
    return `${partes.join('\n')}\n`;
  }

  private declaracion(): string {
    if (this.elegir(3) === 0) {
      const tipo = this.tipo();
      const valor = this.expresion(tipo, 2);
      return `sea ${this.declarar(tipo, false)} = ${valor};`;
    }
    const parametros = Array.from({ length: this.elegir(3) }, () => this.tipo());
    const retorno = this.elegir(4) === 3 ? null : this.tipo();
    const cabeza: string[] = [];
    const cuerpo = this.enAmbito(() => {
      for (const tipo of parametros) cabeza.push(`${this.declarar(tipo, false)}: ${escribir(tipo)}`);
      return this.cuerpo(retorno, 2);
    });
    const nombre = this.declarar({ parametros, retorno }, false);
    return `fn ${nombre}(${cabeza.join(', ')})${retorno === null ? '' : ` -> ${escribir(retorno)}`} ${cuerpo}`;
  }
}

/** El programa que sale de tomar estas decisiones. */
export const programaDe = (cinta: readonly number[]): string => new Escritor(cinta).programa();
