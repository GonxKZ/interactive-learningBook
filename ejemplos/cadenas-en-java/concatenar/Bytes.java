public class Bytes {
    public static void main(String[] args) {
        System.out.println(Une.une("negra", 12) + ": "
                + Medida.bytes(() -> Une.une("negra", 12)) + " bytes");
        System.out.println(Une.une("semicorchea con puntillo", 12) + ": "
                + Medida.bytes(() -> Une.une("semicorchea con puntillo", 12)) + " bytes");
    }
}
