// La tercera ley: cada pareja se calcula una vez y se apunta en las dos, con atómicos.
#include <set>
#include <string>

#include "reloj.cuh"

// region: parejas
/** Las que van detrás de i en su fila de celdas, y la fila de arriba. */
static __global__ void sumar_parejas(int n, int por_lado,
                                     const int *inicio, Columnas p,
                                     float *fx, float *fy) {
    int i = este_hilo();
    if (i >= n) return;
    int celda = celda_de(p.x[i], p.y[i], por_lado);
    int cx = celda % por_lado, cy = celda / por_lado;
    int izquierda = max(0, cx - 1), derecha = min(por_lado - 1, cx + 1);
    float mi_fx = 0.0f, mi_fy = 0.0f;
    for (int y = cy; y <= min(por_lado - 1, cy + 1); ++y) {
        int primera = y == cy ? i + 1 : inicio[y * por_lado + izquierda];
        int ultima = inicio[y * por_lado + derecha + 1];
        for (int j = primera; j < ultima; ++j) {
            float suya_x = 0.0f, suya_y = 0.0f;
            empujar(p, i, j, suya_x, suya_y);
            if (suya_x == 0.0f && suya_y == 0.0f) continue;
            mi_fx += suya_x;
            mi_fy += suya_y;
            atomicAdd(&fx[j], -suya_x);
            atomicAdd(&fy[j], -suya_y);
        }
    }
    atomicAdd(&fx[i], mi_fx);
    atomicAdd(&fy[i], mi_fy);
}
// endregion

static __global__ void mover_todas(int n, float lado, const float *fx, const float *fy, Columnas de,
                                   Columnas a) {
    int i = este_hilo();
    if (i < n) mover(i, fx[i], fy[i], lado, de, a);
}

int main() {
    std::vector<Movil> todas = partida(1 << 20);
    Caja c(todas);
    calentar(c);
    float *fx = pedir<float>(c.n), *fy = pedir<float>(c.n);
    Marca antes, despues;
    float nueve = 1e9f, cinco = 1e9f;
    for (int vez = 0; vez < 50; ++vez) {
        c.ordenar_las_particulas();
        antes.poner();
        c.sumar();
        despues.poner();
        nueve = std::min(nueve, entre(antes, despues));
    }
    std::set<std::string> distintos;
    for (int vez = 0; vez < 20; ++vez) {
        c.subir(todas);
        for (int k = 0; k < 10; ++k) {
            c.ordenar_las_particulas();
            antes.poner();
            cudaMemset(fx, 0, c.n * 4L);
            cudaMemset(fy, 0, c.n * 4L);
            sumar_parejas<<<c.bloques, c.HILOS>>>(c.n, c.por_lado, c.inicio, c.ordenadas, fx, fy);
            mover_todas<<<c.bloques, c.HILOS>>>(c.n, c.lado, fx, fy, c.ordenadas, c.p);
            despues.poner();
            cinco = std::min(cinco, entre(antes, despues));
        }
        std::vector<Movil> fin = c.bajar();
        std::ranges::sort(fin, {}, &Movil::id);
        distintos.emplace(reinterpret_cast<const char *>(fin.data()), fin.size() * sizeof(Movil));
    }
    std::printf("cada partícula mira las nueve celdas    %5.2f ms\n", nueve);
    std::printf("cada pareja una vez, con atómicos       %5.2f ms\n", cinco);
    std::printf("resultados distintos en 20 ejecuciones  %5zu\n", distintos.size());
}
