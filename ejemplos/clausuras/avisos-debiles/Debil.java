import java.lang.ref.WeakReference;
import java.util.ArrayList;
import java.util.List;

public class Debil {
    static final List<WeakReference<Runnable>> avisos = new ArrayList<>();

    static class Enemigo {
        final String nombre;
        Runnable alOir;
        Enemigo(String nombre) { this.nombre = nombre; }
        void despierta() { System.out.println("  " + nombre + " se despierta"); }
    }

    static void ruido(String cuando) {
        System.out.println(cuando);
        for (var aviso : avisos) {
            Runnable f = aviso.get();
            if (f != null) f.run();
        }
    }

    public static void main(String[] args) {
        var orco = new Enemigo("el orco");
        var troll = new Enemigo("el troll");
        avisos.add(new WeakReference<>(() -> orco.despierta()));
        troll.alOir = () -> troll.despierta();
        avisos.add(new WeakReference<>(troll.alOir));

        ruido("un ruido");
        System.gc();
        ruido("otro ruido, después de pasar el recolector");
        System.out.println(orco.nombre + " sigue vivo, y " + troll.nombre + " también");
    }
}
