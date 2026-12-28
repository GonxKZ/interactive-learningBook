/**
 * Los lectores de PTX y de SASS, con lo que escriben de verdad nvcc y nvdisasm 13.4. Las salidas están guardadas en
 * `_pruebas/cuda`, así que no hace falta tener CUDA. Se sacaron con las mismas órdenes que usa `capaDeCuda`.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { CapaGeneradaPedida, LineaDeCapa, ManifiestoDeRayosX } from '#dominio/evidencia/evidencia.ts';
import { textoDeTramo } from '#dominio/evidencia/trozo.ts';
import { nombreDelCompilador, ordenDe, programasDe, queFalta, varianteDe } from './capas.ts';
import { capaDePtx, capaDeSass, leerPtx, leerSass } from './cuda.ts';

const guardado = (nombre: string): string =>
  readFileSync(new URL(`_pruebas/cuda/${nombre}`, import.meta.url), 'utf8');
const ARCHIVO = 'varias.cu';
const CODIGO = guardado(ARCHIVO);
const PTX = { limpio: guardado('limpio.ptx'), situado: guardado('situado.ptx') };
const SASS = {
  limpio: guardado('limpio.sass'),
  situado: guardado('situado.sass'),
  dentro: guardado('dentro.ptx'),
  ptx: PTX.situado,
};

type Linea = Pick<LineaDeCapa, 'texto' | 'origenes'>;
const juntas = (texto: string): string => texto.replaceAll(/\s+/gu, ' ').trim();
/** El código del que sale la única línea que dice eso, del más interior al más exterior. */
function saleDe(capa: readonly Linea[], contiene: string): readonly string[] {
  const suyas = capa.filter(({ texto }) => juntas(texto).includes(contiene));
  expect(suyas.map(({ texto }) => texto)).toHaveLength(1);
  return (suyas[0]?.origenes ?? []).map((tramo) => juntas(textoDeTramo(CODIGO, tramo)));
}
const VARIAS = '__global__ void varias(const Par* p, float* c, int n)';
const NORMA = ['return x * x + y * y', 'suma += p[i + k].norma()'];

describe('el PTX', () => {
  const capa = capaDePtx(PTX, ARCHIVO, CODIGO);

  it('se enseña como lo escribe nvcc, sin su cartel, sin las tablas del depurador y sin lo que solo se anuncia', () => {
    const textos = capa.map(({ texto }) => texto);
    expect(textos.slice(0, 5)).toEqual([
      '.version 9.4',
      '.target sm_89',
      '.address_size 64',
      '.global .align 4 .u32 cuenta = 3;',
      '',
    ]);
    expect(textos.filter((texto) => /\.loc|\.file|\.debug|NVVM|\.globl/u.test(texto))).toEqual([]);
    const escritas = new Set(PTX.limpio.split('\n').map((linea) => linea.trimEnd()));
    expect(textos.filter((texto) => !escritas.has(texto))).toEqual([]);
  });

  it('lleva un hueco delante de cada función y en ningún otro sitio', () => {
    const tras = capa.flatMap(({ texto }, lugar) => (texto === '' ? [capa[lugar + 1]?.texto] : []));
    expect(tras).toEqual([
      '.visible .entry _Z6variasPK3ParPfi(',
      '.visible .entry _Z4otraPf(',
      '.visible .entry _Z5avisaPiS_(',
      '.visible .entry _Z6recogePKiPi(',
    ]);
  });

  it('cada instrucción sale de su sentencia', () => {
    expect(saleDe(capa, '%ctaid.x')).toEqual(['int i = blockIdx.x * blockDim.x + threadIdx.x']);
    expect(saleDe(capa, '%tid.x')).toEqual(['threadIdx.x']);
    expect(saleDe(capa, 'bar.sync')).toEqual(['__syncthreads()']);
    expect(saleDe(capa, 'st.shared.f32')).toEqual(['s[threadIdx.x] = suma']);
    expect(saleDe(capa, 'add.s32 %r17, %r17, 1')).toEqual(['k++']);
    expect(saleDe(capa, 'setp.lt.s32 %p3')).toEqual(['for (int k = 0; k < vueltas']);
  });

  it('lo de una función integrada sale de ella y de quien la llama', () => {
    expect(saleDe(capa, 'mul.f32')).toEqual(NORMA);
  });

  it('lo que viene de una cabecera de CUDA sale de la llamada', () => {
    expect(saleDe(capa, 'atom.global.add.u32')).toEqual(['atomicAdd(&cuenta, 1)']);
  });

  it('la cabecera, los registros y la llave del final son de la función', () => {
    for (const parte of ['.param .u64 _Z6variasPK3ParPfi_param_0', '.reg .pred %p<4>', 'ld.param.u32'])
      expect(saleDe(capa, parte)).toEqual([VARIAS]);
    expect(capa.filter(({ texto }) => texto === '}').map(({ origenes }) => origenes[0]?.linea)).toEqual([
      9, 28, 30, 35,
    ]);
  });

  it('una variable sale de donde se declara, esté fuera o dentro de la función', () => {
    expect(saleDe(capa, 'cuenta = 3;')).toEqual(['__device__ int cuenta = 3']);
    expect(saleDe(capa, '.shared .align 4 .b8')).toEqual(['__shared__ float s[8]']);
  });

  it('deja ver dónde empieza y dónde acaba lo escrito a mano', () => {
    const lugar = capa.findIndex(({ texto }) => juntas(texto) === '// begin inline asm');
    expect(capa.slice(lugar, lugar + 3).map(({ texto }) => juntas(texto))).toEqual([
      '// begin inline asm',
      'mov.u32 %r12, %smid;',
      '// end inline asm',
    ]);
  });

  it('lo que no sale del archivo no dice nada: el destino y lo que nvcc sitúa en la línea 0', () => {
    expect(saleDe(capa, '.target sm_89')).toEqual([]);
    const lugar = capa.findIndex(({ texto }) => texto === '$L__BB0_1:');
    expect(capa.slice(lugar, lugar + 2).map(({ origenes }) => origenes)).toEqual([[], []]);
  });

  it('si al pedir las líneas sale otro código, no se fía', () => {
    const otro = PTX.situado.replace('bar.sync', 'bar.warp.sync');
    expect(() => capaDePtx({ ...PTX, situado: otro }, ARCHIVO, CODIGO)).toThrow(
      /genera otro PTX al pedirle de dónde sale cada línea \(«bar\.sync \t0;» y «bar\.warp\.sync \t0;»\)/u,
    );
  });
});

describe('las funciones de un PTX', () => {
  const leida = leerPtx(`.version 9.4
.extern .func  (.param .b32 func_retval0) vprintf
(
	.param .b64 vprintf_param_0
)
;
.func  (.param .b32 func_retval0) una(
	.param .b32 una_param_0
)
{
	.loc	1 2 0
	.loc	1 3 5
	.loc	1 7 9, function_name $L__info_string0, inlined_at 1 3 5
	.loc	2 40 3, function_name $L__info_string1, inlined_at 1 7 9
	{ // callseq 0, 0
	call.uni (retval0),
	otra;
	} // callseq 0
	ret;
}
	.file	1 "/tmp/ejemplo/k.cu"
	.file	2 "/usr/local/cuda/include/math.h"
`);

  it('una que solo se anuncia no se enseña', () => {
    expect(leida.lineas.some(({ texto }) => texto.includes('vprintf'))).toBe(false);
    expect([...leida.funciones]).toEqual([['una', { archivo: 'k.cu', linea: 2, columna: 0 }]]);
  });

  it('las llaves de una llamada no cierran la función', () => {
    expect(leida.lineas.at(-1)).toMatchObject({ texto: '}', procede: { clase: 'funcion', funcion: 'una' } });
  });

  it('una integrada en otra que también lo está lleva la cadena entera', () => {
    expect(leida.lineas.find(({ texto }) => texto.includes('ret;'))?.procede).toEqual({
      clase: 'puntos',
      puntos: [
        { archivo: '/usr/local/cuda/include/math.h', linea: 40, columna: 3 },
        { archivo: 'k.cu', linea: 7, columna: 9 },
        { archivo: 'k.cu', linea: 3, columna: 5 },
      ],
    });
  });
});

describe('el SASS', () => {
  const capa = capaDeSass(SASS, ARCHIVO, CODIGO);

  it('cada instrucción sale del mismo sitio que la del PTX de la que viene', () => {
    expect(saleDe(capa, 'SR_CTAID.X')).toEqual(['int i = blockIdx.x * blockDim.x + threadIdx.x']);
    expect(saleDe(capa, 'S2R R7, SR_TID.X')).toEqual(['threadIdx.x']);
    expect(saleDe(capa, 'STS [R7.X4], R0')).toEqual(['s[threadIdx.x] = suma']);
    expect(saleDe(capa, 'FFMA R3, R3, R3, R8')).toEqual(NORMA);
    expect(saleDe(capa, 'SR_VIRTUALSMID')).toEqual(['asm("mov.u32 %0, %%smid;" : "=r"(sm))']);
  });

  it('lo que solo prepara la función sale de su cabecera', () => {
    expect(saleDe(capa, 'ULDC.64 UR6, c[0x0][0x118]')).toEqual([VARIAS]);
    expect(saleDe(capa, '_Z6variasPK3ParPfi:')).toEqual([VARIAS]);
  });

  it('las barreras son de lo que pide el orden, aunque nvdisasm les deje la línea de la instrucción de antes', () => {
    const release = ['asm volatile("st.release.gpu.b32 [%0], %1;" :: "l"(aviso), "r"(1))'];
    for (const parte of ['MEMBAR.ALL.GPU', 'ERRBAR', 'ST.E.STRONG.GPU'])
      expect(saleDe(capa, parte)).toEqual(release);
    const acquire = ['asm volatile("ld.acquire.gpu.b32 %0, [%1];" : "=r"(visto) : "l"(aviso))'];
    for (const parte of ['LD.E.STRONG.GPU', 'CCTL.IVALL']) expect(saleDe(capa, parte)).toEqual(acquire);
  });

  it('de la división que pone nvcc por su cuenta no se sabe el origen, y no se le da el de la función anterior', () => {
    const lugar = capa.findIndex(({ texto }) => texto.startsWith('$__internal_0_$'));
    const suyas = capa.slice(lugar);
    expect(suyas.length).toBeGreaterThan(50);
    expect(suyas.filter(({ origenes }) => origenes.length > 0)).toEqual([]);
  });

  it('una etiqueta sale de donde lo que marca, y solo está si alguien salta a ella', () => {
    const etiquetas = capa.flatMap(({ texto }) => (texto.startsWith('.L') ? [texto.slice(0, -1)] : []));
    expect(new Set(etiquetas).size).toBe(etiquetas.length);
    for (const etiqueta of etiquetas)
      expect(capa.some(({ texto }) => texto.includes(`(${etiqueta})`))).toBe(true);
    // Puede haber dos seguidas, y las dos marcan la misma instrucción.
    for (const [lugar, { texto, origenes }] of capa.entries())
      if (texto.startsWith('.L')) expect(origenes).toEqual(capa[lugar + 1]?.origenes);
  });

  it('el relleno del final no se enseña', () => {
    const textos = capa.map(({ texto }) => texto);
    expect(SASS.limpio).toContain('NOP;');
    expect(textos.filter((texto) => /\bNOP;|BRA `\((\.L_x_\d+)\);$/u.test(texto))).toEqual([]);
    expect(textos.at(-1)).toMatch(/RET|EXIT/u);
  });

  it('las instrucciones van cerca de su dirección, y los predicados siguen en su columna', () => {
    const textos = capa.map(({ texto }) => texto);
    expect(textos).toContain('/*0010*/      S2R R2, SR_CTAID.X ;');
    expect(textos.filter((texto) => /^\/\*0080\*\/ @!P0 BRA `\(\.L_x_\d+\) ;$/u.test(texto))).toHaveLength(1);
  });

  it('si al pedir las líneas sale otro código, no se fía', () => {
    const situado = SASS.situado.replace('BAR.SYNC', 'BAR.OTRA');
    expect(() => capaDeSass({ ...SASS, situado }, ARCHIVO, CODIGO)).toThrow(/genera otro SASS/u);
  });

  it('ni si el cubin lleva dentro otro PTX', () => {
    const dentro = SASS.dentro.replace('bar.sync', 'bar.warp.sync');
    expect(() => capaDeSass({ ...SASS, dentro }, ARCHIVO, CODIGO)).toThrow(
      /el PTX que lleva dentro el cubin no es el que escribe nvcc \(línea \d+\)/u,
    );
  });

  it('sin decir de dónde sale, cada instrucción se queda sin origen', () => {
    expect(leerSass(SASS.limpio).filter(({ deLaLinea }) => deLaLinea !== null)).toEqual([]);
  });
});

describe('lo que ptxas pone por su cuenta, con la línea de otra instrucción', () => {
  const suyo = (nombre: string): string => guardado(`prestadas/${nombre}`);
  const codigo = suyo('prestadas.cu');
  const salidas = {
    limpio: suyo('limpio.sass'),
    situado: suyo('situado.sass'),
    dentro: suyo('dentro.ptx'),
    ptx: suyo('situado.ptx'),
  };
  const capaDe = (cambia: (texto: string) => string = (texto) => texto): readonly Linea[] =>
    capaDeSass(
      { ...salidas, limpio: cambia(salidas.limpio), situado: cambia(salidas.situado) },
      'prestadas.cu',
      codigo,
    );
  /** Las instrucciones de un kernel que se llaman así, cada una con la sentencia de la que sale. */
  function salenDe(kernel: string, ordenes: RegExp, capa = capaDe()): readonly string[] {
    const desde = capa.findIndex(({ texto }) => texto.startsWith('_Z') && texto.includes(kernel));
    const hasta = capa.findIndex(({ texto }, lugar) => lugar > desde && texto === '');
    return capa.slice(desde, hasta === -1 ? undefined : hasta).flatMap(({ texto, origenes: [tramo] }) => {
      const nombre = /^\/\*\w+\*\/\s+(?:@!?\w+\s+)?(\w+)/u.exec(texto)?.[1] ?? '';
      if (!ordenes.test(nombre)) return [];
      return [`${nombre}: ${tramo === undefined ? 'nada' : juntas(textoDeTramo(codigo, tramo))}`];
    });
  }

  it('con dos «release» seguidos, cada barrera es del suyo', () => {
    const uno = 'asm volatile("st.release.gpu.b32 [%0], %1;" :: "l"(uno), "r"(1))';
    const otro = 'asm volatile("st.release.gpu.b32 [%0], %1;" :: "l"(otro), "r"(2))';
    expect(salenDe('dos_avisos', /^(?:MEMBAR|ERRBAR|ST)$/u)).toEqual([
      `MEMBAR: ${uno}`,
      `ERRBAR: ${uno}`,
      `ST: ${uno}`,
      `MEMBAR: ${otro}`,
      `ERRBAR: ${otro}`,
      `ST: ${otro}`,
    ]);
  });

  it('la barrera de un «release» no es de la valla que tenga delante', () => {
    const aviso = 'asm volatile("st.release.gpu.b32 [%0], %1;" :: "l"(aviso), "r"(3))';
    expect(salenDe('valla_y_aviso', /^(?:MEMBAR|ERRBAR|CCTL|ST)$/u)).toEqual([
      'MEMBAR: __threadfence()',
      'ERRBAR: __threadfence()',
      'CCTL: __threadfence()',
      `MEMBAR: ${aviso}`,
      `ERRBAR: ${aviso}`,
      `ST: ${aviso}`,
    ]);
  });

  it('cada «acquire» tira la L1 detrás de su lectura', () => {
    const uno = 'asm volatile("ld.acquire.gpu.b32 %0, [%1];" : "=r"(a) : "l"(uno))';
    const otro = 'asm volatile("ld.acquire.gpu.b32 %0, [%1];" : "=r"(b) : "l"(otro))';
    expect(salenDe('dos_lecturas', /^(?:LD|CCTL)$/u)).toEqual([
      `LD: ${uno}`,
      `CCTL: ${uno}`,
      `LD: ${otro}`,
      `CCTL: ${otro}`,
    ]);
  });

  it('BSSY y BSYNC son del salto que puede separar a los hilos', () => {
    const citas = /^(?:BSSY|BSYNC)$/u;
    const bucle = 'for (int c = threadIdx.x; c < 256; c += blockDim.x) suyas[c] = 0';
    expect(salenDe('casillas', citas)).toEqual([`BSSY: ${bucle}`, `BSYNC: ${bucle}`]);
    expect(salenDe('anidadas', citas)).toEqual(['BSSY: if (x > 3)', 'BSYNC: if (x > 3)']);
  });

  it('con dos ramas, no son del salto que cierra la primera, que se hace siempre', () => {
    const bucle = 'while (s < x) s += a[s]';
    expect(salenDe('dos_ramas', /^(?:BSSY|BSYNC)$/u)).toEqual([
      'BSSY: if (x > 10)',
      `BSSY: ${bucle}`,
      `BSYNC: ${bucle}`,
      'BSYNC: if (x > 10)',
    ]);
    expect(salenDe('segun', /^(?:BSSY|BSYNC)$/u)).toEqual(['BSSY: switch (x)', 'BSYNC: switch (x)']);
  });

  it('lo que hay detrás de un salto que se hace siempre no hereda la línea de la otra rama', () => {
    const uno = 'case 1: b[1] = a[x + 5] * 3; break';
    const deCadaUna = salenDe('segun', /^(?:STG|BRA|MOV|IMAD)$/u);
    // Detrás de «default» van los dos MOV con la dirección de lo que lee «case 1».
    const lugar = deCadaUna.indexOf('STG: default: b[x] = 9');
    expect(deCadaUna.slice(lugar, lugar + 4)).toEqual([
      'STG: default: b[x] = 9',
      'BRA: default: b[x] = 9',
      `MOV: ${uno}`,
      `IMAD: ${uno}`,
    ]);
  });

  it('en un bucle con un «if» dentro, las de fuera son del bucle, aunque el primer salto sea el del «if»', () => {
    const si = 'if (x > 100) b[x] = a[x + 1] / x';
    expect(salenDe('hasta_cero', /^(?:BSSY|BSYNC)$/u)).toEqual([
      'BSSY: x > 0',
      `BSSY: ${si}`,
      `BSYNC: ${si}`,
      'BSYNC: x > 0',
    ]);
  });

  it('una comparación que ha perdido su línea es de quien usa lo que ha salido', () => {
    expect(salenDe('mira', /^FSETP$/u)).toEqual(['FSETP: if (threadIdx.x % 32 == 0 || x == 1.5f)']);
  });

  it('YIELD y NOP no salen de ninguna sentencia', () => {
    expect(salenDe('casillas', /^YIELD$/u)).toEqual(['YIELD: nada']);
    const conNop = capaDe((texto) =>
      texto.replace(/^( +)\/\*\w+\*\/( +)YIELD ;$/mu, '$&\n$1/*0158*/$2NOP ;'),
    );
    expect(salenDe('casillas', /^NOP$/u, conNop)).toEqual(['NOP: nada']);
  });
});

describe('lo que se guarda de cada capa', () => {
  const manifiesto = (...capas: ManifiestoDeRayosX['capas']): ManifiestoDeRayosX => ({
    id: 'rx-suma',
    titulo: 'Suma',
    archivo: 'suma.cu',
    capas,
  });
  const ptx: CapaGeneradaPedida = {
    id: 'ptx',
    genera: 'ptx',
    arquitectura: 'sm_89',
    opciones: '-std=c++20',
  };
  const sass: CapaGeneradaPedida = { ...ptx, id: 'sass', genera: 'sass' };

  it('la orden vale tal cual en una terminal', () => {
    expect(ordenDe(ptx, 'suma.cu').completa).toBe('nvcc -std=c++20 -arch=sm_89 -ptx -o - suma.cu');
    expect(ordenDe(sass, 'suma.cu').completa).toBe(
      'nvcc -std=c++20 -arch=sm_89 -cubin -o suma.cubin suma.cu && nvdisasm -c suma.cubin',
    );
  });

  it('se apunta la versión de nvcc y, si se abre un cubin, la de nvdisasm', () => {
    expect(programasDe(manifiesto(ptx))).toEqual(['nvcc']);
    expect(programasDe(manifiesto(ptx, sass))).toEqual(['nvcc', 'nvdisasm']);
  });

  it('se lee para qué GPU es y con qué se ha hecho', () => {
    const nvcc = nombreDelCompilador('nvcc', 'Cuda compilation tools, release 13.4, V13.4.92');
    expect(nvcc).toBe('nvcc 13.4');
    const sinJuntar = { ...sass, id: 'otra', opciones: '-std=c++20 --fmad=false' };
    expect([ptx, sinJuntar].map((capa) => varianteDe(capa, [ptx, sinJuntar], nvcc))).toEqual([
      'sm_89 · nvcc 13.4',
      'sm_89 · nvcc 13.4 · --fmad=false',
    ]);
  });

  it('sin CUDA lo dice, y dice que no hace falta una GPU', () => {
    expect(queFalta(manifiesto(ptx, sass), { nvcc: '13.4', nvdisasm: '13.4', glibc: '2.42' })).toBeNull();
    expect(queFalta(manifiesto(ptx, sass), { glibc: '2.42' })).toBe(
      'no encuentro «nvcc» ni «nvdisasm». Vienen con el CUDA Toolkit, y no hace falta tener una GPU',
    );
    expect(
      queFalta({ ...manifiesto({ id: 'mir', genera: 'mir' }), archivo: 'suma.rs' }, { glibc: '2.42' }),
    ).toBe('no encuentro «rustc»');
  });
});
