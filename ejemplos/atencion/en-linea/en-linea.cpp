#include <algorithm>
#include <cmath>
#include <cstdio>
#include <limits>

int main() {
    const float puntos[] = {1, 2, 0, 1, 0, 1, 4, 2, 3, 0, 1, 2};
    const float valores[] = {10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120};
    const int N = 12, TESELA = 4;
    std::printf("la softmax de siempre, con los 12 puntos delante\n");
    float mayor = *std::max_element(puntos, puntos + N), suma = 0, resultado = 0;
    for (float p : puntos) suma += std::exp(p - mayor);
    for (int j = 0; j < N; ++j) resultado += std::exp(puntos[j] - mayor) / suma * valores[j];
    std::printf("  mayor %.0f   suma %.4f   resultado %.4f\n", mayor, suma, resultado);
    std::printf("\nde cuatro en cuatro, y olvidando cada tesela\n");

    // region: en-linea
    mayor = -std::numeric_limits<float>::infinity(), suma = 0;
    float acumulado = 0;
    for (int j0 = 0; j0 < N; j0 += TESELA) {
        const float nuevo = std::max(mayor, *std::max_element(puntos + j0, puntos + j0 + TESELA));
        const float corregir = std::exp(mayor - nuevo);  // vale 1 si el mayor no ha cambiado
        suma *= corregir;
        acumulado *= corregir;
        mayor = nuevo;
        for (int j = j0; j < j0 + TESELA; ++j) {
            const float peso = std::exp(puntos[j] - mayor);
            suma += peso;
            acumulado += peso * valores[j];
        }
        std::printf("  mayor %.0f   corregir por %.4f   suma %.4f", mayor, corregir, suma);
        std::printf("   acumulado %8.4f   cociente %.4f\n", acumulado, acumulado / suma);
    }
    // endregion

    std::printf("\nsin restar el mayor, con todos los puntos 100 más altos\n");
    suma = 0, acumulado = 0;
    for (int j = 0; j < N; ++j) suma += std::exp(puntos[j] + 100), acumulado += std::exp(puntos[j] + 100) * valores[j];
    std::printf("  suma %f   cociente %f\n", suma, acumulado / suma);
}
