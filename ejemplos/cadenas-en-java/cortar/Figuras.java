import java.text.BreakIterator;

public class Figuras {
    // region: cuenta
    static int figuras(String s) {
        BreakIterator cortes = BreakIterator.getCharacterInstance();
        cortes.setText(s);
        int n = 0;
        while (cortes.next() != BreakIterator.DONE) {
            n++;
        }
        return n;
    }
    // endregion

    public static void main(String[] args) {
        for (String s : new String[] { "𝄞", "👩‍🚀" }) {
            System.out.println(s + " length " + s.length()
                    + ", puntos " + s.codePointCount(0, s.length()) + ", figuras " + figuras(s));
        }
    }
}
