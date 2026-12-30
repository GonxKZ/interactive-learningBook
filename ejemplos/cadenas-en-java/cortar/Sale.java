import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;

public class Sale {
    // region: bytes
    static String bytes(String s, Charset juego) {
        return HexFormat.ofDelimiter(" ").formatHex(s.getBytes(juego));
    }
    // endregion

    public static void main(String[] args) {
        // region: uso
        String clave = "𝄞";
        String media = clave.substring(0, 1);
        System.out.println("la clave, en UTF-8:  " + bytes(clave, StandardCharsets.UTF_8));
        System.out.println("media, en UTF-8:     " + bytes(media, StandardCharsets.UTF_8));
        System.out.println("«año», en UTF-8:     " + bytes("año", StandardCharsets.UTF_8));
        System.out.println("«año», en ASCII:     " + bytes("año", StandardCharsets.US_ASCII));
        System.out.println("una interrogación:   " + bytes("?", StandardCharsets.UTF_8));
        // endregion
    }
}
