import jdk.internal.vm.Continuation;
import jdk.internal.vm.ContinuationScope;

public class Parada {
    static final ContinuationScope AQUI = new ContinuationScope("aquí");

    // region: baja
    static void baja(int niveles) {
        if (niveles == 0) {
            System.out.println("  dentro, en el fondo: me paro");
            Continuation.yield(AQUI);
            System.out.println("  dentro, en el fondo: sigo");
        } else {
            baja(niveles - 1);
            System.out.println("  dentro, vuelvo al nivel " + niveles);
        }
    }

    public static void main(String[] args) {
        var c = new Continuation(AQUI, () -> baja(3));
        System.out.println("fuera: empieza");
        c.run();
        System.out.println("fuera: está parada, y puedo hacer otra cosa");
        c.run();
        System.out.println("fuera: ha acabado, " + c.isDone());
    }
    // endregion
}
