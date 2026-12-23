import java.util.function.IntSupplier;

class NoCambia {
    static IntSupplier contador() {
        int n = 0;
        return () -> ++n;
    }
}
