public class Dentro {
    static void abre(String s) throws Exception {
        System.out.println(s + "  length " + s.length() + ", coder " + Campos.lee(s, "coder")
                + ", bytes: " + Campos.enHex(s));
    }

    public static void main(String[] args) throws Exception {
        for (String s : new String[] { "sol", "año", "5€", "𝄞" }) {
            abre(s);
        }
    }
}
