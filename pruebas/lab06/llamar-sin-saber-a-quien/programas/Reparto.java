// A dónde va la llamada de un bucle de Java por el que ya han pasado tres clases, y qué le deja en `rax`.
// Busca con `jcmd` dónde está compilado cada bucle, encuentra en él `movabs rax,…; call …` y lee con `Unsafe`
// el par de interfaces. `Plana` hereda `area` de `Forma`, así que las dos palabras del par no pueden confundirse.
import java.lang.reflect.Field;
import java.util.ArrayList;
import java.util.List;

public class Reparto {
  interface Forma { double area(); }
  interface Plana extends Forma { }
  static final class Circulo implements Plana { double r = 2; public double area() { return Math.PI * r * r; } }
  static final class Rectangulo implements Plana { double ancho = 2, alto = 3; public double area() { return ancho * alto; } }
  static final class Triangulo implements Plana { double base = 2, altura = 3; public double area() { return base * altura / 2; } }

  static double sumar(Plana[] lista) { double s = 0; for (Plana f : lista) s += f.area(); return s; }
  static double restar(Plana[] lista) { double s = 0; for (Plana f : lista) s -= f.area(); return s; }

  static sun.misc.Unsafe u;

  /** La dirección que Java guarda en un `Class` para llegar a lo que la JVM sabe de esa clase. */
  static long deLaJvm(Class<?> clase) { return u.getLong(clase, 16L); }

  static String nombre(long direccion) {
    return direccion == deLaJvm(Forma.class) ? "Forma" : direccion == deLaJvm(Plana.class) ? "Plana" : "otra";
  }

  record Llamada(boolean fuera, long reparto, String en0, String en8) { }

  /** La llamada del último código compilado de un bucle, que es el que ya ha visto las tres clases. */
  static Llamada buscar(String[] codigos, String bucle) {
    List<Llamada> vistas = new ArrayList<>();
    for (String linea : codigos) {
      if (!linea.contains("Reparto." + bucle)) continue;
      String[] sitios = linea.replaceAll(".*\\[", "").replaceAll("[\\],-]", " ").trim().split("\\s+");
      long desde = Long.decode(sitios[1]), hasta = Long.decode(sitios[2]);
      for (long i = desde; i < hasta - 15; i++) {
        if (u.getByte(i) != 0x48 || (u.getByte(i + 1) & 0xff) != 0xb8 || (u.getByte(i + 10) & 0xff) != 0xe8) continue;
        long par = u.getLong(i + 2), destino = i + 15 + u.getInt(i + 11);
        if (par > 4096) vistas.add(new Llamada(destino < desde || destino >= hasta, destino, nombre(u.getLong(par)), nombre(u.getLong(par + 8))));
      }
    }
    return vistas.getLast();
  }

  public static void main(String[] args) throws Exception {
    Field f = sun.misc.Unsafe.class.getDeclaredField("theUnsafe");
    f.setAccessible(true);
    u = (sun.misc.Unsafe) f.get(null);
    Plana[] lista = new Plana[999];
    for (int i = 0; i < 999; i++) lista[i] = i % 3 == 0 ? new Circulo() : i % 3 == 1 ? new Rectangulo() : new Triangulo();
    double t = 0;
    for (int k = 0; k < 20000; k++) t += sumar(lista) + 2 * restar(lista);
    System.err.println(t);
    var jcmd = new ProcessBuilder("jcmd", Long.toString(ProcessHandle.current().pid()), "Compiler.codelist").start();
    String[] codigos = new String(jcmd.getInputStream().readAllBytes()).split("\n");
    Llamada una = buscar(codigos, "sumar"), otra = buscar(codigos, "restar");
    System.out.printf("{\"en0\":\"%s\",\"en8\":\"%s\",\"fueraDelBucle\":%b,\"compartido\":%b}%n",
        una.en0, una.en8, una.fuera && otra.fuera, una.reparto == otra.reparto);
  }
}
