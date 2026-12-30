import java.util.ArrayList;

class Pila<T> {
    ArrayList<T> datos = new ArrayList<>();
    void meter(T x) { datos.add(x); }
}

class Medir {
    static <T extends Comparable<T>> int mayores(Pila<T> p, T que) {
        int n = 0;
        for (T x : p.datos)
            if (x.compareTo(que) > 0) ++n;
        return n;
    }
    static int sinGenerico(int[] datos, int que) {
        int n = 0;
        for (int x : datos)
            if (x > que) ++n;
        return n;
    }

    static Pila<Integer> llenar(long cuantos) {
        Pila<Integer> p = new Pila<>();
        for (long i = 0; i < cuantos; ++i)
            p.meter((int) (1000 + i * 7919 % 1_000_003));
        return p;
    }
    static long ocupado() {
        for (int i = 0; i < 5; ++i) System.gc();
        Runtime r = Runtime.getRuntime();
        return r.totalMemory() - r.freeMemory();
    }

    public static void main(String[] args) {
        long antes = ocupado();
        Pila<Integer> muchas = llenar(1_000_000);
        long ocupa = ocupado() - antes;
        Pila<Integer> pocas = llenar(10_000);
        int[] suelta = pocas.datos.stream().mapToInt(x -> x).toArray();
        long[] mejor = {Long.MAX_VALUE, Long.MAX_VALUE};
        long suma = 0;
        if (args.length > 0) {
            Pila<String> textos = new Pila<>();
            Pila<Double> decimales = new Pila<>();
            for (int x : suelta) {
                textos.meter("" + x);
                decimales.meter(x + 0.5);
            }
            for (int i = 0; i < 3000; ++i)
                suma += mayores(textos, "5") + mayores(decimales, 5e5);
        }
        long fin = System.nanoTime() + 6_000_000_000L;
        while (System.nanoTime() < fin) {
            long a = System.nanoTime();
            suma += mayores(pocas, 500_000);
            long b = System.nanoTime();
            suma += sinGenerico(suelta, 500_000);
            long c = System.nanoTime();
            mejor[0] = Math.min(mejor[0], b - a);
            mejor[1] = Math.min(mejor[1], c - b);
        }
        System.err.println(suma + muchas.datos.size());
        if (args.length > 0) {
            System.out.println("con_3_tipos 0 " + mejor[0] / 1e3);
            return;
        }
        System.out.println("Java " + ocupa / 1e6 + " " + mejor[0] / 1e3);
        System.out.println("sin_genérico 0 " + mejor[1] / 1e3);
    }
}
