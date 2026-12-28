public class Elige {
    // region: elige
    static int tiempos(String figura) {
        switch (figura) {
            case "blanca": return 2;
            case "redonda": return 4;
            default: return 1;
        }
    }
    // endregion

    public static void main(String[] args) {
        System.out.println("blanca " + "blanca".hashCode() + ", redonda " + "redonda".hashCode());
        System.out.println(tiempos("redonda"));
    }
}
