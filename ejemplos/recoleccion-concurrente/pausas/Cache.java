import java.util.HashMap;

class Cache {
    record Pagina(int numero, byte[] contenido) {}

    // region: renovar
    public static void main(String[] args) {
        int cuantas = Integer.parseInt(args[0]);
        HashMap<Integer, Pagina> paginas = HashMap.newHashMap(cuantas);
        long bytes = 0, peor = 0, antes = System.nanoTime();
        for (int i = 0; i < 4_000_000; i++) {
            paginas.put(i % cuantas, new Pagina(i, new byte[64]));
            bytes += paginas.get(i / 2 % cuantas).contenido().length;
            long ahora = System.nanoTime();
            peor = Math.max(peor, ahora - antes);
            antes = ahora;
        }
        System.out.printf(java.util.Locale.ROOT, "la vuelta más larga, %.1f ms%n", peor / 1e6);
        if (bytes != 256_000_000) throw new AssertionError(bytes);
    }
    // endregion
}
