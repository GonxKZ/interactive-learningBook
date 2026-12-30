public class Interna {
    public static void main(String[] args) throws InterruptedException {
        // region: uso
        int n = Integer.parseInt(args[0]);
        String[] todos = new String[n];
        for (int i = 0; i < n; i++) {
            todos[i] = ("obra " + i).intern();
        }
        // endregion
        Thread.sleep(3000);         // para que acabe de crecer antes de contarla
    }
}
