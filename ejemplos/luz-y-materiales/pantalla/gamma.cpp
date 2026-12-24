// Qué número le toca a cada cantidad de luz.
#include <algorithm>
#include <print>
#include <string>

#include "srgb.hpp"

int main(int cuantos, char**) {
    if (cuantos == 1) {
        const double mitad = (a_luz(0) + a_luz(1)) / 2;
        std::println("la mitad de la luz del blanco es el {}", octeto(a_srgb(mitad)));
        std::println("el 128 es un {:.1f} % de la luz del blanco", 100 * a_luz(128.0 / 255));
        std::println("\nmedio píxel rojo y medio verde");
        std::println("  haciendo la media de los números  ({0}, {0}, 0)", (255 + 0 + 1) / 2);
        std::println("  haciendo la media de la luz       ({0}, {0}, 0)", octeto(a_srgb(0.5)));
        std::println("\ndos lámparas iguales sobre un gris de 100");
        const double una = a_luz(100.0 / 255);
        std::println("  sumando los números  {}", std::min(255, 100 + 100));
        std::println("  sumando la luz       {}", octeto(a_srgb(2 * una)));
        return 0;
    }
    std::println("números de 0 a 255 que quedan por debajo de cada luz");
    std::println("{:>12}{:>12}{:>12}", "luz", "en sRGB", "sin tocar");
    // region: contar
    for (const double tope : {0.001, 0.01, 0.1, 0.5, 1.0}) {
        int curva = 0, recta = 0;
        for (int n = 0; n < 256; ++n) {
            curva += a_luz(n / 255.0) <= tope;
            recta += n / 255.0 <= tope;
        }
        std::println("{:>10.1f} %{:>12}{:>12}", 100 * tope, curva, recta);
    }
    // endregion
    std::println("\nuna luz del 2 %");
    std::println("  con la curva de sRGB       {}", octeto(a_srgb(0.02)));
    std::println("  con la potencia de 1/2,2   {}", octeto(std::pow(0.02, 1 / 2.2)));
}
