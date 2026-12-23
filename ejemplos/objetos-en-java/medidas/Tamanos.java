import java.util.function.Supplier;

public class Tamanos {
    // region: clases
    static class SinNada {
    }

    static class UnByte {
        byte b;
    }

    static class Nodo {
        Object valor;
        Nodo siguiente;
    }
    // endregion

    static void escribe(String que, Supplier<Object> fabrica) {
        System.out.printf("%-10s %d%n", que, Medida.bytes(fabrica));
    }

    public static void main(String[] args) {
        // region: uso
        escribe("SinNada", () -> new SinNada());
        escribe("UnByte", () -> new UnByte());
        escribe("Integer", () -> Integer.valueOf(1000));
        escribe("Long", () -> Long.valueOf(1000));
        escribe("Nodo", () -> new Nodo());
        // endregion
    }
}
