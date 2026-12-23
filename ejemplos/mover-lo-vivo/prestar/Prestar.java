public class Prestar {
    static native void mira(int[] datos);

    static native void retiene(int[] datos, int milisegundos);

    public static void main(String[] args) throws InterruptedException {
        System.load(args[0]);
        int[] datos = { 1, 2, 3 };
        if (args.length == 1) {
            mira(datos);
            return;
        }
        // region: retiene
        Thread enC = new Thread(() -> retiene(datos, 500));
        enC.start();
        Thread.sleep(200);
        System.gc();
        enC.join();
        // endregion
    }
}
