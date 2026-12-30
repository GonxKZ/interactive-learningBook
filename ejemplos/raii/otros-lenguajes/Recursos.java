public class Recursos {
    // region: puerta
    record Puerta(String nombre) implements AutoCloseable {
        Puerta {
            System.out.println("abre " + nombre);
        }

        public void close() {
            System.out.println("cierra " + nombre);
            throw new IllegalStateException(nombre + " no cierra bien");
        }
    }

    public static void main(String[] argumentos) {
        try (Puerta a = new Puerta("a"); Puerta b = new Puerta("b")) {
            throw new RuntimeException("fallo dentro");
        } catch (RuntimeException e) {
            System.out.println("capturada: " + e.getMessage());
            for (Throwable otra : e.getSuppressed())
                System.out.println("callada: " + otra.getMessage());
        }
        new Puerta("c");
    }
    // endregion
}
