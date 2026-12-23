import java.util.*;

public class Recorrer {
    record Punto(int x) {}

    static long suma(Punto[] todos) {
        long suma = 0;
        for (Punto uno : todos) suma += uno.x();
        return suma;
    }

    /** Lo que tarda la más rápida de veinte vueltas. */
    static long mide(Punto[] todos) {
        long mejor = Long.MAX_VALUE;
        for (int vez = 0; vez < 20; vez++) {
            long antes = System.nanoTime();
            if (suma(todos) < 0) throw new AssertionError();
            mejor = Math.min(mejor, System.nanoTime() - antes);
        }
        return mejor;
    }

    public static void main(String[] args) {
        Punto[] todos = new Punto[4_000_000];
        for (int i = 0; i < todos.length; i++) todos[i] = new Punto(i);
        double enOrden = mide(todos);
        Collections.shuffle(Arrays.asList(todos), new Random(7));
        double barajados = mide(todos);
        System.gc();
        System.out.printf("barajados: %.1f veces más%ntras recoger: %.1f%n", barajados / enOrden, mide(todos) / enOrden);
    }
}
