import java.lang.ref.Cleaner;

class Limpia {
    static final Cleaner LIMPIADOR = Cleaner.create();

    // region: bien
    static class Conexion implements AutoCloseable {
        private final Cleaner.Cleanable limpieza;

        Conexion(String nombre) {
            limpieza = LIMPIADOR.register(this, () -> System.out.println("se cierra " + nombre));
        }

        @Override
        public void close() {
            limpieza.clean();
        }
    }
    // endregion

    // region: mal
    static class ConexionAtada {
        final String nombre;

        ConexionAtada(String nombre) {
            this.nombre = nombre;
            LIMPIADOR.register(this, () -> System.out.println("se cierra " + this.nombre));
        }
    }
    // endregion

    // region: main
    public static void main(String[] args) throws InterruptedException {
        try (var a = new Conexion("a")) {
            System.out.println("se usa a");
        }
        new Conexion("b");
        new ConexionAtada("c");
        System.out.println("nadie tiene ya ni b ni c");
        for (int i = 0; i < 3; i++) {
            System.gc();
            Thread.sleep(100);
        }
        System.out.println("fin");
    }
    // endregion
}
