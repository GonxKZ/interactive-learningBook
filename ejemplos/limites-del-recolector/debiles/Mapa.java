import java.util.Map;
import java.util.WeakHashMap;

class Mapa {
    // region: mapas
    static final class Foto {
        final String nombre;

        Foto(String nombre) {
            this.nombre = nombre;
        }
    }

    record Ficha(Foto de, String lugar) {}

    static void cuenta(String que, Map<Foto, ?> mapa) throws InterruptedException {
        for (int i = 0; i < 3; i++) {
            System.gc();
            Thread.sleep(100);
        }
        System.out.println(que + ": quedan " + mapa.size());
    }

    public static void main(String[] args) throws InterruptedException {
        var lugares = new WeakHashMap<Foto, String>();
        var fichas = new WeakHashMap<Foto, Ficha>();
        for (int i = 0; i < 1000; i++) {
            lugares.put(new Foto("foto " + i), "Cádiz");
            var foto = new Foto("foto " + i);
            fichas.put(foto, new Ficha(foto, "Cádiz"));
        }
        cuenta("con el lugar", lugares);
        cuenta("con la ficha", fichas);
    }
    // endregion
}
