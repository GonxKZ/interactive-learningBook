import java.util.ArrayList;
import java.util.List;

/** Una cuenta que guarda sus movimientos en céntimos. */
public class Cuenta {
    private final List<Long> movimientos = new ArrayList<>();

    void ingresar(long centimos) {
        movimientos.add(centimos);
    }

    int saldo() {
        long total = 0;
        for (long movimiento : movimientos) {
            total += movimiento;
        }
        return total;
    }

    public static void main(String[] args) {
        Cuenta cuenta = new Cuenta();
        cuenta.ingresar(1_500);
        System.out.println(cuenta.saldo());
    }
}
