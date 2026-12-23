import java.util.function.LongSupplier;

class Contador {
    static LongSupplier contador() {
        long n = 0;
        return () -> {
            n = n + 1;
            return n;
        };
    }
}
