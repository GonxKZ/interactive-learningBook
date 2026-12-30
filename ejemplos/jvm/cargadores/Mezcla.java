public class Mezcla {
    // region: principal
    public static void main(String[] args) throws Exception {
        new Cliente().run();

        // El mismo cliente, con un cargador propio que también se ocupa de `Punto`, y no de `Plano`.
        Class<?> cliente = new Propio("propio", "Cliente", "Punto").loadClass("Cliente");
        ((Runnable) cliente.getConstructor().newInstance()).run();
    }
    // endregion
}
