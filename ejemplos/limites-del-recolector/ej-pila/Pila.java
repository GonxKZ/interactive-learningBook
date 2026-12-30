import java.util.Arrays;

class Pila {
    // region: pila
    Object[] sitios = new Object[16];
    int cuantos = 0;

    void mete(Object uno) {
        if (cuantos == sitios.length) sitios = Arrays.copyOf(sitios, 2 * cuantos);
        sitios[cuantos++] = uno;
    }

    Object saca() {
        return sitios[--cuantos];
    }
    // endregion

    // region: main
    public static void main(String[] args) {
        var pila = args.length > 0 ? new PilaQueSuelta() : new Pila();
        for (int i = 0; i < 40; i++) pila.mete(new byte[1 << 20]);
        for (int i = 0; i < 40; i++) pila.saca();
        System.out.println("en la pila hay " + pila.cuantos + ", y en el montón " + ocupados() + " MiB");
    }
    // endregion

    static long ocupados() {
        System.gc();
        var maquina = Runtime.getRuntime();
        return (maquina.totalMemory() - maquina.freeMemory()) >> 20;
    }
}
