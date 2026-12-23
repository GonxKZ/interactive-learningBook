import java.util.ArrayDeque;

// region: bolsa
interface Bolsa {
    void mete(char letra);
    char saca();
}
// endregion

// region: dos
class Pila implements Bolsa {
    private final ArrayDeque<Character> dentro = new ArrayDeque<>();
    public void mete(char letra) { dentro.addLast(letra); }
    public char saca() { return dentro.removeLast(); }
}

class Cola implements Bolsa {
    private final ArrayDeque<Character> dentro = new ArrayDeque<>();
    public void mete(char letra) { dentro.addLast(letra); }
    public char saca() { return dentro.removeFirst(); }
}
// endregion

class Sustituye {
    // region: usos
    static int cuenta(Bolsa bolsa, String texto) {
        for (char letra : texto.toCharArray()) bolsa.mete(letra);
        int sacadas = 0;
        for (int i = 0; i < texto.length(); i++) if (bolsa.saca() != ' ') sacadas++;
        return sacadas;
    }

    static String alReves(Bolsa bolsa, String texto) {
        for (char letra : texto.toCharArray()) bolsa.mete(letra);
        String reves = "";
        for (int i = 0; i < texto.length(); i++) reves += bolsa.saca();
        return reves;
    }
    // endregion

    // region: prueba
    public static void main(String[] args) {
        System.out.println("letras: " + cuenta(new Pila(), "mi peaje") + " y " + cuenta(new Cola(), "mi peaje"));
        System.out.println("al revés: " + alReves(new Pila(), "peaje") + " y " + alReves(new Cola(), "peaje"));
    }
    // endregion
}
