import java.lang.ref.Reference;
import java.lang.ref.SoftReference;
import java.lang.ref.WeakReference;
import java.util.ArrayList;
import java.util.List;

/** Los casos de la lámina de las cuatro referencias, uno detrás de otro, con lo que contesta cada una. */
class Casos {
    static class Foto {
        final byte[] bytes = new byte[1 << 20];
    }

    record Album(Foto foto) {}

    static Foto salvada;

    static class FotoQueVuelve extends Foto {
        @Override
        protected void finalize() {
            salvada = this;
        }
    }

    final Limpiador limpiador = new Limpiador();
    final List<Limpiador.Encargo> enLaCola = new ArrayList<>();
    Foto fuerte;
    Reference<?> blanda;
    Reference<Foto> debil;
    Limpiador.Encargo fantasma;
    String archivo = "abierto";

    Casos(Foto foto) {
        fuerte = foto;
        blanda = new SoftReference<>(foto);
        debil = new WeakReference<>(foto);
        fantasma = limpiador.apunta(foto, () -> archivo = archivo.equals("abierto") ? "cerrado" : "cerrado otra vez");
    }

    /** La acción lleva la foto dentro. */
    static Casos atada() {
        var foto = new Foto();
        var uno = new Casos(foto);
        uno.limpiador.pendientes.clear();
        uno.fantasma = uno.limpiador.apunta(foto, () -> uno.archivo = "cerrado el de " + foto.bytes.length);
        return uno;
    }

    static String esta(Reference<?> r) {
        return r == null || r.refersTo(null) ? "null" : "está";
    }

    Casos mira(String caso) {
        for (var una = limpiador.cola.poll(); una != null; una = limpiador.cola.poll()) enLaCola.add((Limpiador.Encargo) una);
        System.out.printf("%-28s fuerte: %s, blanda: %s, débil: %s, en la cola: %s, archivo: %s%n",
            caso, fuerte == null ? "null" : "está", esta(blanda), esta(debil), enLaCola.isEmpty() ? "no" : "sí", archivo);
        return this;
    }

    /** Lo que hace el hilo cuando le toca. */
    void atiende() {
        enLaCola.forEach(Limpiador.Encargo::limpia);
        enLaCola.clear();
    }

    static void recoge() throws InterruptedException {
        System.gc();
        Thread.sleep(100);
    }

    static void llena() throws InterruptedException {
        var todo = new ArrayList<byte[]>();
        try {
            while (true) todo.add(new byte[1 << 20]);
        } catch (OutOfMemoryError e) {
            todo.clear();
        }
        Thread.sleep(100);
    }

    public static void main(String[] args) throws InterruptedException {
        var uno = new Casos(new Foto()).mira("de-mas-a-menos/1");
        uno.fuerte = null;
        uno.mira("de-mas-a-menos/2");
        llena();
        uno.mira("de-mas-a-menos/5");
        uno.atiende();
        uno.mira("de-mas-a-menos/6");

        uno = new Casos(new Foto());
        recoge();
        uno.mira("llena-con-el-cable/1");
        llena();
        uno.mira("llena-con-el-cable/3");

        uno = new Casos(new Foto());
        uno.fuerte = null;
        uno.mira("sobra-sitio/1");
        recoge();
        uno.mira("sobra-sitio/2");

        uno = new Casos(new Foto());
        var album = new Album(uno.fuerte);
        uno.blanda = new SoftReference<>(album);
        album = null;
        uno.fuerte = null;
        uno.mira("un-album/1");
        recoge();
        uno.mira("un-album/2");
        llena();
        uno.mira("un-album/3");

        uno = new Casos(new Foto());
        uno.fuerte = null;
        uno.blanda = null;
        uno.mira("todavia-la-da/1");
        uno.fuerte = uno.debil.get();
        uno.mira("todavia-la-da/2");
        recoge();
        uno.mira("todavia-la-da/3");

        uno = new Casos(new Foto());
        uno.fuerte = null;
        uno.blanda = null;
        uno.mira("entre-dos-preguntas/1");
        recoge();
        uno.mira("entre-dos-preguntas/3");

        uno = new Casos(new FotoQueVuelve());
        uno.fuerte = null;
        uno.blanda = null;
        recoge();
        uno.fuerte = salvada;
        salvada = null;
        uno.mira("vuelve/2");
        recoge();
        uno.mira("vuelve/3");
        uno.fuerte = null;
        recoge();
        uno.mira("vuelve/4");

        uno = new Casos(new Foto());
        uno.fuerte = null;
        uno.blanda = null;
        uno.limpiador.pendientes.clear();
        uno.fantasma = null;
        uno.mira("nadie-guarda-la-fantasma/1");
        recoge();
        uno.mira("nadie-guarda-la-fantasma/3");
        llena();
        uno.mira("nadie-guarda-la-fantasma/4");

        uno = new Casos(new Foto());
        uno.fantasma.limpia();
        uno.mira("cerrar-antes/1");
        uno.fuerte = null;
        uno.blanda = null;
        uno.mira("cerrar-antes/2");
        recoge();
        uno.mira("cerrar-antes/3");
        uno.atiende();
        uno.mira("cerrar-antes/4");

        uno = atada().mira("la-accion-la-tiene/1");
        uno.fuerte = null;
        uno.blanda = null;
        uno.mira("la-accion-la-tiene/2");
        recoge();
        uno.mira("la-accion-la-tiene/3");
        llena();
        uno.mira("la-accion-la-tiene/4");
    }
}
