import java.lang.ref.PhantomReference;
import java.lang.ref.ReferenceQueue;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

// region: limpiador
class Limpiador {
    final ReferenceQueue<Object> cola = new ReferenceQueue<>();
    final Set<Encargo> pendientes = ConcurrentHashMap.newKeySet();

    class Encargo extends PhantomReference<Object> {
        final Runnable accion;

        Encargo(Object objeto, Runnable accion) {
            super(objeto, cola);
            this.accion = accion;
        }

        void limpia() {
            if (!pendientes.remove(this)) return; // ya se había hecho
            clear(); // si se adelanta, que no llegue a la cola
            accion.run();
        }
    }

    Encargo apunta(Object objeto, Runnable accion) {
        var encargo = new Encargo(objeto, accion);
        pendientes.add(encargo); // suelto se perdería con el objeto
        return encargo;
    }

    void atiende() {
        try {
            while (true) ((Encargo) cola.remove()).limpia(); // espera hasta que llegue uno
        } catch (InterruptedException e) {
            // Alguien quiere que el hilo acabe.
        }
    }
}
// endregion
