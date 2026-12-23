import static java.lang.foreign.ValueLayout.*;

import java.lang.foreign.MemoryLayout;

class SinFinal {
    public static void main(String[] args) {
        var enemigo = MemoryLayout.structLayout(
            JAVA_BYTE.withName("tipo"),
            MemoryLayout.paddingLayout(7),
            JAVA_DOUBLE.withName("peso"),
            JAVA_INT.withName("vidas"));
        System.out.printf("uno mide %d%n", enemigo.byteSize());
        MemoryLayout.sequenceLayout(2, enemigo);
    }
}
