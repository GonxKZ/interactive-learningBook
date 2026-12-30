class Padre {
    static int contador = 1;
    static { System.out.println("  se inicializa Padre"); }
}

class Hija extends Padre {
    static final int TOPE = 10;
    static final Integer CAJA = 10;
    static { System.out.println("  se inicializa Hija"); }
}

public class Cuando {
    // region: principal
    public static void main(String[] args) {
        System.out.println("un array de Hija:");
        Hija[] sitio = new Hija[3];
        System.out.println("Hija.TOPE:");
        int tope = Hija.TOPE;
        System.out.println("Hija.contador:");
        int contador = Hija.contador;
        System.out.println("Hija.CAJA:");
        int caja = Hija.CAJA;
        System.out.println("new Hija():");
        new Hija();
    }
    // endregion
}
