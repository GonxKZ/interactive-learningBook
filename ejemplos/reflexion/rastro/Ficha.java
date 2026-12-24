import java.lang.reflect.Field;

public class Ficha {
    // region: particula
    static class Particula {
        double x = 1, y = 2;
        int vecinas = 7;
        private double masa = 0.5;
    }
    // endregion

    public static void main(String[] orden) throws Exception {
        // region: recorrer
        var p = new Particula();
        for (Field campo : Particula.class.getDeclaredFields())
            System.out.println(campo.getType() + " " + campo.getName() + " = " + campo.get(p));
        // endregion

        // region: pedido
        Field pedido = Particula.class.getDeclaredField(orden[0]);
        pedido.set(p, Double.parseDouble(orden[1]));
        System.out.println(orden[0] + " vale ahora " + pedido.get(p));
        // endregion
    }
}
