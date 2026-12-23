class Vuelve {
    static Vuelve salvado;
    final String nombre;

    Vuelve(String nombre) {
        this.nombre = nombre;
    }

    // region: finalize
    @Override
    protected void finalize() {
        System.out.println("finalize de " + nombre + ", en el hilo " + Thread.currentThread().getName());
        salvado = this;
    }
    // endregion

    // region: main
    public static void main(String[] args) throws InterruptedException {
        new Vuelve("Ana");
        recoge();
        System.out.println("después de la primera: " + (salvado == null ? "no está" : "vuelve a estar"));
        salvado = null;
        recoge();
        System.out.println("después de la segunda: " + (salvado == null ? "no está" : "vuelve a estar"));
    }
    // endregion

    static void recoge() throws InterruptedException {
        System.gc();
        Thread.sleep(1000);
    }
}
