public class Comparte {
    public static void main(String[] args) throws Exception {
        // region: uso
        String sonata = "sonata";
        String copia = new String(sonata);
        String trozo = sonata.substring(0, 3);
        System.out.println("¿El mismo objeto? " + (copia == sonata));
        System.out.println("¿El mismo array?  " + (Campos.bytes(copia) == Campos.bytes(sonata)));
        System.out.println("¿Y el del trozo?  " + (Campos.bytes(trozo) == Campos.bytes(sonata)));
        // endregion
    }
}
