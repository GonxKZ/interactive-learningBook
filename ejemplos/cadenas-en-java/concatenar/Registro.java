public class Registro {
    // region: lineas
    /** Una línea de 60 caracteres que acaba en €, y la misma con la moneda en letras. */
    static String conEuro(String nota) {
        return nota + "€";
    }

    static String conLetras(String nota) {
        return nota + "EUR";
    }
    // endregion

    public static void main(String[] args) {
        String nota = "x".repeat(59);
        System.out.println("con €:   " + Medida.bytes(() -> conEuro(nota)) + " bytes");
        System.out.println("con EUR: " + Medida.bytes(() -> conLetras(nota)) + " bytes");
    }
}
