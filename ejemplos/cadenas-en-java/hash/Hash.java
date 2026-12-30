public class Hash {
    // region: cuenta
    static int hash(String s) {
        int h = 0;
        for (int i = 0; i < s.length(); i++) {
            h = 31 * h + s.charAt(i);
        }
        return h;
    }
    // endregion

    public static void main(String[] args) {
        for (String s : new String[] { "do", "Aa", "BB", "una negra con puntillo" }) {
            System.out.println(s + ": " + hash(s) + " y " + s.hashCode());
        }
    }
}
