import static java.lang.foreign.ValueLayout.*;

import java.lang.foreign.MemoryLayout;
import java.lang.foreign.MemoryLayout.PathElement;

class Enemigo {
    static final MemoryLayout ENEMIGO = MemoryLayout.structLayout(
        JAVA_BYTE.withName("tipo"),
        MemoryLayout.paddingLayout(7),
        JAVA_DOUBLE.withName("peso"),
        JAVA_INT.withName("vidas"),
        MemoryLayout.paddingLayout(4));

    static long sitio(String campo) {
        return ENEMIGO.byteOffset(PathElement.groupElement(campo));
    }

    public static void main(String[] args) {
        System.out.printf("peso en el %d, vidas en el %d, mide %d%n",
            sitio("peso"), sitio("vidas"), ENEMIGO.byteSize());
    }
}
