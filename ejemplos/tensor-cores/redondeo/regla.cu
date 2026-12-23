#include <algorithm>
#include <cmath>
#include <cstdio>
#include <random>
#include <vector>

#include "una-mma.cuh"

double cortar(double x, double paso) { return std::trunc(x / paso) * paso; }

// region: regla
// Ocho productos cada vez. `de_cada_uno` dice si se cortan antes de sumarlos o solo al final.
double media_mma(double suma, const half *a, const half *b, bool de_cada_uno) {
    int mayor = suma == 0 ? -100 : std::ilogb(suma);
    double productos[8];
    for (int k = 0; k < 8; k++) {
        const double x = __half2float(a[k]), y = __half2float(b[k]);
        productos[k] = x * y;
        if (productos[k] != 0) mayor = std::max(mayor, std::ilogb(x) + std::ilogb(y));
    }
    const double medio_paso = std::ldexp(1.0, mayor - 24);
    if (de_cada_uno) suma = cortar(suma, medio_paso);
    for (double p : productos) suma += de_cada_uno ? cortar(p, medio_paso) : p;
    return suma == 0 ? 0 : cortar(suma, std::ldexp(1.0, std::ilogb(suma) - 23));  // 24 cifras, las de un float
}
// endregion

int main() {
    const int CASOS = 4000;
    std::mt19937 azar(17);
    std::uniform_real_distribution<float> uno(0, 1), con_signo(-1, 1);
    half *de_a, *de_b;
    float *partida, *salida;
    cudaMalloc(&de_a, CASOS * 16 * sizeof(half));
    cudaMalloc(&de_b, CASOS * 16 * sizeof(half));
    cudaMalloc(&partida, CASOS * sizeof(float));
    cudaMalloc(&salida, CASOS * sizeof(float));
    std::printf("%-40s %s\n%-40s %14s %14s\n", "", "aciertos de 4000, cortando", "", "cada producto", "solo la suma");
    for (int tipo = 0; tipo < 4; tipo++) {
        const char *nombres[] = {"positivos, sobre una suma grande", "de los dos signos, sobre una grande",
                                 "la suma, del tamaño de los productos", "productos de tamaños muy distintos"};
        std::vector<half> a(CASOS * 16), b(CASOS * 16);
        std::vector<float> c(CASOS), leidos(CASOS);
        for (int i = 0; i < CASOS * 16; i++) {
            const float escala = tipo == 3 ? std::ldexp(1.0f, int(azar() % 16) - 8) : 1;
            a[i] = __float2half((tipo == 0 ? uno(azar) : con_signo(azar)) * escala);
            b[i] = __float2half(tipo == 0 ? uno(azar) : con_signo(azar));
        }
        for (float &x : c) x = tipo == 0 ? 1000 + 1000 * uno(azar) : (tipo == 1 ? 2000 : 1) * con_signo(azar);
        cudaMemcpy(de_a, a.data(), a.size() * sizeof(half), cudaMemcpyHostToDevice);
        cudaMemcpy(de_b, b.data(), b.size() * sizeof(half), cudaMemcpyHostToDevice);
        cudaMemcpy(partida, c.data(), c.size() * sizeof(float), cudaMemcpyHostToDevice);
        una_mma<<<CASOS, 32>>>(de_a, de_b, partida, salida);
        cudaMemcpy(leidos.data(), salida, leidos.size() * sizeof(float), cudaMemcpyDeviceToHost);
        int aciertos[2] = {};
        for (int i = 0; i < CASOS; i++)
            for (int de_cada_uno = 0; de_cada_uno < 2; de_cada_uno++) {
                const double mitad = media_mma(c[i], &a[i * 16], &b[i * 16], de_cada_uno);
                aciertos[de_cada_uno] += float(media_mma(mitad, &a[i * 16 + 8], &b[i * 16 + 8], de_cada_uno)) == leidos[i];
            }
        std::printf("%-40s %14d %14d\n", nombres[tipo], aciertos[1], aciertos[0]);
    }
}
