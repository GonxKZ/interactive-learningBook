// Reunir solo lo que leen las vecinas, x e y. Lo demás lo busca cada hilo al moverse.
#include "reloj.cuh"

// region: reunir
static __global__ void reunir_x_e_y(int n, const int *quien,
                                    Columnas de, Columnas a) {
    int i = este_hilo();
    if (i >= n) return;
    a.x[i] = de.x[quien[i]];
    a.y[i] = de.y[quien[i]];
}
// endregion

/** `en_orden` trae x e y. La velocidad y el identificador siguen en su sitio viejo, en `de`. */
static __global__ void sumar_y_traer(int n, int por_lado, float lado, const int *inicio,
                                     const int *quien, Columnas en_orden, Columnas de, Columnas a) {
    int i = este_hilo();
    if (i >= n) return;
    int celda = celda_de(en_orden.x[i], en_orden.y[i], por_lado);
    int cx = celda % por_lado, cy = celda / por_lado;
    int izquierda = max(0, cx - 1), derecha = min(por_lado - 1, cx + 1);
    float fx = 0.0f, fy = 0.0f;
    for (int y = max(0, cy - 1); y <= min(por_lado - 1, cy + 1); ++y) {
        int primera = inicio[y * por_lado + izquierda];
        int ultima = inicio[y * por_lado + derecha + 1];
        for (int j = primera; j < ultima; ++j)
            if (j != i) empujar(en_orden, i, j, fx, fy);
    }
    // region: mover
    int j = quien[i];
    float vx = de.vx[j] + fx * DT;
    float vy = de.vy[j] + (fy - GRAVEDAD) * DT;
    float x = en_orden.x[i] + vx * DT;
    float y = en_orden.y[i] + vy * DT;
    // endregion
    rebotar(x, vx, lado);
    rebotar(y, vy, lado);
    a.id[i] = de.id[j];
    a.x[i] = x;
    a.y[i] = y;
    a.vx[i] = vx;
    a.vy[i] = vy;
}

int main(int cuantos, char **argumentos) {
    int n = cuantos == 3 ? std::atoi(argumentos[1]) : 1 << 20;
    Caja c(partida(n));
    Columnas otras = pedir_columnas(n);
    float reunir_ms = 1e9f, sumar_ms = 1e9f;
    auto un_paso = [&] {
        static Marca m[4];
        c.numerar();
        c.ordenar();
        m[0].poner();
        reunir_x_e_y<<<c.bloques, c.HILOS>>>(c.n, c.quien_en_orden, c.p, c.ordenadas);
        m[1].poner();
        buscar_inicios<<<c.n / c.HILOS + 1, c.HILOS>>>(c.n, c.celdas, c.celda_en_orden, c.inicio);
        m[2].poner();
        sumar_y_traer<<<c.bloques, c.HILOS>>>(c.n, c.por_lado, c.lado, c.inicio, c.quien_en_orden,
                                              c.ordenadas, c.p, otras);
        m[3].poner();
        std::swap(c.p, otras);
        reunir_ms = std::min(reunir_ms, entre(m[0], m[1]));
        sumar_ms = std::min(sumar_ms, entre(m[2], m[3]));
    };
    if (cuantos == 3) {
        for (int k = 0; k < std::atoi(argumentos[2]); ++k) un_paso();
        volcar(c.bajar());
        return 0;
    }
    calentar(c);
    for (int k = 0; k < 100; ++k) un_paso();
    std::printf("reunir x e y               %.3f ms\n", reunir_ms);
    std::printf("fuerzas, y traer lo demás  %.3f ms\n", sumar_ms);
}
