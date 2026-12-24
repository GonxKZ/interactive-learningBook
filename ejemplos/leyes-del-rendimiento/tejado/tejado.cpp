#include "bucle.hpp"
#include "medir.hpp"
#include <algorithm>
#include <cstdio>
#include <vector>

using Bucle = float (*)(const float*, std::size_t);

// region: mejor
// Las cuentas por ciclo de la mejor pasada: un techo es lo más que se
// ha llegado a ver. Lo que cabe en una caché se recorre antes una vez
// sin medir, para que esté ya en ella. Lo que no cabe se recorre por
// trozos, y cada pasada empieza donde acabó la anterior.
double mejor(Bucle bucle, int veces, const std::vector<float>& datos) {
    const std::size_t trozo = std::min<std::size_t>(datos.size(), 1 << 20);
    const bool cabe = trozo == datos.size();
    std::size_t aqui = 0;
    double minimo = 1e18;
    for (int pasada = 0; pasada < 3000; pasada++) {
        if (cabe) usar(bucle(datos.data(), trozo));
        auto antes = ciclos();
        usar(bucle(&datos[aqui], trozo));
        minimo = std::min(minimo, double(ciclos() - antes));
        aqui = (aqui + trozo) % datos.size();
    }
    return 2.0 * veces * trozo / minimo;
}
// endregion

int main() {
    fijar();
    // region: sitios
    // En KiB: el primero cabe en L1, el segundo en L2, el tercero en L3,
    // y el último en ninguna.
    std::vector<float> sitios[4];
    const int tamanos[] = {24, 384, 4096, 256 << 10};
    for (int i = 0; i < 4; i++) sitios[i].assign(tamanos[i] * 256, 1.0f);
    // endregion

    std::puts("cuentas por byte     L1     L2     L3   DRAM");
    auto fila = [&]<int veces>() {
        std::printf("%16.1f", veces / 2.0);
        for (auto& datos : sitios)
            std::printf(" %6.1f",
                        mejor(bucle<Vector<8>, veces>, veces, datos));
        std::puts("");
    };
    fila.operator()<1>();
    fila.operator()<2>();
    fila.operator()<4>();
    fila.operator()<8>();
    fila.operator()<16>();
}
