/** Los programas de Rust y Java, que no tienen preprocesador: cada variante se escribe aquí. */
import { FIGURAS, TIPOS_DE_FIGURA } from '#dominio/laboratorios/lab06/comun/figuras.ts';
import type { TipoDeFigura } from '#dominio/laboratorios/lab06/comun/figuras.ts';
import { OPERACIONES } from '#dominio/laboratorios/lab06/llamar-sin-saber-a-quien/tipos.ts';
import type { Variante } from './casos.ts';

const AREAS: Readonly<Record<TipoDeFigura, readonly [string, string, string]>> = {
  circulo: ['3.141592653589793 * ', 'r', ' * r'],
  rectangulo: ['', 'ancho', ' * alto'],
  triangulo: ['', 'base', ' * altura / 2.0'],
};

const area = (tipo: TipoDeFigura, de = ''): string => {
  const [antes, uno, resto] = AREAS[tipo];
  return `${antes}${de}${uno}${resto.replace('* ', `* ${de}`)}`;
};

const lineas = (partes: readonly string[]): string => partes.join('\n    ');

export function programaDeRust(plantilla: string, { modo, familia, operaciones }: Variante): string {
  const nombres = OPERACIONES.slice(0, operaciones);
  const conId = familia !== 'forma';
  const generico = modo.llamada === 'generico';
  const tipos = TIPOS_DE_FIGURA.map((tipo, cual) => ({ tipo, cual, ...FIGURAS[tipo] }));
  const implementaciones = tipos.map(({ tipo, cual, clase }) => {
    const cuerpos = nombres.map((nombre, posicion) =>
      nombre === 'area'
        ? `fn area(&self) -> f64 { ${area(tipo, 'self.')} }`
        : `fn ${nombre}(&self) -> f64 { ${10 * (cual + 1) + posicion}.0 }`,
    );
    const nombrado = conId
      ? `impl Nombrado for ${clase} { fn codigo(&self) -> u64 { self.id + ${cual} } }`
      : '';
    return `impl Forma for ${clase} { ${cuerpos.join(' ')} }\n${nombrado}`;
  });
  const nuevo = (tipo: TipoDeFigura): string => {
    const { clase, campos } = FIGURAS[tipo];
    const valores = campos.map((campo, posicion) => `${campo}: ${posicion === 0 ? 'a' : 'b'}`);
    return `${clase} { ${[...(conId ? ['id: i as u64 + 1'] : []), ...valores].join(', ')} }`;
  };
  const listas = generico
    ? [
        ...tipos.map(({ tipo, clase }) => `let mut de_${tipo}: Vec<${clase}> = Vec::new();`),
        'for i in 0..n { match figuras[i].0 {',
        ...tipos.map(
          ({ tipo, cual }) =>
            `${cual} if de_${tipo}.capacity() == 0 => { de_${tipo} = Vec::with_capacity(figuras.iter().filter(|f| f.0 == ${cual}).count()); sitios.push((std::mem::take(&mut nombre_${tipo}), de_${tipo}.as_ptr() as usize)); }`,
        ),
        '_ => {} } }',
        'for i in 0..n { let (cual, a, b) = figuras[i]; match cual {',
        ...tipos.map(({ tipo, cual }) => `${cual === 2 ? '_' : cual} => de_${tipo}.push(${nuevo(tipo)}),`),
        '} }',
      ]
    : [
        'let mut lista: Vec<Box<dyn Forma>> = Vec::with_capacity(n);',
        'for i in 0..n { let (cual, a, b) = figuras[i]; lista.push(match cual {',
        ...tipos.map(({ tipo, cual }) => `${cual === 2 ? '_' : cual} => Box::new(${nuevo(tipo)}),`),
        '}); }',
        'sitios.push(("lista".into(), lista.as_ptr() as usize));',
        'for i in 0..n { sitios.push((std::mem::take(&mut nombres[i]), palabras(&*lista[i])[0])); }',
        'let (a, b, i) = (1.0, 1.0, 0usize);',
        ...tipos.flatMap(({ tipo }) => [
          `sitios.push(("tabla-${tipo}".into(), palabras(&${nuevo(tipo)})[1]));`,
          ...(conId
            ? [`sitios.push(("tabla-${tipo}-nombrado".into(), palabras_de_nombrado(&${nuevo(tipo)})[1]));`]
            : []),
        ]),
      ];
  const funciones = tipos.flatMap(({ tipo, clase }) => [
    ...nombres.map(
      (nombre) =>
        `sitios.push(("funcion-${tipo}-${nombre}".into(), <${clase} as Forma>::${nombre} as fn(&${clase}) -> f64 as usize));`,
    ),
    ...(conId
      ? [
          `sitios.push(("funcion-${tipo}-codigo".into(), <${clase} as Nombrado>::codigo as fn(&${clase}) -> u64 as usize));`,
        ]
      : []),
  ]);
  // Los bucles que desensambla `desensamblar.ts`.
  const bucles = generico
    ? [
        '#[inline(always)] fn sumar<F: Forma>(lista: &[F]) -> f64 { let mut s = 0.0; for f in lista { s += f.area(); } s }',
        ...tipos.map(
          ({ tipo, clase }) =>
            `#[unsafe(no_mangle)] pub fn sumar_${tipo}(lista: &[${clase}]) -> f64 { sumar(lista) }`,
        ),
      ]
    : [
        '#[unsafe(no_mangle)] pub fn sumar(lista: &[Box<dyn Forma>]) -> f64 { let mut s = 0.0; for f in lista { s += f.area(); } s }',
      ];
  return plantilla
    .replace('/*@BUCLES*/', bucles.join('\n'))
    .replace('/*@FIRMAS*/', nombres.map((nombre) => `fn ${nombre}(&self) -> f64;`).join(' '))
    .replaceAll('/*@ID*/', conId ? 'id: u64,' : '')
    .replace('/*@IMPLEMENTACIONES*/', implementaciones.join('\n'))
    .replace('/*@LISTAS*/', lineas(listas))
    .replace('/*@FUNCIONES*/', lineas(funciones));
}

export const nombreDeVariante = ({ modo, familia, operaciones }: Variante): string =>
  `${modo.lenguaje}_${modo.llamada}_${familia}_${operaciones}`.replaceAll('-', '_');

/** Una clase de Java que envuelve la jerarquía de una variante. */
export function jerarquiaDeJava(variante: Variante): string {
  const { modo, familia, operaciones } = variante;
  const nombres = OPERACIONES.slice(0, operaciones);
  const cerrada = modo.llamada === 'final' ? 'final ' : '';
  const firmas = nombres.map((nombre) => `double ${nombre}();`);
  const segunda = familia === 'nombrado-y-forma';
  const forma = segunda
    ? `interface Forma { ${firmas.join(' ')} }`
    : `static abstract class Forma { ${firmas.map((firma) => `public abstract ${firma}`).join(' ')} }`;
  const nombrado = segunda
    ? 'static class Nombrado { long id; public long codigo() { return id; } }'
    : familia === 'forma'
      ? ''
      : 'interface Nombrado { long codigo(); }';
  const madre = {
    forma: 'extends Forma',
    'forma-y-nombrado': 'extends Forma implements Nombrado',
    'nombrado-y-forma': 'extends Nombrado implements Forma',
  }[familia];
  const clases = TIPOS_DE_FIGURA.map((tipo) => {
    const { clase, campos } = FIGURAS[tipo];
    const cuerpos = nombres.map(
      (nombre) => `public double ${nombre}() { return ${nombre === 'area' ? area(tipo) : '1'}; }`,
    );
    const suyo = familia === 'forma-y-nombrado' ? 'long id; public long codigo() { return id; }' : '';
    return `static ${cerrada}class ${clase} ${madre} { ${suyo} double ${campos.join(', ')}; ${cuerpos.join(' ')} }`;
  });
  return `class ${nombreDeVariante(variante)} {\n  ${[forma, nombrado, ...clases].join('\n  ')}\n}`;
}

/**
 * Crea las listas de cada caso y lee en crudo las cabeceras, los campos y las clases. Los punteros a
 * clases y métodos los da la JVMCI, la interfaz con la que un compilador externo pregunta a la JVM.
 */
export const programaDeJava = (variantes: readonly Variante[]): string => `import java.io.*;
import java.lang.reflect.*;
import java.util.*;
import jdk.vm.ci.hotspot.*;
import jdk.vm.ci.meta.*;
${variantes.map(jerarquiaDeJava).join('\n')}
public class Figuras {
  static sun.misc.Unsafe u;
  static MetaAccessProvider meta;
  static long puntero(Object de, String metodo) throws Exception {
    Method m = de.getClass().getDeclaredMethod(metodo); m.setAccessible(true); return (Long) m.invoke(de);
  }
  static final Object[] uno = new Object[1];
  static long direccion(Object o) { uno[0] = o; return Integer.toUnsignedLong(u.getInt(uno, 16L)) * 8; }
  static void metodos(Class<?> c, String prefijo, Map<String, Long> sitios) throws Exception {
    for (ResolvedJavaMethod m : meta.lookupJavaType(c).getDeclaredMethods(false)) sitios.put(prefijo + m.getName(), puntero(m, "getMethodPointer"));
  }
  public static void main(String[] args) throws Exception {
    Field f = sun.misc.Unsafe.class.getDeclaredField("theUnsafe"); f.setAccessible(true);
    u = (sun.misc.Unsafe) f.get(null);
    var rt = HotSpotJVMCIRuntime.runtime(); meta = rt.getHostJVMCIBackend().getMetaAccess();
    var cfg = new HotSpotVMConfigAccess(rt.getConfigStore());
    System.out.println(cfg.getFieldValue("CompilerToVM::Data::Universe_narrow_klass_base", Long.class, null));
    var entrada = new BufferedReader(new InputStreamReader(System.in));
    String[] clases = { "Circulo", "Rectangulo", "Triangulo" };
    String[][] campos = { { "r" }, { "ancho", "alto" }, { "base", "altura" } };
    for (String linea; (linea = entrada.readLine()) != null; ) {
      String[] datos = linea.split(" ");
      String variante = datos[0]; boolean conId = !variante.contains("_forma_") || variante.contains("nombrado"), porTipo = variante.contains("_final_");
      int n = Integer.parseInt(datos[1]);
      int[] tipo = new int[n]; double[][] medidas = new double[n][2]; int[] de = new int[3];
      for (int i = 0; i < n; i++) { tipo[i] = Integer.parseInt(datos[2 + 3 * i]); medidas[i][0] = Double.parseDouble(datos[3 + 3 * i]); medidas[i][1] = Double.parseDouble(datos[4 + 3 * i]); de[tipo[i]]++; }
      Class<?>[] c = new Class<?>[3]; long[][] sitio = new long[3][2]; long[] id = new long[3];
      Class<?> forma = Class.forName(variante + "$Forma");
      for (int t = 0; t < 3; t++) {
        c[t] = Class.forName(variante + "$" + clases[t]); u.ensureClassInitialized(c[t]); Array.newInstance(c[t], 0);
        for (int k = 0; k < campos[t].length; k++) sitio[t][k] = u.objectFieldOffset(c[t].getDeclaredField(campos[t][k]));
        if (conId) id[t] = u.objectFieldOffset((variante.contains("nombrado_y") ? c[t].getSuperclass() : c[t]).getDeclaredField("id"));
      }
      Object[] objetos = new Object[n]; Object[][] listas = new Object[3][]; int[] puestos = new int[3];
      // Desde aquí hasta que están todos los objetos no se pide nada más: van seguidos en el montón.
      if (porTipo) { for (int i = 0; i < n; i++) if (listas[tipo[i]] == null) listas[tipo[i]] = (Object[]) Array.newInstance(c[tipo[i]], de[tipo[i]]); }
      else listas[0] = (Object[]) Array.newInstance(forma, n);
      for (int i = 0; i < n; i++) objetos[i] = u.allocateInstance(c[tipo[i]]);
      for (int i = 0; i < n; i++) {
        int t = tipo[i], l = porTipo ? t : 0;
        for (int k = 0; k < campos[t].length; k++) u.putDouble(objetos[i], sitio[t][k], medidas[i][k]);
        if (conId) u.putLong(objetos[i], id[t], i + 1);
        listas[l][puestos[l]++] = objetos[i];
      }
      Map<String, Long> sitios = new LinkedHashMap<>();
      if (porTipo) { for (int t = 0; t < 3; t++) if (listas[t] != null) sitios.put("lista-" + clases[t].toLowerCase(), direccion(listas[t])); }
      else sitios.put("lista", direccion(listas[0]));
      for (int i = 0; i < n; i++) sitios.put("objeto-" + (i + 1), direccion(objetos[i]));
      metodos(Object.class, "Object.", sitios);
      for (int t = 0; t < 3; t++) {
        sitios.put("clase-" + clases[t].toLowerCase(), puntero(meta.lookupJavaType(c[t]), "getKlassPointer"));
        metodos(c[t], "metodo-" + clases[t].toLowerCase() + "-", sitios);
        for (Class<?> s : c[t].getInterfaces()) sitios.put("interfaz", puntero(meta.lookupJavaType(s), "getKlassPointer"));
        if (variante.contains("nombrado_y")) metodos(c[t].getSuperclass(), "metodo-", sitios);
      }
      StringBuilder s = new StringBuilder();
      for (int p = 2 + 3 * n; p < datos.length; p += 3) {
        Long donde = sitios.get(datos[p]);
        long sitioReal = (donde == null ? 0 : donde) + Long.parseLong(datos[p + 1]);
        s.append(' ').append(donde == null ? "?" : datos[p + 2].equals("4") ? Integer.toUnsignedString(u.getInt(sitioReal)) : Long.toUnsignedString(u.getLong(sitioReal)));
      }
      StringBuilder d = new StringBuilder();
      for (var e : sitios.entrySet()) d.append(d.length() == 0 ? "" : " ").append(e.getKey()).append(' ').append(e.getValue());
      System.out.println(d + "|" + s.toString().trim());
    }
  }
}
`;
