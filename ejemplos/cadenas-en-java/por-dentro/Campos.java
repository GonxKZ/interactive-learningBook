import java.lang.reflect.Field;
import java.util.HexFormat;

class Campos {
    // region: lee
    /** El valor de un campo privado de un String. */
    static Object lee(String s, String campo) throws Exception {
        Field f = String.class.getDeclaredField(campo);
        f.setAccessible(true);
        return f.get(s);
    }
    // endregion

    static byte[] bytes(String s) throws Exception {
        return (byte[]) lee(s, "value");
    }

    static String enHex(String s) throws Exception {
        return HexFormat.ofDelimiter(" ").formatHex(bytes(s));
    }
}
