public class Cabecera {
    public static void main(String[] args) {
        // region: uso
        Particula p = new Particula();
        p.viva = true;
        p.x = 0.5;
        p.id = 7;
        p.nombre = "azul";
        Mira.pinta(p);
        // endregion
    }
}
