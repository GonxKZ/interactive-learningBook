/**
 * Líneas de las que hay en los programas del libro, con lo que contestaría quien las tiene delante. Cada una llega a su
 * oficio o se sale del atlas. Que salga otro es lo peor que puede hacer la clave, porque el lector no tiene cómo saberlo.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SIMBOLOS } from './estado.ts';
import type { Simbolo } from './estado.ts';
import { CLAVE, FUERA, SE_ESCRIBE } from './oficios.ts';
import type { Destino, Pregunta } from './oficios.ts';

/** La línea, con el símbolo entre comillas, lo que se contesta y a dónde hay que llegar. */
type Caso = readonly [linea: string, respuestas: readonly string[], llega: Destino];

const NADA = 'Nada de eso';
const TIPO = 'Un tipo, `auto` o `const`';
const FUNCION = 'Una función que se declara, o su `const`';
const PALABRA = 'Otra palabra del lenguaje';
const UN_TIPO = 'Un tipo, como `int`, o su `const`';
const SENTENCIA = '`if`, `for`, `while`, `switch` o `constexpr`';
const POR_DONDE = ['Un valor', 'Dos iguales'];
const REQUISITO = 'Una llave que se cierra en un `requires`, o su `noexcept`';
const VARIOS = 'Un tipo o `auto`, con `&` o sin él';

const CASOS: Readonly<Record<Simbolo, readonly Caso[]>> = {
  asterisco: [
    ['int«*» p', ['Un tipo, o `const`'], 'asterisco_puntero'],
    ['char const«*» nombre', ['Un tipo, o `const`'], 'asterisco_puntero'],
    ['char*«*» argumentos', [NADA, 'Un nombre que se presenta, o nada'], 'asterisco_puntero'],
    ['int («*»f)(int&&);', [NADA, 'Un nombre que se presenta, o nada'], 'asterisco_puntero'],
    ['std::map<int, void («*»)()> pasos;', [NADA, 'Un nombre que se presenta, o nada'], 'asterisco_puntero'],
    ['n «*» 7', ['Un valor', 'Números'], 'asterisco_producto'],
    ['a «*» b', ['Un valor', 'Alguno es de una clase'], 'asterisco_sobrecargado'],
    ['«*»p', [NADA, 'Un puntero'], 'asterisco_indireccion'],
    ['int z = a * «*»b;', [NADA, 'Un puntero'], 'asterisco_indireccion'],
    ['auto [x, y] = g(«*»p);', [NADA, 'Un puntero'], 'asterisco_indireccion'],
    ['if («*»it == clave)', [NADA, 'Un objeto de una clase'], 'asterisco_a_traves'],
    ['«*»this', [NADA, 'La palabra `this`'], 'asterisco_this'],
    ['Flecha operator«*»(Flecha a, Flecha b)', ['La palabra `operator`, o un punto'], FUERA],
    ['(p.«*»uno)(1)', ['La palabra `operator`, o un punto'], FUERA],
  ],
  ampersand: [
    ['int«&» alias = n', [TIPO], 'ampersand_referencia'],
    ['for (auto«&» m : medidas)', [TIPO], 'ampersand_referencia'],
    ['Punto const«&» p', [TIPO], 'ampersand_referencia'],
    ['float («&»x)[16]', [NADA, 'Delante de un nombre que se presenta, o de nada'], 'ampersand_referencia'],
    [
      'es<int const («&»)[3]>',
      [NADA, 'Delante de un nombre que se presenta, o de nada'],
      'ampersand_referencia',
    ],
    ['«&»n', [NADA, 'Delante de algo que ya existe'], 'ampersand_direccion'],
    ['h(«&»m[1]);', [NADA, 'Delante de algo que ya existe'], 'ampersand_direccion'],
    ['n «&» 10', ['Un valor'], 'ampersand_bits'],
    ['void usar() «&»', [FUNCION], 'ampersand_calificador'],
    ['std::string const& nombre() const«&» {', [FUNCION], 'ampersand_calificador'],
    ['[«&»]', [NADA, 'Entre los corchetes de una lambda'], 'ampersand_captura'],
    ['[n, «&»total]', [NADA, 'Entre los corchetes de una lambda'], 'ampersand_captura'],
    ['Nada operator«&»() const', ['La palabra `operator`'], FUERA],
  ],
  dobles: [
    ['n > 0 «&&» n < 10', ['Un valor, o un concepto'], 'dobles_logico'],
    ['v.empty() «&&» !fin', ['Un valor, o un concepto'], 'dobles_logico'],
    ['requires Entero<T> «&&» Corto<T>', ['Un valor, o un concepto'], 'dobles_logico'],
    ['int«&&» temporal', [TIPO, 'Cualquier otro'], 'dobles_rvalue'],
    ['T«&&» nota', [TIPO, 'La `T` recién deducida, o `auto`'], 'dobles_reenvio'],
    [
      '[&](auto«&&»... xs) { return n + (xs + ...); }',
      [TIPO, 'La `T` recién deducida, o `auto`'],
      'dobles_reenvio',
    ],
    ['void usar() «&&»', [FUNCION], 'dobles_calificador'],
    ['std::string const&& valor() const «&&» {', [FUNCION], 'dobles_calificador'],
    ['Permiso operator«&&»(Permiso x, Permiso y)', [NADA], FUERA],
    ['(... «&&» es_par(n))', [NADA], FUERA],
  ],
  angulos: [
    ['2 «<» 3', ['Un valor', 'Uno'], 'angulos_comparar'],
    ['1 «<<» 4', [...POR_DONDE, 'Por un entero'], 'angulos_desplazar'],
    ['40 «>>» 2', [...POR_DONDE, 'Por un entero'], 'angulos_desplazar'],
    ['std::cout << "hay " «<<» n', [...POR_DONDE, 'Por un objeto, como `std::cout`'], 'angulos_sobrecargado'],
    ['std::cin «>>» nombre;', [...POR_DONDE, 'Por un objeto, como `std::cout`'], 'angulos_sobrecargado'],
    ['std::vector«<»int>', ['El nombre de una plantilla, o un tipo'], 'angulos_argumentos'],
    ['std::vector<std::vector<int«>>» v;', ['El nombre de una plantilla, o un tipo'], 'angulos_argumentos'],
    [
      'std::vector<std::array<int, 3«>>» v;',
      [...POR_DONDE, 'No es una cuenta, y cierran dos listas'],
      'angulos_argumentos',
    ],
    ['static_cast«<»int>(3.9)', ['`static_cast`, o una parecida'], 'angulos_cast'],
    ['template «<»typename T>', ['`template`, o los corchetes de una lambda'], 'angulos_parametros'],
    ['[]«<»typename T>(T a) {', ['`template`, o los corchetes de una lambda'], 'angulos_parametros'],
    ['caja.template multiplicar«<»3>(n)', ['Un nombre con `template` delante'], 'angulos_con_template'],
    ['bool operator«<»(Ficha otra) const', [NADA], FUERA],
    ['#include «<»vector>', [NADA], FUERA],
  ],
  corchetes: [
    ['«[[»nodiscard]]', ['Cualquier cosa, pero son dos: `[[ ]]`'], 'corchetes_atributo'],
    ['int x «[[»indeterminate]];', ['Cualquier cosa, pero son dos: `[[ ]]`'], 'corchetes_atributo'],
    ['notas«[»1]', ['Un valor', 'Un índice'], 'corchetes_indice'],
    ['h(&m«[»1]);', ['Un valor', 'Un índice'], 'corchetes_indice'],
    ['tablero«[»1, 2]', ['Un valor', 'Varios, con comas'], 'corchetes_varios_indices'],
    ['int notas«[»3]', ['Un nombre que se presenta', 'En otro sitio'], 'corchetes_array'],
    [
      'int main(int cuantos, char* argumentos«[»])',
      ['Un nombre que se presenta', 'Entre los parámetros de una función'],
      'corchetes_parametro',
    ],
    ['auto «[»primera, segunda, tercera] = notas', ['`auto`, con `&` o sin él'], 'corchetes_ligadura'],
    ['for (auto const& «[»nombre, edad] : edades)', ['`auto`, con `&` o sin él'], 'corchetes_ligadura'],
    ['auto «[»x, y] = g(*p);', ['`auto`, con `&` o sin él'], 'corchetes_ligadura'],
    ['new int«[»4]', ['Un tipo', 'La palabra `new`'], 'corchetes_new'],
    ['std::unique_ptr<int«[»]>', ['Un tipo', 'Otra cosa'], 'corchetes_en_un_tipo'],
    ['delete«[»] pedidos', ['La palabra `delete`'], 'corchetes_delete'],
    ['«[»](int a, int b) { … }', [NADA, '`(`, `{` o `<`'], 'corchetes_lambda'],
    ['std::jthread t{«[»&] { trabajar(); }};', [NADA, '`(`, `{` o `<`'], 'corchetes_lambda'],
    ['«[»&](auto&&... xs) { return n + (xs + ...); }', [NADA, '`(`, `{` o `<`'], 'corchetes_lambda'],
    ['int& operator«[»](int i)', ['La palabra `operator`, o `new`'], FUERA],
    ['void* operator new«[»](std::size_t n)', ['La palabra `operator`, o `new`'], FUERA],
    ['cosa.«[»:m:]', [NADA, 'Otra cosa'], FUERA],
  ],
  parentesis: [
    ['triple«(»a)', ['Una función a la que se llama'], 'parentesis_llamar'],
    ['h«(»&m[1]);', ['Una función a la que se llama'], 'parentesis_llamar'],
    ['maneras[i]«(»x)', ['Una función a la que se llama'], 'parentesis_llamar'],
    ['int triple«(»int n);', ['Un nombre que se presenta', 'Tipos, o nada'], 'parentesis_declarar'],
    ['int main«(») {', ['Un nombre que se presenta', 'Tipos, o nada'], 'parentesis_declarar'],
    [
      'Pieza«(»int f) : fila(f) {}',
      ['Un constructor, o uno de sus miembros', 'Tipos, o nada'],
      'parentesis_declarar',
    ],
    ['explicit operator bool«(») const', [UN_TIPO, 'Nada, y delante pone `operator`'], 'parentesis_declarar'],
    ['int a«(»2);', ['Un nombre que se presenta', 'Valores'], 'parentesis_inicializar'],
    [
      'Pieza(int f) : fila«(»f) {}',
      ['Un constructor, o uno de sus miembros', 'Valores'],
      'parentesis_inicializar',
    ],
    [
      'std::unique_lock<std::mutex>«(»cerrojo);',
      [UN_TIPO, 'Solo un nombre, y la línea acaba ahí'],
      'parentesis_de_mas',
    ],
    ['double«(»n) / 2', [UN_TIPO, 'Valores, o nada'], 'parentesis_sin_nombre'],
    ['throw Fallo«(»);', [UN_TIPO, 'Valores, o nada'], 'parentesis_sin_nombre'],
    ['std::function<int«(»bool)>', [UN_TIPO, 'Tipos'], 'parentesis_en_un_tipo'],
    ['int (*f)«(»int&&);', [NADA, 'Tipos, y justo delante `(*f)`'], 'parentesis_en_un_tipo'],
    ['int «(»*f)(int&&);', [UN_TIPO, 'Un `*` o un `&`, con nombre o sin él'], 'parentesis_atar'],
    ['float «(»&x)[16]', [UN_TIPO, 'Un `*` o un `&`, con nombre o sin él'], 'parentesis_atar'],
    ['int const «(»&x)[3]', [UN_TIPO, 'Un `*` o un `&`, con nombre o sin él'], 'parentesis_atar'],
    ['while «(»quedan > 0)', [PALABRA, SENTENCIA], 'parentesis_sentencia'],
    ['if constexpr «(»sizeof(T) == 1)', [PALABRA, SENTENCIA], 'parentesis_sentencia'],
    ['static_cast<int>«(»3.9)', [PALABRA, '`static_cast`, o una parecida'], 'parentesis_cast'],
    ['sizeof«(»int)', [PALABRA, '`sizeof`, `decltype` o parecida'], 'parentesis_medir'],
    ['decltype«(»a) otra;', [PALABRA, '`sizeof`, `decltype` o parecida'], 'parentesis_medir'],
    ['static_assert«(»N > 0);', [PALABRA, '`static_assert` o `noexcept`'], 'parentesis_al_compilar'],
    [
      'void f() noexcept«(»noexcept(g()));',
      [PALABRA, '`static_assert` o `noexcept`'],
      'parentesis_al_compilar',
    ],
    ['catch «(»int e)', [PALABRA, '`catch`'], 'parentesis_catch'],
    ['requires«(»T a, T b)', [PALABRA, '`requires`, y detrás hay llaves'], 'parentesis_requires'],
    [
      'return «(»a + b) / 2;',
      [PALABRA, '`return`, `throw` o `case`', 'Otra cuenta, o un valor'],
      'parentesis_agrupar',
    ],
    ['alignas«(»64) int turno;', [PALABRA, 'Otra'], FUERA],
    ['bool operator«(»)(int a, int b)', [PALABRA, 'Otra'], FUERA],
    ['[]«(»int a, int b) { … }', ['Los corchetes de una lambda'], 'parentesis_lambda'],
    ['decltype(«(»a))', ['El otro paréntesis de `decltype`'], 'parentesis_decltype'],
    ['«(»a + 1) * 2', [NADA, 'Otra cuenta, o un valor'], 'parentesis_agrupar'],
    ['«(»xs + ...)', [NADA, 'Una cuenta con `...`'], 'parentesis_pliegue'],
    ['«(»int)3.9', [NADA, 'Solo un tipo, y detrás de `)` un valor'], 'parentesis_molde'],
    ['bool operator()«(»int a, int b)', [NADA, NADA], FUERA],
  ],
  llaves: [
    ['int main() «{» … }', ['De una función, un constructor o una lambda'], 'llaves_funcion'],
    ['[&] «{» … }', ['De una función, un constructor o una lambda'], 'llaves_funcion'],
    ['int talla() const «{»', ['De una función, un constructor o una lambda'], 'llaves_funcion'],
    ['auto talla() -> int «{»', ['De una función, un constructor o una lambda'], 'llaves_funcion'],
    ['Pieza(int f) : fila{f} «{»}', ['De una función, un constructor o una lambda'], 'llaves_funcion'],
    ['struct Pieza «{» … };', ['De `struct`, `class` o `union`'], 'llaves_clase'],
    ['class Peon : public Pieza «{»', ['De `struct`, `class` o `union`'], 'llaves_clase'],
    ['enum class Palo : char «{»', ['De `enum`'], 'llaves_enumeracion'],
    ['namespace taller «{» … }', ['De `namespace`'], 'llaves_espacio'],
    ['requires(T t) «{» t.nombre; }', ['De `requires`, o dentro de él'], 'llaves_requisitos'],
    ['«{» t.size() } -> std::convertible_to<int>;', ['De `requires`, o dentro de él'], 'llaves_requisitos'],
    ...[
      'for (…) «{» … }',
      '«{» int n = 2; … }',
      'while (quedan) «{»',
      'do «{»',
      'try «{»',
      'case 1: «{»',
    ].map((linea): Caso => [
      linea,
      ['De `if`, `else`, `for`, `do`, `try`, `case 1:`… o de nada'],
      'llaves_bloque',
    ]),
    ...[
      '«{»{"tuerca", 12}, {"muelle", 3}}',
      '{«{»"tuerca", 12}, {"muelle", 3}}',
      'int n«{»3};',
      'return «{»a, b};',
    ].map((linea): Caso => [
      linea,
      ['De una variable, un tipo, `=`, `return`, `(`, `{`, una coma…'],
      'llaves_inicializar',
    ]),
    ['extern "C" «{»', ['De otra cosa'], FUERA],
  ],
  puntos: [
    ['… ? "en su casa" «:» "ha salido"', ['Un `?` y un valor'], 'puntos_condicional'],
    ['for (const Peon& peon «:» peones)', ['`for (` y lo que se declara'], 'puntos_recorrer'],
    ['public«:»', ['`public`, `protected` o `private`'], 'puntos_acceso'],
    ['struct Peon «:» Pieza', ['`struct` o `class`, y un nombre'], 'puntos_herencia'],
    ['Pieza(int f) «:» fila{f}', ['Un constructor, o su `noexcept`'], 'puntos_miembros'],
    ['Ficha(Ficha&& otra) noexcept «:» p(otra.p) {}', ['Un constructor, o su `noexcept`'], 'puntos_miembros'],
    ['case 1«:»', ['`case`, `default` o un nombre que abre la línea'], 'puntos_etiqueta'],
    ['fuera«:»', ['`case`, `default` o un nombre que abre la línea'], 'puntos_etiqueta'],
    ['enum class Palo «:» char {', ['`enum`, y un nombre'], 'puntos_subyacente'],
    ['unsigned movido «:» 1', ['Un miembro, con su tipo'], 'puntos_bits'],
    ['cosa.[«:»m:]', [NADA], FUERA],
  ],
  apellido: [
    ['std«::»println', ['Un nombre, o un tipo'], 'apellido_calificar'],
    ['Formato<T>«::»de(x)', ['Un nombre, o un tipo'], 'apellido_calificar'],
    ['«::»turno', [NADA], 'apellido_global'],
  ],
  flecha: [
    ['p«->»x', ['Un valor', 'Un puntero'], 'flecha_miembro'],
    ['crear()«->»x', ['Un valor', 'Un puntero'], 'flecha_miembro'],
    ['prestada«->»x', ['Un valor', 'Un objeto de una clase'], 'flecha_sobrecargada'],
    ['auto media(int a, int b) «->» double', [FUNCION, 'Por `auto`, o por unos corchetes'], 'flecha_retorno'],
    ['auto talla() const «->» int {', [FUNCION, 'Por `auto`, o por unos corchetes'], 'flecha_retorno'],
    ['[](int n) «->» long { return n; }', [FUNCION, 'Por `auto`, o por unos corchetes'], 'flecha_retorno'],
    [
      'Par(const char*, const char*) «->» Par<std::string>',
      [FUNCION, 'Por el nombre de una plantilla'],
      'flecha_guia',
    ],
    ['{ t.size() } «->» std::convertible_to<…>', [REQUISITO], 'flecha_requisito'],
    ['{ t.size() } noexcept «->» std::convertible_to<…>', [REQUISITO], 'flecha_requisito'],
    ['Punto* operator«->»()', [NADA], FUERA],
  ],
  suspensivos: [
    ['Ts«...» valores', [VARIOS, 'Un nombre'], 'suspensivos_paquete'],
    ['f(Ts&&«...» xs)', [VARIOS, 'Un nombre'], 'suspensivos_paquete'],
    ['typename«...» Ts', ['`typename` o `class`'], 'suspensivos_tipos_juntos'],
    ['[&](auto&&«...» xs) { return n + (xs + ...); }', [VARIOS, 'Un nombre'], 'suspensivos_paquete'],
    ['Ts«...»[0]', [VARIOS, 'Un corchete que se abre'], 'suspensivos_indexar'],
    [
      'return n«...»[cual];',
      ['Valores de un paquete, solos o en una cuenta', 'Un corchete que se abre'],
      'suspensivos_indexar',
    ],
    ['std::tuple<Ts«...»>', [VARIOS, 'Otra cosa'], 'suspensivos_tipos'],
    [
      '2 * valores«...»',
      ['Valores de un paquete, solos o en una cuenta', 'Otra cosa'],
      'suspensivos_expandir',
    ],
    [
      'std::forward<Ts>(xs)«...»',
      ['Valores de un paquete, solos o en una cuenta', 'Otra cosa'],
      'suspensivos_expandir',
    ],
    ['(valores + «...»)', ['Un operador, como `+`'], 'suspensivos_plegar'],
    ['(escribir(xs), «...»)', ['Una coma', 'En una cuenta'], 'suspensivos_plegar'],
    ['(«...» && es_par(n))', ['Un paréntesis que se abre', 'Otra cosa'], 'suspensivos_plegar'],
    ['sizeof«...»(valores)', ['La palabra `sizeof`'], 'suspensivos_contar'],
    [
      'int sumar_como_en_c(int cuantos, «...»)',
      ['Una coma', 'Entre los parámetros de una función'],
      'suspensivos_como_en_c',
    ],
    [
      'int otra(«...»);',
      ['Un paréntesis que se abre', 'Una función que se declara'],
      'suspensivos_como_en_c',
    ],
    ['catch («...»)', ['Un paréntesis que se abre', 'La palabra `catch`'], 'suspensivos_catch'],
    ['auto [«...» partes] = t;', [NADA], FUERA],
  ],
};

type Respuesta = Pregunta['respuestas'][number];

/** Contesta a la clave de un símbolo con esas respuestas, y devuelve también las que ha usado. */
function contestar(simbolo: Simbolo, dichas: readonly string[]) {
  let nodo: Destino = CLAVE[simbolo];
  const usadas: Respuesta[] = [];
  for (const dice of dichas) {
    const suya: Respuesta | undefined =
      typeof nodo === 'string' ? undefined : nodo.respuestas.find((una) => una.dice === dice);
    if (suya === undefined) throw new Error(`«${SE_ESCRIBE[simbolo]}» no tiene la respuesta «${dice}»`);
    usadas.push(suya);
    nodo = suya.sigue;
  }
  return { nodo, usadas };
}

const respuestasDe = (nodo: Destino): Pregunta['respuestas'] =>
  typeof nodo === 'string' ? [] : nodo.respuestas.flatMap((una) => [una, ...respuestasDe(una.sigue)]);

const sinMarca = (linea: string): string => linea.replace(/[«»]/gu, '');

it('pregunta por la función antes que por el tipo, que también puede acabar en `const`', () => {
  for (const simbolo of ['ampersand', 'dobles'] as const) {
    const dichas = CLAVE[simbolo].respuestas.map(({ dice }) => dice);
    expect([simbolo, dichas.indexOf(FUNCION) < dichas.indexOf(TIPO)]).toEqual([simbolo, true]);
  }
});

describe.each(SIMBOLOS)('la clave de %s', (simbolo) => {
  it('lleva cada línea a su oficio, o la saca del atlas', () => {
    expect(CASOS[simbolo].map(([linea, dichas]) => [linea, contestar(simbolo, dichas).nodo])).toEqual(
      CASOS[simbolo].map(([linea, , llega]) => [linea, llega]),
    );
  });

  it('señala en cada una el símbolo que es', () => {
    const [abre = ''] = SE_ESCRIBE[simbolo].split(' ');
    const cierra = SE_ESCRIBE[simbolo].split(' ').at(-1) ?? '';
    const valen =
      simbolo === 'angulos' || simbolo === 'corchetes' ? [abre, abre + abre, cierra + cierra] : [abre];
    for (const [linea] of CASOS[simbolo]) {
      expect([linea, valen.includes(/«(.+?)»/u.exec(linea)?.[1] ?? '')]).toEqual([linea, true]);
    }
  });

  it('no tiene ninguna respuesta que no use nadie', () => {
    const usadas = new Set(CASOS[simbolo].flatMap(([, dichas]) => contestar(simbolo, dichas).usadas));
    const sobran = respuestasDe(CLAVE[simbolo]).filter((una) => !usadas.has(una));
    expect(sobran.map(({ dice }) => dice)).toEqual([]);
  });
});

describe('las líneas del capítulo', () => {
  const capitulo = readFileSync('contenido/v4/simbolos-y-contexto.mdx', 'utf8');
  const probadas = new Set(Object.values(CASOS).flatMap((suyos) => suyos.map(([linea]) => sinMarca(linea))));
  const codigos = (texto: string): readonly string[] =>
    Array.from(texto.matchAll(/`([^`]+)`/gu), ([, codigo = '']) => codigo);

  it('están todas las de las tablas', () => {
    const filas = capitulo
      .split('| En el programa |')
      .slice(1)
      .flatMap((tabla) => (tabla.split('\n\n')[0] ?? '').split('\n').slice(2))
      .map((fila) => codigos(fila.split(' | ')[0] ?? ''));
    expect(filas.length).toBeGreaterThan(50);
    expect(filas.filter((suyos) => !suyos.some((codigo) => probadas.has(codigo)))).toEqual([]);
  });

  it('y las del ejercicio de los dos oficios', () => {
    const enunciado = capitulo.split('<Ejercicio id="dos-oficios"')[1]?.split('<Pista>')[0] ?? '';
    const suyas = Array.from(enunciado.matchAll(/^\d\. `(.+)`$/gmu), ([, codigo = '']) => codigo);
    expect(suyas).toHaveLength(5);
    expect(suyas.filter((codigo) => !probadas.has(codigo))).toEqual([]);
  });
});
