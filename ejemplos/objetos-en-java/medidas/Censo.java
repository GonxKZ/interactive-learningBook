public class Censo {
    public static void main(String[] args) throws Exception {
        Object todas = Enjambre.enObjetos();
        long yo = ProcessHandle.current().pid();
        new ProcessBuilder("jcmd", "" + yo, "GC.class_histogram").inheritIO().start().waitFor();
        java.lang.ref.Reference.reachabilityFence(todas);
    }
}
