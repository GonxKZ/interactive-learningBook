public class Recorre {
    public static void main(String[] args) {
        // region: uso
        String s = "en 𝄞";
        for (int i = 0; i < s.length(); i++) {
            System.out.print(Integer.toHexString(s.charAt(i)) + " ");
        }
        System.out.println();
        s.codePoints().forEach(c -> System.out.print(Integer.toHexString(c) + " "));
        System.out.println();
        // endregion
    }
}
