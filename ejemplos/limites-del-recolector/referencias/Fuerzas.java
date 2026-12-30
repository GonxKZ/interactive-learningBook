import java.lang.ref.PhantomReference;
import java.lang.ref.Reference;
import java.lang.ref.ReferenceQueue;
import java.lang.ref.SoftReference;
import java.lang.ref.WeakReference;
import java.util.ArrayList;

class Fuerzas {
    static {
        System.out.println("                  fuerte  blanda  débil  fantasma");
    }
    static byte[] mega() {
        return new byte[1 << 20];
    }

    // region: cuatro
    static final ReferenceQueue<byte[]> cola = new ReferenceQueue<>();

    public static void main(String[] args) throws InterruptedException {
        byte[] fuerte = mega();
        var blanda = new SoftReference<>(mega());
        var debil = new WeakReference<>(mega());
        var fantasma = new PhantomReference<>(mega(), cola);
        mira("recién creadas", fuerte, blanda, debil, fantasma);
        System.gc();
        Thread.sleep(100);
        mira("tras recolectar", fuerte, blanda, debil, fantasma);
        llena();
        mira("tras llenar todo", fuerte, blanda, debil, fantasma);
    }
    // endregion

    // region: llena
    static void llena() {
        var todo = new ArrayList<byte[]>();
        try {
            while (true) todo.add(mega());
        } catch (OutOfMemoryError e) {
            todo.clear();
        }
    }
    // endregion

    static String esta(Reference<byte[]> r) {
        return r.get() == null ? "null" : "está";
    }

    static void mira(String cuando, byte[] f, Reference<byte[]> b, Reference<byte[]> d, Reference<byte[]> t) {
        System.out.printf("%-16s  %s    %s    %s   %s%s%n",
            cuando, f == null ? "null" : "está", esta(b), esta(d), esta(t), t.refersTo(null) ? ", en la cola" : "");
    }
}
