import java.util.function.Supplier;

public class Mil {
    static void mide(String nombre, Supplier<Object> hazlo) {
        String s = (String) hazlo.get();
        System.out.printf("%-20s length %d  %d bytes%n", nombre, s.length(), Medida.bytes(hazlo));
    }

    public static void main(String[] args) {
        String aes = "a".repeat(999);
        mide("1000 aes", () -> "a".repeat(1000));
        mide("1000 eñes", () -> "ñ".repeat(1000));
        mide("1000 euros", () -> "€".repeat(1000));
        mide("999 aes y una clave", () -> aes + "𝄞");
    }
}
