import java.lang.reflect.Field;
import java.lang.reflect.Modifier;
import java.util.Arrays;
import java.util.Comparator;
import sun.misc.Unsafe;

public class Sitios {
    public static void main(String[] args) throws Exception {
        Field f = Unsafe.class.getDeclaredField("theUnsafe");
        f.setAccessible(true);
        Unsafe u = (Unsafe) f.get(null);
        Arrays.stream(String.class.getDeclaredFields())
                .filter(c -> !Modifier.isStatic(c.getModifiers()))
                .sorted(Comparator.comparing(u::objectFieldOffset))
                .forEach(c -> System.out.println("byte " + u.objectFieldOffset(c)
                        + "  " + c.getType().getSimpleName() + " " + c.getName()));
    }
}
