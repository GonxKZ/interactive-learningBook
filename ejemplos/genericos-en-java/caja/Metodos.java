import java.lang.reflect.Method;

public class Metodos {
    public static void main(String[] args) {
        // region: uso
        for (Method m : Caja.class.getDeclaredMethods())
            if (m.getName().equals("compareTo"))
                System.out.println(m + (m.isBridge() ? "  puente" : ""));
        // endregion
    }
}
