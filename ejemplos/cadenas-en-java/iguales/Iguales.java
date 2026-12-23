public class Iguales {
    public static void main(String[] args) {
        // region: uso
        String nota = "sol";
        String so = "so";
        System.out.println(nota == "sol");
        System.out.println(nota == "so" + "l");
        System.out.println(nota == so + "l");
        System.out.println(nota.equals(so + "l"));
        System.out.println(nota == (so + "l").intern());
        System.out.println(nota == Pentagrama.CLAVE);
        // endregion
    }
}
