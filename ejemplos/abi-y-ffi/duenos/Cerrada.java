import static java.lang.foreign.ValueLayout.JAVA_INT;

import java.lang.foreign.*;

class Cerrada {
    public static void main(String[] args) {
        MemorySegment casilla;
        try (var arena = Arena.ofConfined()) {
            casilla = arena.allocate(JAVA_INT);
            casilla.set(JAVA_INT, 0, 7);
            System.out.println("dentro: " + casilla.get(JAVA_INT, 0));
        }
        System.out.println("fuera: " + casilla.get(JAVA_INT, 0));
    }
}
