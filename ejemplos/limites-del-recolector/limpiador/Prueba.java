class Prueba {
    static void di(String nombre) {
        System.out.println("se limpia " + nombre + ", en el hilo " + Thread.currentThread().getName());
    }

    // region: prueba
    public static void main(String[] args) throws InterruptedException {
        var limpiador = new Limpiador();
        Thread.ofPlatform().name("limpiador").daemon().start(limpiador::atiende);
        Object a = new Object(), b = new Object();
        var deA = limpiador.apunta(a, () -> di("a"));
        limpiador.apunta(b, () -> di("b"));
        deA.limpia();
        a = null;
        b = null;
        System.gc();
        Thread.sleep(200);
        System.out.println("por hacer: " + limpiador.pendientes.size());
    }
    // endregion
}
