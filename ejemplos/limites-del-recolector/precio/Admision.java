import java.util.ArrayList;
import java.util.List;

class Admision {
    // region: cuenta
    static class Cuenta {
        final int saldo;

        Cuenta(int saldo) {
            if (saldo < 0) throw new IllegalArgumentException("no se admite " + saldo);
            this.saldo = saldo;
        }
    }

    static final List<Cuenta> coladas = new ArrayList<>();

    static class Colada extends Cuenta {
        Colada(int saldo) {
            super(saldo);
        }

        @Override
        protected void finalize() {
            coladas.add(this);
        }
    }
    // endregion

    public static void main(String[] args) throws InterruptedException {
        try {
            new Colada(-500);
        } catch (IllegalArgumentException e) {
            System.out.println("el constructor dice que no: " + e.getMessage());
        }
        System.gc();
        Thread.sleep(500);
        System.out.println("cuentas en la lista: " + coladas.size() + ", con saldo " + coladas.get(0).saldo);
    }
}
