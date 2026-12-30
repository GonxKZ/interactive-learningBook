import java.util.function.IntSupplier;

class Lambdas {
    static IntSupplier siete() {
        return () -> 7;
    }

    static IntSupplier recuerda(int n) {
        return () -> n + 1;
    }
}
