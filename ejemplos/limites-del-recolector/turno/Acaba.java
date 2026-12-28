import java.lang.ref.Cleaner;

class Acaba {
    // region: acaba
    public static void main(String[] args) {
        Cleaner.create().register(new Object(), () -> System.out.println("cerrado"));
        System.out.println("main ha terminado");
    }
    // endregion
}
