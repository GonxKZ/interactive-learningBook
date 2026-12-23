import java.lang.reflect.Field;

public class Guarda {
    static Object lee(String s, String campo) throws Exception {
        Field f = String.class.getDeclaredField(campo);
        f.setAccessible(true);
        return f.get(s);
    }

    static void mira(String cuando, String s) throws Exception {
        System.out.println(cuando + ": hash " + lee(s, "hash") + ", hashIsZero " + lee(s, "hashIsZero"));
    }

    public static void main(String[] args) throws Exception {
        for (String letras : new String[] { "semifusa", "f5a5a608" }) {
            String s = new String(letras.toCharArray());
            mira(letras + " recién hecho", s);
            s.hashCode();
            mira(letras + " tras pedirlo", s);
        }
    }
}
