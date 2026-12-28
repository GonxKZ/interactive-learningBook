// Todas contra todas, leyendo de la memoria global y por teselas, como Nyland, Harris y Prins.
#include "reloj.cuh"

static __global__ void directo(int n, float lado, Columnas de, Columnas a) {
    int i = este_hilo();
    if (i >= n) return;
    float fx = 0.0f, fy = 0.0f;
    for (int j = 0; j < n; ++j)
        if (j != i) empujar(de, i, j, fx, fy);
    mover(i, fx, fy, lado, de, a);
}

static __global__ void por_teselas(int n, float lado, Columnas de, Columnas a) {
    constexpr int P = 256;
    int i = este_hilo(), hilo = threadIdx.x;
    float x = i < n ? de.x[i] : 0.0f, y = i < n ? de.y[i] : 0.0f;
    float fx = 0.0f, fy = 0.0f;
    // region: teselas
    __shared__ float tesela_x[P], tesela_y[P];
    for (int desde = 0; desde < n; desde += P) {
        if (desde + hilo < n) {  // cada hilo trae una posición
            tesela_x[hilo] = de.x[desde + hilo];
            tesela_y[hilo] = de.y[desde + hilo];
        }
        __syncthreads();
        for (int k = 0; k < min(P, n - desde); ++k) {  // y las mira todas
            float dx = x - tesela_x[k], dy = y - tesela_y[k];
            float r2 = dx * dx + dy * dy;
            if (r2 < 1.0f && desde + k != i) {
                float w = 1.0f - r2;
                float f = RIGIDEZ * w * w;
                fx = fx + f * dx;
                fy = fy + f * dy;
            }
        }
        __syncthreads();
    }
    // endregion
    if (i < n) mover(i, fx, fy, lado, de, a);
}

int main(int cuantos, char **argumentos) {
    if (cuantos == 3) {  // solo el volcado
        Caja caja(partida(std::atoi(argumentos[1])));
        for (int k = 0; k < std::atoi(argumentos[2]); ++k) {
            por_teselas<<<caja.bloques, caja.HILOS>>>(caja.n, caja.lado, caja.p, caja.ordenadas);
            std::swap(caja.p, caja.ordenadas);
        }
        volcar(caja.bajar());
        return 0;
    }
    std::printf("milisegundos por paso\n\n");
    std::printf("partículas  directo  teselas  rejilla   parejas por segundo, con teselas\n");
    for (int n : {1 << 14, 1 << 16, 1 << 18}) {
        Caja c(partida(n));
        calentar(c);
        Marca m[4];
        float ms[3] = {1e9f, 1e9f, 1e9f};
        for (int vez = 0; vez < 10; ++vez) {
            m[0].poner();
            directo<<<c.bloques, c.HILOS>>>(c.n, c.lado, c.p, c.ordenadas);
            m[1].poner();
            por_teselas<<<c.bloques, c.HILOS>>>(c.n, c.lado, c.p, c.ordenadas);
            m[2].poner();
            for (int k = 0; k < 2; ++k) ms[k] = std::min(ms[k], entre(m[k], m[k + 1]));
        }
        for (int vez = 0; vez < 100; ++vez) {
            m[2].poner();
            c.un_paso();
            m[3].poner();
            ms[2] = std::min(ms[2], entre(m[2], m[3]));
        }
        std::printf("%10d %8.2f %8.2f %8.3f   %.0f mil millones\n", n, ms[0], ms[1], ms[2],
                    double(n) * n / ms[1] / 1e6);
    }
}
