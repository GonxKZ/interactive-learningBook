// `ArrayList<Integer>` e `int[]`. Lee un caso por línea y escribe la memoria de cada uno.
import java.io.*;
import java.util.*;
import sun.misc.Unsafe;

public class Listas {
  static final Unsafe U = unsafe();
  static final Object[] UNO = new Object[1];
  static final long ELEMENTOS = sitioDeLosElementos();

  static Unsafe unsafe() {
    try {
      var campo = Unsafe.class.getDeclaredField("theUnsafe");
      campo.setAccessible(true);
      return (Unsafe) campo.get(null);
    } catch (ReflectiveOperationException error) {
      throw new AssertionError(error);
    }
  }

  static long sitioDeLosElementos() {
    try {
      return U.objectFieldOffset(ArrayList.class.getDeclaredField("elementData"));
    } catch (ReflectiveOperationException error) {
      throw new AssertionError(error);
    }
  }

  /** Dónde está un objeto: su referencia de cuatro bytes, por ocho. */
  static long direccion(Object objeto) {
    UNO[0] = objeto;
    return Integer.toUnsignedLong(U.getInt(UNO, 16L)) * 8;
  }

  static String octetos(long direccion) {
    int valor = U.getInt(direccion);
    return String.format("%02x %02x %02x %02x", valor & 255, valor >> 8 & 255, valor >> 16 & 255, valor >>> 24);
  }

  static String conCajas(int[] orden, int[] numeros) {
    int n = numeros.length;
    Integer[] cajas = new Integer[n];
    ArrayList<Integer> lista = new ArrayList<>(n);
    for (int puesto : orden) cajas[puesto] = numeros[puesto];
    Object siguiente = new Object();
    for (Integer caja : cajas) lista.add(caja);
    long arreglo = direccion(U.getObject(lista, ELEMENTOS)), primero = arreglo + 16;
    long pedidos = direccion(siguiente) - direccion(lista);
    long hechas = direccion(Integer.valueOf(-128));
    int clase = U.getInt(hechas + 8);
    StringBuilder salida = new StringBuilder("pedidos " + pedidos);
    for (int i = 0; i < n; i++) {
      long caja = Integer.toUnsignedLong(U.getInt(primero + 4L * i)) * 8;
      if (U.getInt(caja + 8) != clase) throw new AssertionError("No es un Integer");
      boolean hecha = caja >= hechas && caja < hechas + 256 * 16;
      salida.append("|" + i + (hecha ? " hecha+" + (caja - hechas) : " suelto+" + (caja - primero)));
      salida.append(" " + octetos(caja + 12));
    }
    salida.append("|iguales ");
    for (int i = 0; i + 1 < n; i++) salida.append(lista.get(i) == lista.get(i + 1) ? 1 : 0);
    return salida.toString();
  }

  static String sinCajas(int[] numeros) {
    int[] lista = new int[numeros.length];
    Object siguiente = new Object();
    for (int i = 0; i < lista.length; i++) lista[i] = numeros[i];
    long inicio = direccion(lista);
    StringBuilder salida = new StringBuilder("pedidos " + (direccion(siguiente) - inicio));
    for (int i = 0; i < lista.length; i++) salida.append("|" + i + " " + octetos(inicio + 16 + 4L * i));
    salida.append("|iguales ");
    for (int i = 0; i + 1 < lista.length; i++) salida.append(lista[i] == lista[i + 1] ? 1 : 0);
    return salida.toString();
  }

  static long sumarCajas(ArrayList<Integer> lista) {
    long suma = 0;
    for (int numero : lista) suma += numero;
    return suma;
  }

  static long sumarEnteros(int[] lista) {
    long suma = 0;
    for (int numero : lista) suma += numero;
    return suma;
  }

  public static void main(String[] args) throws IOException {
    if (args.length > 0) {
      ArrayList<Integer> cajas = new ArrayList<>();
      for (int i = 0; i < 1000; i++) cajas.add(i * 7);
      int[] enteros = new int[1000];
      long suma = 0;
      for (int vuelta = 0; vuelta < 30_000; vuelta++) suma += sumarCajas(cajas) + sumarEnteros(enteros);
      System.out.println("suma " + suma);
      return;
    }
    // Se crean antes de medir, para que nada de esto caiga en medio de una lista.
    direccion("calentar");
    var entrada = new BufferedReader(new InputStreamReader(System.in));
    for (String linea = entrada.readLine(); linea != null; linea = entrada.readLine()) {
      String[] partes = linea.split(" ");
      int n = Integer.parseInt(partes[1]);
      int[] orden = new int[n], numeros = new int[n];
      for (int i = 0; i < n; i++) orden[i] = Integer.parseInt(partes[2 + i]);
      for (int i = 0; i < n; i++) numeros[i] = Integer.parseInt(partes[2 + n + i]);
      System.out.println(partes[0].equals("cajas") ? conCajas(orden, numeros) : sinCajas(numeros));
    }
  }
}
