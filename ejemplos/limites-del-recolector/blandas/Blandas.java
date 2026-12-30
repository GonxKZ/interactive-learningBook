import java.lang.management.ManagementFactory;
import java.lang.ref.SoftReference;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.random.RandomGenerator;

class Blandas {
    interface Cache {
        byte[] busca(int pagina);

        void guarda(int pagina, byte[] hecha);
    }

    // region: blandas
    static class ConBlandas implements Cache {
        final Map<Integer, SoftReference<byte[]>> hechas = new HashMap<>();

        public byte[] busca(int pagina) {
            var apuntada = hechas.get(pagina);
            return apuntada == null ? null : apuntada.get();
        }

        public void guarda(int pagina, byte[] hecha) {
            hechas.put(pagina, new SoftReference<>(hecha));
        }
    }
    // endregion

    static class ConTope implements Cache {
        final int tope;
        final Map<Integer, byte[]> hechas = new LinkedHashMap<>(16, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<Integer, byte[]> masVieja) {
                return size() > tope;
            }
        };

        ConTope(int tope) {
            this.tope = tope;
        }

        public byte[] busca(int pagina) {
            return hechas.get(pagina);
        }

        public void guarda(int pagina, byte[] hecha) {
            hechas.put(pagina, hecha);
        }
    }

    public static void main(String[] args) {
        if (args.length == 0) {
            System.out.println("             acierta   tarda  parado  recogidas");
            return;
        }
        Cache cache = args[0].equals("blandas") ? new ConBlandas() : new ConTope(Integer.parseInt(args[0]));
        var azar = RandomGenerator.of("L64X128MixRandom");
        int aciertos = 0, visitas = 400_000;
        long antes = System.nanoTime();
        for (int i = 0; i < visitas; i++) {
            // region: visitas
            // Unas pocas páginas se piden mucho, y las demás, muy de vez en cuando.
            int pagina = (int) (20_000 * Math.pow(azar.nextDouble(), 4));
            byte[] hecha = cache.busca(pagina);
            if (hecha != null) aciertos++;
            else cache.guarda(pagina, new byte[10_000]);
            // endregion
        }
        double segundos = (System.nanoTime() - antes) / 1e9;
        long veces = 0, ms = 0;
        for (var r : ManagementFactory.getGarbageCollectorMXBeans()) {
            veces += r.getCollectionCount();
            ms += r.getCollectionTime();
        }
        System.out.printf("  %-9s  %5.0f %%  %4.1f s  %4.1f s  %9d%n",
            args[0].equals("blandas") ? args[0] : "tope " + args[0], 100.0 * aciertos / visitas, segundos, ms / 1000.0, veces);
    }
}
