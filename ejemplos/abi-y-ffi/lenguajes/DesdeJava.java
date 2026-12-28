import static java.lang.foreign.ValueLayout.*;

import java.lang.foreign.*;
import java.lang.foreign.MemoryLayout.PathElement;

class DesdeJava {
    // region: forma
    static final MemoryLayout PARTICULA = MemoryLayout.structLayout(
        JAVA_INT.withName("id"),
        JAVA_FLOAT.withName("x"), JAVA_FLOAT.withName("y"),
        JAVA_FLOAT.withName("vx"), JAVA_FLOAT.withName("vy"),
        JAVA_BOOLEAN.withName("viva"), MemoryLayout.paddingLayout(3),
        JAVA_INT.withName("edad"));
    // endregion

    static long sitio(String campo) {
        return PARTICULA.byteOffset(PathElement.groupElement(campo));
    }

    // region: llama
    public static void main(String[] args) throws Throwable {
        try (var arena = Arena.ofConfined()) {
            var fisica = SymbolLookup.libraryLookup("./libfisica.so", arena);
            var rapidez = Linker.nativeLinker().downcallHandle(
                fisica.find("rapidez").orElseThrow(),
                FunctionDescriptor.of(JAVA_FLOAT, ADDRESS));

            MemorySegment p = arena.allocate(PARTICULA);
            p.set(JAVA_FLOAT, sitio("vx"), 3);
            p.set(JAVA_FLOAT, sitio("vy"), 4);
            System.out.println("rapidez " + (float) rapidez.invokeExact(p)
                + ", " + PARTICULA.byteSize() + " bytes");
        }
    }
    // endregion
}
