import { describe, expect, it } from 'vitest';
import type { NodoDelCodigo } from '#dominio/evidencia/origenes.ts';
import { tiposDe } from '#dominio/evidencia/tipos.ts';
import { leerArbol, lineasDelArbol, limpiarLinea } from './arbol.ts';
import { queHace } from './capas.ts';
import { leerDisposicion } from './disposicion.ts';
import { leerIntermedia, sinNumerarFichas } from './intermedia.ts';
import { basesDe, guionDeEnlace, leerListado, marcar, sinNumerar, sinSituar } from './listado.ts';
import { contenidoDe, leerObjeto } from './objeto.ts';

const DE_GCC = `	.file	"a.c"
	.text
.Ltext0:
	.p2align 4
	.globl	suma
	.type	suma, @function
suma:
.LVL0:
.LFB13:
	.loc 1 8 31 view -0
	.cfi_startproc
	testl	%esi, %esi
	jle	.L4
.L3:
	addl	(%rdi), %eax
	jne	.L3
#APP
# 4 "a.c" 1
	cli
# 0 "" 2
#NO_APP
	ret
.L4:
	xorl	%eax, %eax
	ret
	.size	suma, .-suma
	.section	.rodata.str1.1,"aMS",@progbits,1
.LC0:
	.string	"%d; .L9 # no\\n"
	.section	.text.startup,"ax",@progbits
	.globl	main
main:
	leaq	.LC0(%rip), %rdi
	call	printf@PLT
	.data
	.type	tabla, @object
tabla:
	.long	1
	.quad	.L3
	.local	total
	.comm	total,4,4
	.section	.debug_info,"",@progbits
.Ldebug_info0:
	.long	0x1fe
	.ident	"GCC"
	.section	.note.GNU-stack,"",@progbits
`;

describe('el listado del compilador', () => {
  const listado = leerListado(DE_GCC);

  it('se queda con las instrucciones, los datos y las etiquetas que alguien usa', () => {
    expect(listado.lineas.map(({ texto }) => texto)).toEqual([
      'suma:',
      '\ttestl\t%esi, %esi',
      '\tjle\t.L4',
      '.L3:',
      '\taddl\t(%rdi), %eax',
      '\tjne\t.L3',
      '\tcli',
      '\tret',
      '.L4:',
      '\txorl\t%eax, %eax',
      '\tret',
      '.LC0:',
      '\t.string\t"%d; .L9 # no\\n"',
      'main:',
      '\tleaq\t.LC0(%rip), %rdi',
      '\tcall\tprintf@PLT',
      'tabla:',
      '\t.long\t1',
      '\t.quad\t.L3',
      '\t.comm\ttotal,4,4',
    ]);
  });

  it('sabe qué se define en cada línea y en qué sección', () => {
    expect(listado.conCodigo).toEqual(['.text', '.text.startup']);
    const definidas = listado.lineas.filter(({ simbolo }) => simbolo !== null);
    expect(definidas.map(({ simbolo, seccion, clase }) => [simbolo, seccion, clase])).toEqual([
      ['suma', '.text', 'etiqueta'],
      ['.L3', '.text', 'etiqueta'],
      ['.L4', '.text', 'etiqueta'],
      ['.LC0', '.rodata.str1.1', 'etiqueta'],
      ['main', '.text.startup', 'etiqueta'],
      ['tabla', '.data', 'etiqueta'],
      ['total', '.bss', 'dato'],
    ]);
  });

  it('sabe qué sitio del código dice «.loc» para cada instrucción', () => {
    const puntos = listado.lineas.map(({ punto }) => punto);
    expect(puntos[1]).toEqual({ linea: 8, columna: 31 });
    expect(puntos[7]).toEqual({ linea: 8, columna: 31 });
    // Una etiqueta no es una instrucción, y en otra sección se empieza de nuevo.
    expect(puntos[0]).toBeNull();
    expect(puntos[14]).toBeNull();
  });

  it('marca cada instrucción sin tocar ninguna otra línea', () => {
    const marcado = marcar(DE_GCC, listado).split('\n');
    const marcas = marcado.filter((linea) => linea.startsWith('estratos_linea_'));
    expect(marcas).toHaveLength(10);
    expect(marcado.filter((linea) => !linea.startsWith('estratos_linea_')).join('\n')).toBe(DE_GCC);
    expect(marcado[marcado.indexOf('\tcli') - 1]).toBe('estratos_linea_18:');
  });

  describe('lo que va dentro de «__asm__»', () => {
    const cerrojo = leerListado(
      [
        'entrar:',
        '\t.loc 1 6 5',
        '\tleal\t(%rdi,%rdi,2), %eax',
        '\t.loc 1 7 5',
        '#APP',
        '# 7 "cerrojo.c" 1',
        '\t1: lock decl libre(%rip)',
        '\tjne 1b',
        '2:',
        '\t.byte 0xf3, 0x90',
        '# 0 "" 2',
        '#NO_APP',
        '\tret',
        '.L3:\t# comentario',
        '\t.long\t.L3',
      ].join('\n'),
    );

    it('una instrucción con su etiqueta en la misma línea es una instrucción', () => {
      expect(
        cerrojo.lineas.map(({ clase, enCodigo }) => `${clase} ${enCodigo ? 'en el código' : '-'}`),
      ).toEqual([
        'etiqueta -',
        'instruccion en el código',
        'instruccion en el código',
        'instruccion en el código',
        'etiqueta -',
        'dato en el código',
        'instruccion en el código',
        'etiqueta -',
        'dato -',
      ]);
      expect(cerrojo.lineas[2]).toMatchObject({ simbolo: null, punto: { linea: 7, columna: 5 } });
      expect(cerrojo.lineas[5]?.punto).toEqual({ linea: 7, columna: 5 });
      expect(cerrojo.lineas[8]?.punto).toBeNull();
    });

    it('y todo lo que ocupa sitio lleva su marca, también los datos', () => {
      const texto = '\tret\n\t.byte 0x90\n\t.data\n\t.byte 1';
      expect(marcar(texto, leerListado(texto))).toBe(
        'estratos_linea_0:\n\tret\nestratos_linea_1:\n\t.byte 0x90\n\t.data\n\t.byte 1',
      );
    });

    it.each(['.size\tf, .-f', '.cfi_endproc'])('detrás de «%s», ya no es de esa función', (final) => {
      const { lineas } = leerListado(
        `f:\n\t.loc 1 2 3\n\tret\n\t${final}\nsuelta:\n\tnop\n\t.loc 1 9 1\n\tret`,
      );
      expect(lineas.map(({ punto }) => punto?.linea ?? null)).toEqual([null, 2, null, null, 9]);
    });

    it('unos bytes detrás de una instrucción son código aunque los escriba el compilador', () => {
      const { lineas } = leerListado('f:\n\tnop\n\t.byte 0x66\n\t.value 0x6666\nt:\n\t.long 1');
      expect(lineas.map(({ enCodigo }) => enCodigo)).toEqual([false, true, true, true, false, false]);
    });
  });

  it('lo que GCC no sabe de dónde sale se queda sin sitio', () => {
    const porDentro = `f:
	.loc 1 5 1 view -0
	.cfi_startproc
#(insn 27 26 4 2 (unspec_volatile [
#            (const_int 0 [0])
#        ] UNSPECV_NOP_ENDBR) 1968 {nop_endbr}
#     (nil))
	endbr64		# 27	[c=0 l=4]  nop_endbr
	.loc 1 8 15 is_stmt 1
#(insn:TI 9 24 10 2 (set (reg:SI 0 ax [orig:102 _1 ] [102])
#        (reg:SI 5 di [orig:103 v ] [103])) "f.c":8:15 2
#     (nil))
	cmpl	$9, %eax	# 9	[c=8 l=3]  *cmpsi
#(insn 27 207 216 4 (set (mem:SI (symbol_ref:DI ("cuenta") [flags 0x2]))
#        (const_int 9 [0x9])) 96 {*movsi_internal}
#     (nil))
	movl	$9, (%rdi)	# 27	[c=4 l=6]  *movsi_internal/1
	.loc 1 9 5
#APP
# 9 "f.c" 1
	nop
# 0 "" 2
#NO_APP
	.cfi_endproc
`;
    const lineas = sinSituar(porDentro);
    expect(lineas.map(({ texto, punto }) => [texto.trim(), punto?.linea ?? null])).toEqual([
      ['f:', null],
      ['endbr64', 5],
      ['cmpl\t$9, %eax', 8],
      ['movl\t$9, (%rdi)', null],
      ['nop', 9],
    ]);
  });

  it('dos listados con otra numeración son el mismo', () => {
    const otro = DE_GCC.replaceAll('.L3', '.L30').replaceAll('.LC0', '.LC7');
    expect(sinNumerar(leerListado(otro))).toEqual(sinNumerar(listado));
    expect(sinNumerar(leerListado(DE_GCC.replace('jne\t.L3', 'jne\t.L4')))).not.toEqual(sinNumerar(listado));
  });

  it('las secciones que se apilan y las que vuelven a la anterior', () => {
    const { lineas } = leerListado(
      [
        '\t.pushsection .init,"ax"',
        '\tnop',
        '\t.popsection',
        '\thlt',
        '\t.data',
        '\t.previous',
        '\tret',
      ].join('\n'),
    );
    expect(lineas.map(({ seccion }) => seccion)).toEqual(['.init', '.text', '.text']);
  });

  it('un nombre entre comillas se guarda sin ellas', () => {
    expect(leerListado('"a b":\n\tret').lineas[0]).toMatchObject({ simbolo: 'a b', texto: '"a b":' });
  });

  it('cada sección va a su sitio', () => {
    expect([...basesDe(['.text', '.text.startup'])]).toEqual([
      ['.text', 0x1000000],
      ['.text.startup', 0x1100000],
    ]);
    expect(guionDeEnlace(['.text'])).toBe('SECTIONS {\n  ".text" 0x1000000 : { *(".text") }\n}\n');
  });
});

describe('el objeto desensamblado', () => {
  const lineas = leerObjeto(`
a.o:     file format elf64-x86-64


Disassembly of section .text:

0000000000000000 <suma>:
   0:	f3 0f 1e fa          	endbr64
   4:	c3                   	ret
   5:	66 66 2e 0f 1f 84 00 00 00 00 00 	data16 cs nopw 0x0(%rax,%rax,1)

Disassembly of section .text.startup:

0000000000000000 <main>:
   0:	e8 00 00 00 00       	call   5 <main+0x5>	1: R_X86_64_PLT32	puts-0x4
			1: R_X86_64_PLT32	puts-0x4
       8: d65f03c0     	ret
	...
`);

  it('cada instrucción, con su sección, su dirección y sus bytes', () => {
    expect(
      lineas.map(({ clase, seccion, direccion, bytes }) => [clase, seccion, direccion, bytes.join('')]),
    ).toEqual([
      ['funcion', '.text', 0, ''],
      ['instruccion', '.text', 0, 'f30f1efa'],
      ['instruccion', '.text', 4, 'c3'],
      ['instruccion', '.text', 5, '66662e0f1f840000000000'],
      ['funcion', '.text.startup', 0, ''],
      ['instruccion', '.text.startup', 0, 'e800000000'],
      ['reubicacion', '.text.startup', 1, ''],
      // «d65f03c0» es el número. En memoria va primero el byte de menos peso.
      ['instruccion', '.text.startup', 8, 'c0035fd6'],
    ]);
    expect(lineas[4]?.simbolo).toBe('main');
  });

  it('el relleno entre funciones no cuenta al comparar', () => {
    expect(lineas.filter(({ relleno }) => relleno).map(({ direccion }) => direccion)).toEqual([5]);
    expect(contenidoDe(lineas).slice(0, 7)).toEqual([
      '.text+0 f3',
      '.text+1 0f',
      '.text+2 1e',
      '.text+3 fa',
      '.text+4 c3',
      '.text.startup+0 e8',
      '.text.startup+1 00',
    ]);
  });

  it('dos objetos con los mismos bytes son el mismo aunque se partan por otro sitio', () => {
    const cabeza = 'Disassembly of section .text:\n\n';
    const entero = leerObjeto(`${cabeza}   3:\t0f 0b                	ud2\n   5:\tc3                   	ret`);
    const partido = leerObjeto(
      `${cabeza}   3:\t0f                   	.byte 0xf\n   4:\t0b c3                	or     %ebx,%eax`,
    );
    expect(contenidoDe(partido)).toEqual(contenidoDe(entero));
  });
});

describe('el LLVM IR', () => {
  const lineas = leerIntermedia(`; ModuleID = 'a.c'
source_filename = "a.c"
target triple = "x86_64-pc-linux-gnu"

%struct.nodo = type { i32, ptr }

@total = global i32 0, align 4, !dbg !0
@.str = private unnamed_addr constant [9 x i8] c"!dbg !7 #1", align 1

; Function Attrs: nounwind
define dso_local i32 @suma(ptr noundef %v) local_unnamed_addr #0 !dbg !10 {
entry:
    #dbg_value(ptr %v, !16, !DIExpression(), !20)
  %div = sdiv i32 %x, 2, !dbg !21
  %call = tail call i32 (ptr, ...) @printf(ptr noundef @.str, i32 %div) #3, !dbg !22, !srcloc !9
  br label %for, !dbg !23, !llvm.loop !24


}

declare i32 @printf(ptr noundef, ...) #1

attributes #0 = { nounwind }
!llvm.dbg.cu = !{!2}
!1 = !DIFile(filename: "a.c", directory: "/tmp/ejemplo")
!3 = !DIFile(filename: "/usr/include/x.h", directory: "")
!10 = distinct !DISubprogram(name: "suma", scope: !1, file: !1, line: 8, type: !11)
!12 = distinct !DISubprogram(name: "mitad, \\"x\\"", scope: !3, file: !3, line: 4)
!13 = distinct !DILexicalBlock(scope: !10, file: !1, line: 10, column: 5)
!21 = !DILocation(line: 5, column: 14, scope: !12, inlinedAt: !25)
!22 = !DILocation(line: 14, column: 5, scope: !10)
!23 = !DILocation(line: 0, scope: !13)
!25 = distinct !DILocation(line: 14, column: 12, scope: !13)
`);

  it('se queda con el código, sin las referencias a tablas que no se enseñan', () => {
    expect(lineas.map(({ texto }) => texto)).toEqual([
      '%struct.nodo = type { i32, ptr }',
      '',
      '@total = global i32 0, align 4',
      '@.str = private unnamed_addr constant [9 x i8] c"!dbg !7 #1", align 1',
      '',
      'define dso_local i32 @suma(ptr noundef %v) local_unnamed_addr {',
      'entry:',
      '  %div = sdiv i32 %x, 2',
      '  %call = tail call i32 (ptr, ...) @printf(ptr noundef @.str, i32 %div)',
      '  br label %for',
      '',
      '}',
      '',
      'declare i32 @printf(ptr noundef, ...)',
    ]);
  });

  it('sabe qué define cada línea', () => {
    expect(lineas.map(({ simbolo }) => simbolo).filter((uno) => uno !== null)).toEqual([
      'struct.nodo',
      'total',
      '.str',
      'suma',
      'printf',
    ]);
  });

  it('sigue el rastro de una función integrada hasta quien la llama', () => {
    expect(lineas[7]?.puntos).toEqual([
      { archivo: '/usr/include/x.h', linea: 5, columna: 14 },
      { archivo: 'a.c', linea: 14, columna: 12 },
    ]);
    expect(lineas[8]).toMatchObject({ hace: 'llama', puntos: [{ archivo: 'a.c', linea: 14, columna: 5 }] });
    expect(lineas[9]).toMatchObject({ hace: 'otra', puntos: [{ archivo: 'a.c', linea: 0, columna: 0 }] });
  });

  describe('las fichas que se piden', () => {
    const conFichas = (primera: number, dbg = ''): string => `source_filename = "a.c"
define void @f(ptr %p) #0${dbg} {
  store i32 1, ptr %p, align 4${dbg}, !tbaa !${String(primera)}, !srcloc !1
  store i8 33, ptr %p, align 1, !tbaa !${String(primera + 3)}
}
!llvm.ident = !{!0}
!0 = !{!"clang !tbaa !9"}
!1 = !{i64 7}
!${String(primera)} = !{!${String(primera + 1)}, !${String(primera + 1)}, i64 0}
!${String(primera + 1)} = !{!"int !1", !${String(primera + 2)}, i64 0}
!${String(primera + 2)} = !{!"omnipotent char"}
!${String(primera + 3)} = !{!${String(primera + 2)}, !${String(primera + 2)}, i64 0}
`;
    const textos = (escrito: string, ...fichas: string[]): readonly string[] =>
      leerIntermedia(escrito, fichas).map(({ texto }) => texto);

    it('se enseñan con su etiqueta, y al final aquellas a las que llevan', () => {
      expect(textos(conFichas(5), 'tbaa')).toEqual([
        'define void @f(ptr %p) {',
        '  store i32 1, ptr %p, align 4, !tbaa !5',
        '  store i8 33, ptr %p, align 1, !tbaa !8',
        '}',
        '',
        '!5 = !{!6, !6, i64 0}',
        '!6 = !{!"int !1", !7, i64 0}',
        '!7 = !{!"omnipotent char"}',
        '!8 = !{!7, !7, i64 0}',
      ]);
    });

    it('sin pedirlas, no sale ninguna', () => {
      expect(textos(conFichas(5))).toEqual([
        'define void @f(ptr %p) {',
        '  store i32 1, ptr %p, align 4',
        '  store i8 33, ptr %p, align 1',
        '}',
      ]);
    });

    it('con depuración llevan otro número y son las mismas', () => {
      const [limpio, depurado] = [conFichas(5), conFichas(21, ' !dbg !1')].map((uno) =>
        leerIntermedia(uno, ['tbaa']),
      );
      expect(sinNumerarFichas(limpio ?? [])).toEqual(sinNumerarFichas(depurado ?? []));
      expect(sinNumerarFichas(limpio ?? [])[6]).toBe('!2 = !{!"int !1", !3, i64 0}');
      const otra = leerIntermedia(
        conFichas(5).replace('i8 33, ptr %p, align 1, !tbaa !8', 'i8 33, ptr %p, align 1, !tbaa !5'),
        ['tbaa'],
      );
      expect(sinNumerarFichas(limpio ?? [])).not.toEqual(sinNumerarFichas(otra));
    });
  });

  it('una instrucción de varias líneas tiene en todas el sitio de la última', () => {
    const varias = leerIntermedia(`define void @f() {
entry:
  %a = load i32, ptr %p, !dbg !5
  %call = invoke i32 @_Z1gi(i32 %a)
          to label %sigue unwind label %falla, !dbg !6
  invoke void @_ZN4CajaD1Ev(ptr %c)
          to label %fin unwind label %falla, !dbg !5
  switch i32 %a, label %fin [
    i32 1, label %uno
  ], !dbg !6
}
!1 = !DIFile(filename: "a.cpp", directory: "")
!4 = distinct !DISubprogram(name: "f", scope: !1, file: !1, line: 1)
!5 = !DILocation(line: 2, column: 3, scope: !4)
!6 = !DILocation(line: 3, column: 4, scope: !4)
`);
    expect(varias.map(({ hace, puntos }) => `${hace} ${puntos.map(({ linea }) => linea).join(' ')}`)).toEqual(
      [
        'otra ',
        'otra ',
        'lee 2',
        ...['llama 3', 'llama 3'],
        ...['destruye 2', 'destruye 2'],
        ...['otra 3', 'otra 3', 'otra 3'],
        'otra ',
      ],
    );
  });
});

describe('el árbol de Clang', () => {
  it.each([
    [
      "FunctionDecl 0x5b2bb4f51e40 <line:17:1, line:21:1> line:17:5 used main 'int (void)' static",
      "FunctionDecl used main 'int (void)' static",
    ],
    [
      "| |-ImplicitCastExpr 0x5a856eeca860 <col:21> 'int' <LValueToRValue>",
      "| |-ImplicitCastExpr 'int' <LValueToRValue>",
    ],
    [
      "| `-DeclRefExpr 0x5a856eeca820 <<scratch space>:3:1, line:2:9> 'int' lvalue Var 0x5a856eeca780 'i' 'int'",
      "| `-DeclRefExpr 'int' lvalue Var 'i' 'int'",
    ],
    ['|-<<<NULL>>>', '|-<<<NULL>>>'],
    [
      "FunctionDecl 0x55aa00112233 prev 0x55aa00112200 <a.c:1:1, col:9> col:5 f 'int ()'",
      "FunctionDecl f 'int ()'",
    ],
    [
      '`-StringLiteral 0x5a856eeca820 <<invalid sloc>, col:9> \'char[13]\' lvalue "ve a 0x5a856eeca780 y <col:21>"',
      '`-StringLiteral \'char[13]\' lvalue "ve a 0x5a856eeca780 y <col:21>"',
    ],
    [
      "  |-array_filler: ImplicitValueInitExpr 0x5a856eeca820 <<invalid sloc>> 'int'",
      "  |-array_filler: ImplicitValueInitExpr 'int'",
    ],
  ])('de «%s» quita las direcciones y los sitios', (cruda, limpia) => {
    expect(limpiarLinea(cruda)).toBe(limpia);
  });

  const codigo = 'int año = M(1);';
  const crudo = (clase: string, desde: number, hasta: number, resto: object = {}): object => ({
    clase,
    simbolo: '',
    nombra: null,
    lugar: null,
    tramo: { desde, hasta, macro: false },
    hijos: [],
    ...resto,
  });
  const declaracion = crudo('VarDecl', 0, 12, {
    simbolo: 'año',
    lugar: 4,
    tramo: { desde: 0, hasta: 12, macro: true },
    hijos: [crudo('', 0, 0, { tramo: null }), crudo('IntegerLiteral', 13, 14)],
  });
  const texto = [
    "VarDecl 0x5a856eeca820 <a.c:1:1, col:12> col:5 año 'int' cinit",
    '|-<<<NULL>>>',
    "|-NestedNameSpecifier Namespace 0x5a856eeca820 'std'",
    "`-IntegerLiteral 0x5a856eeca820 <col:14> 'int' 1",
  ];

  it('pasa los bytes a letras y extiende las macros hasta sus argumentos', () => {
    const nodo = leerArbol(JSON.stringify([{ nodo: declaracion }]), codigo)[0]?.nodo;
    expect(nodo).toMatchObject({ simbolo: 'año', lugar: 4, tramo: { desde: 0, hasta: 14 } });
    expect(nodo?.hijos[1]?.tramo).toEqual({ desde: 12, hasta: 13 });
  });

  it('casa cada línea con su nodo y deja sin él las que no lo son', () => {
    const lineas = lineasDelArbol(leerArbol(JSON.stringify([{ nodo: declaracion, texto }]), codigo));
    expect(lineas.map(({ nodo }) => nodo?.clase ?? null)).toEqual(['VarDecl', '', null, 'IntegerLiteral']);
    expect(lineas.map((linea) => linea.texto)).toEqual([
      "VarDecl año 'int' cinit",
      '|-<<<NULL>>>',
      "|-NestedNameSpecifier Namespace 'std'",
      "`-IntegerLiteral 'int' 1",
    ]);
  });

  it('si sobra algún nodo, no se fía', () => {
    const corto = JSON.stringify([{ nodo: declaracion, texto: texto.slice(0, 2) }]);
    expect(() => lineasDelArbol(leerArbol(corto, codigo))).toThrow('sobra IntegerLiteral');
  });
});

describe('la disposición de los tipos', () => {
  const hoja = (clase: string, simbolo: string, hijos: readonly NodoDelCodigo[] = []): NodoDelCodigo => ({
    clase,
    simbolo,
    nombra: null,
    lugar: null,
    tramo: { desde: 0, hasta: 1 },
    hijos,
  });
  const par = hoja('RecordDecl', 'par', [hoja('FieldDecl', 'x'), hoja('FieldDecl', 'y')]);
  const nodo = hoja('RecordDecl', 'nodo', [hoja('FieldDecl', 'clave'), hoja('FieldDecl', 'p')]);
  const lineas = leerDisposicion(
    `
*** Dumping AST Record Layout
         0 | struct __va_list_tag
         0 |   unsigned int gp_offset
           | [sizeof=24, align=8]

*** Dumping AST Record Layout
         0 | struct nodo
     0:0-2 |   unsigned int clave
         4 |   struct par p
         4 |     int x
         8 |     int y
           | [sizeof=12, align=4]

*** Dumping AST Record Layout
         0 | struct par
         0 |   int x
         4 |   int y
           | [sizeof=8, align=4]
`,
    tiposDe('', 'a.c', [par, nodo]),
  );

  it('solo los tipos del archivo, separados', () => {
    expect(lineas.map(({ texto }) => texto)).toEqual([
      '         0 | struct nodo',
      '     0:0-2 |   unsigned int clave',
      '         4 |   struct par p',
      '         4 |     int x',
      '         8 |     int y',
      '           | [sizeof=12, align=4]',
      '',
      '         0 | struct par',
      '         0 |   int x',
      '         4 |   int y',
      '           | [sizeof=8, align=4]',
    ]);
  });

  it('cada campo se declara en su tipo, también el que está dentro de otro', () => {
    const campos = lineas.slice(0, 6).map((linea) => linea.nodo);
    expect(campos).toEqual([nodo, nodo.hijos[0], nodo.hijos[1], par.hijos[0], par.hijos[1], null]);
  });
});

describe('dos tipos que se llaman igual', () => {
  const codigo = `namespace a { struct P { int x; int y; }; }
struct P { char c; double y; };
struct fuera { char c; union { int i; float f; }; };
struct /*ñ*/ caja { struct { int lado; } dentro; };
`;
  const campo = (escrito: string): NodoDelCodigo => {
    const desde = codigo.indexOf(escrito);
    return {
      clase: 'FieldDecl',
      simbolo: escrito.split(' ').at(-1) ?? '',
      nombra: null,
      lugar: null,
      tramo: { desde, hasta: desde + escrito.length },
      hijos: [],
    };
  };
  const tipo = (clase: string, simbolo: string, desde: string, hijos: readonly NodoDelCodigo[]) => ({
    ...campo(desde),
    clase,
    simbolo,
    hijos,
  });
  const deA = tipo('CXXRecordDecl', 'P', 'struct P { int', [campo('int x'), campo('int y')]);
  const suelto = tipo('CXXRecordDecl', 'P', 'struct P { char', [campo('char c'), campo('double y')]);
  const union = tipo('CXXRecordDecl', '', 'union', [campo('int i'), campo('float f')]);
  const anonimo = { ...campo('union'), simbolo: '' };
  const fuera = tipo('CXXRecordDecl', 'fuera', 'struct fuera', [campo('char c'), union, anonimo]);
  const lado = tipo('CXXRecordDecl', '', 'struct { int lado', [campo('int lado')]);
  const caja = tipo('CXXRecordDecl', 'caja', 'struct /*', [lado, campo('struct { int lado; } dentro')]);
  const arbol = [tipo('NamespaceDecl', 'a', 'namespace', [deA]), suelto, fuera, caja];
  const leer = (texto: string, deQue: readonly NodoDelCodigo[] = arbol) =>
    leerDisposicion(`*** Dumping AST Record Layout\n${texto}`, tiposDe(codigo, 'p.cpp', deQue)).map(
      ({ nodo }) => nodo && codigo.slice(nodo.tramo?.desde, nodo.tramo?.hasta),
    );

  it('se distinguen por su nombre completo', () => {
    expect(leer(' 0 | struct a::P\n 0 |   int x\n 4 |   int y')).toEqual([
      'struct P { int',
      'int x',
      'int y',
    ]);
    expect(leer(' 0 | struct P\n 0 |   char c\n 8 |   double y')).toEqual([
      'struct P { char',
      'char c',
      'double y',
    ]);
  });

  it('uno de una cabecera que se llama como uno del archivo tiene otros campos, y no se enseña', () => {
    expect(leer(' 0 | struct P\n 0 |   long z')).toEqual([]);
    expect(leer(' 0 | struct std::P\n 0 |   char c\n 8 |   double y')).toEqual([]);
  });

  it('si aun así puede ser cualquiera de los dos, se enseña sin origen', () => {
    const otro = tipo('CXXRecordDecl', 'P', 'struct fuera', [campo('char c'), campo('double y')]);
    const funcion = tipo('FunctionDecl', 'f', 'struct', [otro]);
    expect(leer(' 0 | struct P\n 0 |   char c\n 8 |   double y', [...arbol, funcion])).toEqual([
      null,
      null,
      null,
    ]);
    // Con otros campos, el que está dentro de una función ya no se confunde.
    const corto = tipo('CXXRecordDecl', 'P', 'struct fuera', [campo('int x')]);
    expect(leer(' 0 | struct P\n 0 |   int x', [...arbol, { ...funcion, hijos: [corto] }])).toEqual([
      'struct fuera',
      'int x',
    ]);
  });

  it('las versiones de una plantilla salen del mismo código', () => {
    const hasta = suelto.tramo?.hasta ?? 0;
    // Clang sitúa el principio de una versión en «template», y el de la plantilla, en «struct».
    const version = {
      ...suelto,
      clase: 'ClassTemplateSpecializationDecl',
      tramo: { desde: hasta - 1, hasta },
    };
    expect(leer(' 0 | struct P<struct a::P>\n 0 |   char c\n 8 |   double y', [suelto, version])).toEqual([
      'struct P { char',
      'char c',
      'double y',
    ]);
  });

  it('los que no tienen nombre se buscan por su sitio, que el compilador cuenta en bytes', () => {
    expect(
      leer(
        [
          ' 0 | struct fuera',
          ' 0 |   char c',
          ' 4 |   union fuera::(anonymous at p.cpp:3:24) ',
          ' 4 |     int i',
          ' 4 |     float f',
          '   | [sizeof=8]',
        ].join('\n'),
      ),
    ).toEqual(['struct fuera', 'char c', 'union', 'int i', 'float f', null]);
    expect(
      leer(' 0 | struct caja\n 0 |   struct caja::(unnamed at p.cpp:4:22) dentro\n 0 |     int lado'),
    ).toEqual(['struct /*', 'struct { int lado; } dentro', 'int lado']);
    expect(leer(' 0 | union fuera::(unnamed at otro.h:3:24)\n 0 |   int i\n 0 |   float f')).toEqual([]);
  });

  it('de quien hereda no es un campo, y los suyos se buscan en la base', () => {
    const hija = tipo('CXXRecordDecl', 'hija', 'struct fuera', [campo('int lado')]);
    expect(
      leer(
        [
          ' 0 | struct hija',
          ' 0 |   (hija vtable pointer)',
          ' 8 |   struct a::P (base)',
          ' 8 |     int x',
          '12 |     int y',
          '16 |   int lado',
        ].join('\n'),
        [...arbol, hija],
      ),
    ).toEqual(['struct fuera', null, null, 'int x', 'int y', 'int lado']);
  });
});

describe('qué hace una instrucción', () => {
  it.each([
    ['\tcall\tprintf@PLT', 'llama'],
    ['\tcallq\t*8(%rax)', 'llama'],
    ['\tcall\t_ZN4CajaD1Ev', 'destruye'],
    ['\tcall\t_ZN4CajaC1Ev', 'llama'],
    ['\tleaq\t_ZN4CajaD1Ev(%rip), %rdi', 'otra'],
    ['\tjmp\tputs@PLT', 'llama'],
    ['\tjmp\t.L4', 'otra'],
    ['\tbl\tputs', 'llama'],
    ['\tblt\ta1, a0, .LBB0_2', 'otra'],
    ['\tb\t.LBB0_1', 'otra'],
    ['\tmovq\t-24(%rbp), %rax', 'lee'],
    ['\tmovl\t(%rdi,%rsi,4), %eax', 'lee'],
    ['\tmovq\t%rax, -24(%rbp)', 'otra'],
    ['\tmovl\t$1, (%rax)', 'otra'],
    ['\tcmovgq\t%rdi, %rax', 'otra'],
    ['\tmovzx\tesi, BYTE PTR [rax]', 'lee'],
    ['\tmov\tDWORD PTR [rax], esi', 'otra'],
    ['\tldr\tx0, [sp, #8]', 'lee'],
    ['\tlw\ta0, 0(a1)', 'lee'],
    ['\tfld\tfa0, 0(a1)', 'lee'],
    ['\tlui\ta0, %tprel_hi(mia)', 'otra'],
    ['\tleaq\t(%rdi), %rax', 'otra'],
  ])('«%s»: %s', (instruccion, esperado) => {
    expect(queHace(instruccion)).toBe(esperado);
  });
});
