import java.lang.foreign.Arena;
import java.lang.foreign.MemorySegment;
import java.lang.foreign.ValueLayout;

class Prestada {
    // region: arena
    public static void main(String[] args) {
        MemorySegment guardado;
        try (var arena = Arena.ofConfined()) {
            var medidas = arena.allocate(ValueLayout.JAVA_DOUBLE, 1_000_000);
            medidas.setAtIndex(ValueLayout.JAVA_DOUBLE, 0, 36.6);
            System.out.println("dentro: " + medidas.getAtIndex(ValueLayout.JAVA_DOUBLE, 0));
            guardado = medidas;
        }
        System.out.println("fuera: " + guardado.getAtIndex(ValueLayout.JAVA_DOUBLE, 0));
    }
    // endregion
}
