import static java.lang.foreign.ValueLayout.*;

import java.lang.foreign.MemoryLayout;

class SinHueco {
    public static void main(String[] args) {
        System.out.println(MemoryLayout.structLayout(
            JAVA_FLOAT.withName("vy"),
            JAVA_BOOLEAN.withName("viva"),
            JAVA_INT.withName("edad")));
    }
}
