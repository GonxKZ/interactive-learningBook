interface Medidor {
    void mira(int v);
}

final class EnergiaALaDerecha implements Medidor {
    private int suma = 0;

    public void mira(int v) {
        if (v > 0) suma += v * v;
    }

    int suma() { return suma; }
}

public class Medir {
    static void recorrer(int[] velocidades, Medidor medidor) {
        for (int v : velocidades) medidor.mira(v);
    }

    public static void main(String[] args) {
        int[] velocidades = {3, -1, 4, -1, 5, -9, 2, -6};
        var energia = new EnergiaALaDerecha();
        recorrer(velocidades, energia);
        System.out.println(energia.suma());
    }
}
