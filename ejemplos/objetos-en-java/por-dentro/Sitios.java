public class Sitios {
    // region: familia
    static class Vehiculo {
        byte ruedas;
        long matricula;
    }

    static class Camion extends Vehiculo {
        byte ejes;
        int carga;
    }
    // endregion

    // region: carta
    static class Carta {
        byte palo;
        long id;
        short valor;
        Object mano;
        boolean vista;
    }
    // endregion

    public static void main(String[] args) {
        switch (args[0]) {
            case "particula" -> Mira.sitios(Particula.class);
            case "familia" -> {
                Mira.sitios(Vehiculo.class);
                Mira.sitios(Camion.class);
            }
            case "carta" -> Mira.sitios(Carta.class);
            default -> throw new IllegalArgumentException(args[0]);
        }
    }
}
