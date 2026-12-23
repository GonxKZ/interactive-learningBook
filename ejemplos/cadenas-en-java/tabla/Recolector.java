import java.lang.reflect.Field;

public class Recolector {
    static Object array(String s) throws Exception {
        Field f = String.class.getDeclaredField("value");
        f.setAccessible(true);
        return f.get(s);
    }

    public static void main(String[] args) throws Exception {
        String so = "so";
        String una = so + "nata", otra = so + "nata";
        System.out.println("antes:   == " + (una == otra) + ", un array " + (array(una) == array(otra)));
        for (int i = 0; i < 6; i++) {
            System.gc();
        }
        Thread.sleep(1000);
        System.out.println("después: == " + (una == otra) + ", un array " + (array(una) == array(otra)));
    }
}
