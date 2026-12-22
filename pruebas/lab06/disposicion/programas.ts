/** Los programas en C, C++, Java y Rust que miden de verdad lo que el modelo calcula. */
import type { Campo, Escalar } from '#dominio/laboratorios/lab06/comun/c.ts';
import type { ClaseCpp } from '#dominio/laboratorios/lab06/comun/cpp.ts';
import type { ClaseJava, InterfazJava, MetodoJava } from '#dominio/laboratorios/lab06/comun/java.ts';
import type { CasoDeInterfaces, CasoDeRust } from './casos.ts';

const EN_C: Readonly<Record<Escalar, string>> = {
  char: 'char',
  short: 'short',
  int: 'int',
  long: 'long',
  float: 'float',
  double: 'double',
  puntero: 'void*',
};

const declarar = (campos: readonly Campo[]): string =>
  campos.map(({ nombre, tipo }) => `${EN_C[tipo]} ${nombre};`).join(' ');

export function programaDeC(structs: readonly (readonly Campo[])[]): string {
  const tipos = structs.map((campos, indice) => `struct S${indice} { ${declarar(campos)} };`);
  const lineas = structs.map((campos, indice) => {
    const formato = campos.map(({ nombre }) => `${nombre}@%zu`).join(',');
    const valores = campos.map(({ nombre }) => `, offsetof(struct S${indice}, ${nombre})`).join('');
    return `printf("%zu/%zu|${formato}\\n", sizeof(struct S${indice}), _Alignof(struct S${indice})${valores});`;
  });
  return `#include <stddef.h>\n#include <stdio.h>\n${tipos.join('\n')}\nint main(void) {\n${lineas.join('\n')}\n}\n`;
}

/** Cada tanda empieza donde el montón está sin tocar: detrás del último bloque pedido. */
export function programaDeMalloc(tandas: readonly (readonly number[])[]): string {
  const cuerpos = tandas.map((pedidos) => `tanda((size_t[]){${pedidos.join(', ')}}, ${pedidos.length});`);
  return `#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
static char salida[1 << 16];
static void tanda(const size_t *pedidos, int cuantos) {
  uintptr_t direcciones[16];
  for (int i = 0; i < cuantos; i++) direcciones[i] = (uintptr_t)malloc(pedidos[i]);
  for (int i = 0; i < cuantos; i++)
    printf("%s+%zu:%zu", i ? " " : "", i ? direcciones[i] - direcciones[i - 1] : 0, ((size_t *)direcciones[i])[-1]);
  putchar('\\n');
}
int main(void) {
  setvbuf(stdout, salida, _IOFBF, sizeof salida);
${cuerpos.join('\n')}
}
`;
}

const esPura = (clase: ClaseCpp, funcion: string): boolean => clase.puras?.includes(funcion) === true;

function claseDeCpp(clase: ClaseCpp): string {
  const destructor = `virtual ~${clase.nombre}() {}`;
  const virtuales = clase.virtuales.map((funcion, posicion) =>
    esPura(clase, funcion)
      ? `virtual int ${funcion}() = 0;`
      : `virtual int ${funcion}() { return ${posicion}; }`,
  );
  const partes = [
    clase.constructorPropio === true ? `${clase.nombre}() {}` : '',
    declarar(clase.campos),
    clase.destructorVirtual === 'antes' ? destructor : '',
    ...virtuales,
    clase.destructorVirtual === 'despues' ? destructor : '',
  ];
  const bases = clase.bases.length === 0 ? '' : ` : ${clase.bases.join(', ')}`;
  return `struct ${clase.nombre}${bases} { ${partes.filter((parte) => parte !== '').join(' ')} };`;
}

function antepasadas(clases: readonly ClaseCpp[], nombre: string): readonly string[] {
  const clase = clases.find((otra) => otra.nombre === nombre);
  return (clase?.bases ?? []).flatMap((base) => [base, ...antepasadas(clases, base)]);
}

export function programaDeCpp(jerarquias: readonly (readonly ClaseCpp[])[]): string {
  const tipos = jerarquias.flat().map(claseDeCpp);
  const medidas = jerarquias.map((clases, indice) => {
    const nombre = clases.at(-1)?.nombre ?? '';
    const bases = antepasadas(clases, nombre);
    const enBase = bases.map((base) => `sitio("${base}", (char*)static_cast<${base}*>(p) - (char*)p);`);
    const campos = clases
      .filter((clase) => clase.nombre === nombre || bases.includes(clase.nombre))
      .flatMap((clase) =>
        clase.campos.map((campo) => `sitio("${campo.nombre}", (char*)&p->${campo.nombre} - (char*)p);`),
      );
    return `static void caso${indice}() {
  auto* p = reinterpret_cast<${nombre}*>(0x10000);
  printf("%zu/%zu|", sizeof(${nombre}), alignof(${nombre}));
  ${enBase.join(' ')} putchar('|'); primero = true;
  ${campos.join(' ')} putchar('\\t'); primero = true;
  volcar<${nombre}>("_ZTV${nombre.length}${nombre}");
}`;
  });
  return `#include <cstdio>
#include <cstdint>
#include <cstring>
#include <new>
#include <type_traits>
#include <dlfcn.h>
#include <link.h>
static bool primero = true;
static void sitio(const char* nombre, long donde) { printf("%s%s@%ld", primero ? "" : ",", nombre, donde); primero = false; }
static const char* simbolo(uintptr_t direccion, uintptr_t* inicio) {
  Dl_info info;
  if (direccion < 0x100000 || !dladdr((void*)direccion, &info) || !info.dli_sname) return nullptr;
  *inicio = (uintptr_t)info.dli_saddr;
  return info.dli_sname;
}
template <class T> static void volcar(const char* tabla) {
  if constexpr (std::is_polymorphic_v<T> && !std::is_abstract_v<T>) {
    alignas(16) static char sitio[sizeof(T)];
    memset(sitio, 0, sizeof sitio);
    T* objeto = new (sitio) T;
    bool uno = true;
    for (size_t i = 0; i + 8 <= sizeof(T); i += 8) {
      uintptr_t palabra, inicio; memcpy(&palabra, (char*)objeto + i, 8);
      const char* nombre = simbolo(palabra, &inicio);
      if (nombre && !strcmp(nombre, tabla)) { printf("%s%zu>%zu", uno ? "" : ",", i, (size_t)(palabra - inicio)); uno = false; }
    }
  } else if constexpr (std::is_abstract_v<T>) printf("?");
  putchar('\\t');
  void* grupo = dlsym(RTLD_DEFAULT, tabla);
  if (!grupo) { puts(std::is_polymorphic_v<T> ? "?" : ""); return; }
  Dl_info info; ElfW(Sym)* entrada = nullptr;
  dladdr1(grupo, &info, (void**)&entrada, RTLD_DL_SYMENT);
  for (size_t i = 0; i < entrada->st_size / 8; i++) {
    uintptr_t palabra = ((uintptr_t*)grupo)[i], inicio;
    const char* nombre = simbolo(palabra, &inicio);
    if (nombre) printf("%s%s", i ? ";" : "", nombre); else printf("%s%ld", i ? ";" : "", (long)palabra);
  }
  putchar('\\n');
}
${tipos.join('\n')}
${medidas.join('\n')}
int main() {
${jerarquias.map((_, indice) => `  caso${indice}(); primero = true;`).join('\n')}
}
`;
}

const EN_JAVA = {
  boolean: 'boolean',
  byte: 'byte',
  char: 'char',
  short: 'short',
  int: 'int',
  float: 'float',
  long: 'long',
  double: 'double',
  referencia: 'Object',
} as const;

function metodoDeJava({ nombre, acceso, final, estatico }: MetodoJava): string {
  const palabras = [
    acceso === 'paquete' ? '' : acceso,
    estatico === true ? 'static' : '',
    final === true ? 'final' : '',
    'int',
  ];
  return `${palabras.filter((palabra) => palabra !== '').join(' ')} ${nombre}() { return 0; }`;
}

function claseDeJava(clase: ClaseJava): string {
  const campos = clase.campos.map(({ nombre, tipo }) => `${EN_JAVA[tipo]} ${nombre};`);
  const madre = clase.padre === null ? '' : ` extends ${clase.padre}`;
  const partes = [...campos, ...clase.metodos.map(metodoDeJava)].join(' ');
  return `${clase.final === true ? 'final ' : ''}class ${clase.nombre}${madre} { ${partes} }`;
}

/**
 * Lee los desplazamientos con `Unsafe` y las tablas de métodos en crudo, en la dirección de cada clase.
 * Los huecos de cada método los da la JVMCI, la interfaz con la que un compilador externo pregunta a la
 * máquina virtual.
 */
export function programaDeJava(jerarquias: readonly (readonly ClaseJava[])[]): string {
  return `import java.lang.reflect.*;
import java.util.*;
import jdk.vm.ci.hotspot.*;
import jdk.vm.ci.meta.*;
${jerarquias.flat().map(claseDeJava).join('\n')}
public class Medir {
  static sun.misc.Unsafe u;
  static MetaAccessProvider meta;
  static long base; static int tabla, largo;
  static long clase(Object o) { return base + Integer.toUnsignedLong(u.getInt(o, 8L)); }
  static void caso(String prefijo, int cuantas) throws Exception {
    StringBuilder objetos = new StringBuilder(), tablas = new StringBuilder(), sin = new StringBuilder();
    Map<Long, String> metodos = new HashMap<>();
    nombrar(new Object(), Object.class, metodos, null);
    for (int i = 0; i < cuantas; i++) {
      Class<?> c = Class.forName(prefijo + i);
      Object o = u.allocateInstance(c);
      u.ensureClassInitialized(c);
      var tipo = (HotSpotResolvedObjectType) meta.lookupJavaType(c);
      objetos.append(i == 0 ? "" : "|").append(tipo.instanceSize()).append(':');
      List<String> campos = new ArrayList<>();
      for (Class<?> k = c; k != null; k = k.getSuperclass())
        for (Field f : k.getDeclaredFields()) if (!Modifier.isStatic(f.getModifiers())) campos.add(f.getName() + "@" + u.objectFieldOffset(f));
      Collections.sort(campos); objetos.append(String.join(",", campos));
      nombrar(o, c, metodos, sin);
      long k = clase(o); int n = u.getInt(k + largo);
      tablas.append(i == 0 ? "" : "|");
      for (int h = 0; h < n; h++) tablas.append(h == 0 ? "" : ",").append(metodos.getOrDefault(u.getLong(k + tabla + 8L * h), "?"));
    }
    System.out.println(objetos + "\\t" + tablas + "\\t" + sin);
  }
  static void nombrar(Object o, Class<?> c, Map<Long, String> metodos, StringBuilder sin) {
    var tipo = (HotSpotResolvedObjectType) meta.lookupJavaType(c);
    for (ResolvedJavaMethod m : tipo.getDeclaredMethods(false)) {
      var h = (HotSpotResolvedJavaMethod) m;
      if (h.isInVirtualMethodTable(tipo)) metodos.put(u.getLong(clase(o) + h.vtableEntryOffset(tipo)), c.getSimpleName() + "." + m.getName());
      else if (sin != null) sin.append(sin.length() == 0 ? "" : ",").append(c.getSimpleName()).append('.').append(m.getName());
    }
  }
  public static void main(String[] args) throws Exception {
    Field f = sun.misc.Unsafe.class.getDeclaredField("theUnsafe"); f.setAccessible(true);
    u = (sun.misc.Unsafe) f.get(null);
    var rt = HotSpotJVMCIRuntime.runtime();
    meta = rt.getHostJVMCIBackend().getMetaAccess();
    var cfg = new HotSpotVMConfigAccess(rt.getConfigStore());
    base = cfg.getFieldValue("CompilerToVM::Data::Universe_narrow_klass_base", Long.class, null);
    tabla = cfg.getFieldValue("CompilerToVM::Data::Klass_vtable_start_offset", Integer.class, null);
    largo = cfg.getFieldValue("CompilerToVM::Data::Klass_vtable_length_offset", Integer.class, null);
    int[] cuantas = { ${jerarquias.map((clases) => clases.length).join(', ')} };
    for (int i = 0; i < cuantas.length; i++) caso("J" + i + "n", cuantas[i]);
  }
}
`;
}

const cuerpoDeInterfaces = (interfaces: readonly InterfazJava[]): string =>
  interfaces
    .flatMap(({ metodos }) => metodos.map((metodo) => `public int ${metodo}() { return 0; }`))
    .join(' ');

const implementar = (interfaces: readonly InterfazJava[]): string =>
  interfaces.length === 0 ? '' : ` implements ${interfaces.map(({ nombre }) => nombre).join(', ')}`;

/** Lee en crudo la tabla de interfaces, que va detrás de la de métodos, y da nombre a cada palabra. */
export function programaDeInterfaces(casos: readonly CasoDeInterfaces[]): string {
  const tipos = casos.flatMap(({ deLaMadre, propias }, indice) => [
    ...[...deLaMadre, ...propias].map(
      ({ nombre, metodos }) =>
        `interface ${nombre} { ${metodos.map((metodo) => `int ${metodo}();`).join(' ')} }`,
    ),
    `class M${indice}${implementar(deLaMadre)} { ${cuerpoDeInterfaces(deLaMadre)} }`,
    `class C${indice} extends M${indice}${implementar(propias)} { ${cuerpoDeInterfaces(propias)} }`,
  ]);
  return `import java.lang.reflect.*;
import java.util.*;
import jdk.vm.ci.hotspot.*;
import jdk.vm.ci.meta.*;
${tipos.join('\n')}
public class Interfaces {
  static long puntero(Object de, String metodo) throws Exception {
    Method m = de.getClass().getDeclaredMethod(metodo); m.setAccessible(true); return (Long) m.invoke(de);
  }
  public static void main(String[] args) throws Exception {
    Field f = sun.misc.Unsafe.class.getDeclaredField("theUnsafe"); f.setAccessible(true);
    var u = (sun.misc.Unsafe) f.get(null);
    var rt = HotSpotJVMCIRuntime.runtime(); var meta = rt.getHostJVMCIBackend().getMetaAccess();
    var cfg = new HotSpotVMConfigAccess(rt.getConfigStore());
    long base = cfg.getFieldValue("CompilerToVM::Data::Universe_narrow_klass_base", Long.class, null);
    int tabla = cfg.getFieldValue("CompilerToVM::Data::Klass_vtable_start_offset", Integer.class, null);
    int largo = cfg.getFieldValue("CompilerToVM::Data::Klass_vtable_length_offset", Integer.class, null);
    for (int i = 0; i < ${casos.length}; i++) {
      Class<?> c = Class.forName("C" + i);
      long k = base + Integer.toUnsignedLong(u.getInt(u.allocateInstance(c), 8L));
      Map<Long, String> nombres = new HashMap<>();
      int palabras = 2;
      for (Class<?> d = c; d != Object.class; d = d.getSuperclass()) {
        for (Class<?> s : d.getInterfaces()) { nombres.put(puntero(meta.lookupJavaType(s), "getKlassPointer"), s.getSimpleName()); palabras += 2; }
        for (ResolvedJavaMethod m : meta.lookupJavaType(d).getDeclaredMethods(false)) { nombres.put(puntero(m, "getMethodPointer"), m.getName()); palabras++; }
      }
      int n = u.getInt(k + largo);
      StringBuilder s = new StringBuilder(n + "|");
      for (int p = 0; p < palabras; p++) { long w = u.getLong(k + tabla + 8L * (n + p)); s.append(p == 0 ? "" : ",").append(nombres.getOrDefault(w, Long.toString(w))); }
      System.out.println(s);
    }
  }
}
`;
}

export function programaDeRust(casos: readonly CasoDeRust[]): string {
  const bloques = casos.map(({ campos, metodos, conDestruccion }, indice) => {
    const nombres = Array.from({ length: metodos }, (_, posicion) => `m${posicion}`);
    const declarados = campos.map(({ nombre, tipo }) => `${nombre}: ${tipo}`).join(', ');
    const ceros = campos.map(({ nombre, tipo }) => `${nombre}: 0 as ${tipo}`).join(', ');
    const firmas = nombres.map((nombre) => `fn ${nombre}(&self) -> usize;`).join(' ');
    const cuerpos = nombres
      .map((nombre, posicion) => `fn ${nombre}(&self) -> usize { ${indice * 8 + posicion} }`)
      .join(' ');
    const sitios = campos.map(({ nombre }) => `("${nombre}", offset_of!(S, ${nombre}))`).join(', ');
    const funciones = nombres.map(
      (nombre) => `("${nombre}", <S as R>::${nombre} as fn(&S) -> usize as usize)`,
    );
    return `fn caso${indice}() {
  trait R { ${firmas} }
  struct S { ${declarados} }
  impl R for S { ${cuerpos} }
  ${conDestruccion ? 'impl Drop for S { fn drop(&mut self) { std::hint::black_box(1); } }' : ''}
  let s = S { ${ceros} };
  let sitios: &[(&str, usize)] = &[${sitios}];
  medir(&s as &dyn R as *const dyn R as *const (), unsafe { transmute::<&dyn R, [usize; 2]>(&s)[1] }, size_of_val(&s as &dyn R), align_of_val(&s as &dyn R), sitios, &[${funciones.join(', ')}]);
}`;
  });
  return `#![allow(dead_code, unused)]
use std::mem::{align_of_val, offset_of, size_of_val, transmute};
fn medir(_datos: *const (), tabla: usize, tamano: usize, alineacion: usize, sitios: &[(&str, usize)], funciones: &[(&str, usize)]) {
  let mut lista: Vec<String> = sitios.iter().map(|(n, d)| format!("{n}@{d}")).collect();
  lista.sort();
  let palabra = |i: usize| unsafe { *(tabla as *const usize).add(i) };
  let mut entradas = vec![if palabra(0) == 0 { "0".to_string() } else { "destruir".to_string() }, palabra(1).to_string(), palabra(2).to_string()];
  for i in 0..funciones.len() {
    let f = palabra(3 + i);
    entradas.push(funciones.iter().find(|(_, d)| *d == f).map_or("?".to_string(), |(n, _)| n.to_string()));
  }
  println!("{tamano}/{alineacion}|{}|{}", lista.join(","), entradas.join(";"));
}
${bloques.join('\n')}
fn main() {
${casos.map((_, indice) => `  caso${indice}();`).join('\n')}
}
`;
}
