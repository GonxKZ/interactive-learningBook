/**
 * Ejecuta los bucles de Java hasta que los compila C2 y saca su código y el de los repartidores que crea
 * la JVM para las llamadas por tabla. El JDK no trae desensamblador: escribe los bytes y los lee `objdump`.
 */
import { FIGURAS, TIPOS_DE_FIGURA } from '#dominio/laboratorios/lab06/comun/figuras.ts';
import type { Variante } from './casos.ts';
import { jerarquiaDeJava, nombreDeVariante } from './programas.ts';

function bucle(variante: Variante): string {
  const clase = nombreDeVariante(variante);
  const recorrer = (tipo: string, nombre: string): string =>
    `static double ${nombre}(${clase}.${tipo}[] lista) { double s = 0; for (${clase}.${tipo} f : lista) s += f.area(); return s; }`;
  const crear = TIPOS_DE_FIGURA.map((tipo) => {
    const nombre = `${clase}.${FIGURAS[tipo].clase}`;
    const campos = FIGURAS[tipo].campos.map((campo) => `f.${campo} = i + 1;`).join(' ');
    return { tipo, nombre, cuerpo: `${nombre} f = new ${nombre}(); ${campos}` };
  });
  if (variante.modo.llamada === 'final') {
    const listas = crear.map(
      ({ tipo, nombre, cuerpo }) =>
        `${nombre}[] ${tipo} = new ${nombre}[999]; for (int i = 0; i < 999; i++) { ${cuerpo} ${tipo}[i] = f; }`,
    );
    const vueltas = crear.map(({ tipo }) => `t += sumar_${tipo}(${tipo});`);
    return `class B_${clase} {
  ${crear.map(({ tipo }) => recorrer(FIGURAS[tipo].clase, `sumar_${tipo}`)).join('\n  ')}
  static double correr() { ${listas.join(' ')} double t = 0; for (int k = 0; k < 20000; k++) { ${vueltas.join(' ')} } return t; }
}`;
  }
  const casos = crear.map(({ cuerpo }, cual) => `if (i % 3 == ${cual}) { ${cuerpo} lista[i] = f; }`);
  return `class B_${clase} {
  ${recorrer('Forma', 'sumar')}
  static double correr() { ${clase}.Forma[] lista = new ${clase}.Forma[999]; for (int i = 0; i < 999; i++) { ${casos.join(' ')} } double t = 0; for (int k = 0; k < 20000; k++) t += sumar(lista); return t; }
}`;
}

/** Tras los bucles pregunta con `jcmd` dónde están los repartidores y copia sus bytes de la memoria. */
export const programaDeBucles = (variantes: readonly Variante[]): string => `import java.lang.reflect.Field;
${variantes.map((variante) => `${jerarquiaDeJava(variante)}\n${bucle(variante)}`).join('\n')}
public class Bucles {
  public static void main(String[] args) throws Exception {
    double t = ${variantes.map((variante) => `B_${nombreDeVariante(variante)}.correr()`).join(' + ')};
    System.err.println(t);
    var jcmd = new ProcessBuilder("jcmd", Long.toString(ProcessHandle.current().pid()), "Compiler.CodeHeap_Analytics", "all").redirectErrorStream(true).start();
    String salida = new String(jcmd.getInputStream().readAllBytes());
    Field f = sun.misc.Unsafe.class.getDeclaredField("theUnsafe"); f.setAccessible(true);
    var u = (sun.misc.Unsafe) f.get(null);
    for (String linea : salida.split("\\n")) {
      if (!linea.contains("vtable chunks") || linea.contains("buffer blob")) continue;
      String[] partes = linea.trim().split("\\\\s+");
      long donde = Long.parseUnsignedLong(partes[0].substring(2), 16);
      int tamano = Integer.parseInt(partes[2].replaceAll("[^0-9a-fx]", "").substring(2).replaceAll("\\\\(.*", ""), 16);
      StringBuilder s = new StringBuilder("REPARTIDORES 0x" + Long.toHexString(donde) + ": ");
      for (int i = 0; i < tamano; i++) s.append(String.format("%02x", u.getByte(donde + i)));
      System.out.println(s);
    }
  }
}
`;
