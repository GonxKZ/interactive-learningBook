public class Cliente implements Runnable {
    @Override public void run() { System.out.println(Plano.dibuja(new Punto())); }
}
