import java.lang.ref.PhantomReference;
import java.lang.ref.Reference;
import java.lang.ref.ReferenceQueue;
import java.lang.ref.SoftReference;
import java.lang.ref.WeakReference;
import java.util.ArrayList;
import java.util.List;

class Mil {
    static int despedidos = 0;

    // region: mil
    static class ConFinalizador {
        @Override
        protected void finalize() {
            despedidos++;
        }
    }

    public static void main(String[] args) {
        var cola = new ReferenceQueue<Object>();
        List<Reference<Object>> todas = new ArrayList<>();
        for (int i = 0; i < 1000; i++) {
            todas.add(new SoftReference<>(new Object()));
            todas.add(new WeakReference<>(new Object()));
            todas.add(new PhantomReference<>(new Object(), cola));
            new ConFinalizador();
        }
        System.gc();
        Reference.reachabilityFence(todas);
    }
    // endregion
}
