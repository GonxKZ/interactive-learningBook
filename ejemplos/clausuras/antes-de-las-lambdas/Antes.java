import java.util.function.IntSupplier;

class Antes {
    static IntSupplier recuerda(int n) {
        return new IntSupplier() {
            public int getAsInt() {
                return n + 1;
            }
        };
    }
}
