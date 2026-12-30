import java.util.function.IntSupplier;

class Contador {
    static IntSupplier contador() {
        int[] n = {0};
        return () -> ++n[0];
    }

    public static void main(String[] args) {
        var suma = contador();
        suma.getAsInt();
        System.out.println("segunda llamada: " + suma.getAsInt());
    }
}
