public class Euro {
    public static void main(String[] args) throws Exception {
        // region: uso
        String largo = "a".repeat(1000);
        String conEuro = largo + "€";
        String sinEuro = conEuro.replace("€", "");
        // endregion
        System.out.println("largo:   " + Campos.bytes(largo).length + " bytes");
        System.out.println("conEuro: " + Campos.bytes(conEuro).length + " bytes");
        System.out.println("sinEuro: " + Campos.bytes(sinEuro).length + " bytes");
    }
}
