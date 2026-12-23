import java.lang.management.ManagementFactory;

public class Particulas {
    // region: vec2
    record Vec2(double x, double y) {
        Vec2 mas(Vec2 otro) {
            return new Vec2(x + otro.x, y + otro.y);
        }

        Vec2 por(double cuanto) {
            return new Vec2(x * cuanto, y * cuanto);
        }
    }

    static final Vec2 GRAVEDAD = new Vec2(0, -1);

    static class Particula {
        Vec2 sitio = new Vec2(8, 8);
        Vec2 velocidad = new Vec2(1, 0);

        void avanza(double paso) {
            velocidad = velocidad.mas(GRAVEDAD.por(paso));
            sitio = sitio.mas(velocidad.por(paso));
        }
    }
    // endregion

    // region: sueltos
    static class Suelta {
        double x = 8, y = 8, vx = 1, vy = 0;

        void avanza(double paso) {
            vy -= paso;
            x += vx * paso;
            y += vy * paso;
        }
    }
    // endregion

    static void avanzan(Particula[] todas) {
        for (Particula una : todas) una.avanza(0.01);
    }

    static void avanzan(Suelta[] todas) {
        for (Suelta una : todas) una.avanza(0.01);
    }

    static final com.sun.management.ThreadMXBean MEDIDOR =
        (com.sun.management.ThreadMXBean) ManagementFactory.getThreadMXBean();

    public static void main(String[] args) {
        long hilo = Thread.currentThread().threadId();
        Particula[] todas = new Particula[1024];
        Suelta[] sueltas = new Suelta[1024];
        for (int i = 0; i < 1024; i++) {
            todas[i] = new Particula();
            sueltas[i] = new Suelta();
        }
        for (int vez = 1; vez <= 200; vez++) {
            long antes = MEDIDOR.getThreadAllocatedBytes(hilo);
            avanzan(todas);
            long enMedio = MEDIDOR.getThreadAllocatedBytes(hilo);
            avanzan(sueltas);
            long despues = MEDIDOR.getThreadAllocatedBytes(hilo);
            if (vez == 1 || vez == 200)
                System.out.println("paso " + vez + ": " + (enMedio - antes) / 1024 + " bytes por partícula, y "
                    + (despues - enMedio) / 1024 + " con los números sueltos");
        }
        System.out.println(todas[7].sitio + "  " + sueltas[7].x + " " + sueltas[7].y);
    }
}
