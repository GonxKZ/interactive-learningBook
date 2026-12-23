public class Clases {
    public static void main(String[] args) {
        // region: uso
        Object[] cosas = { new int[3], new String[3], new int[2][3], new boolean[3] };
        for (Object cosa : cosas) {
            System.out.println(cosa.getClass().getName() + "  " + cosa.getClass().getComponentType());
        }
        System.out.println(new int[3] instanceof Object);
        System.out.println(new String[3] instanceof Object[]);
        // endregion
    }
}
