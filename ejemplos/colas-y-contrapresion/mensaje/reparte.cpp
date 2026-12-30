#include <cstdio>
#include <vector>
#include "mensaje.hpp"

// region: reparte
/// Mil mensajes, y cada uno se pone en la cola de cinco suscriptores.
template <class M>
Cuenta reparte(std::span<const char> datos)
{
    cuenta = {};
    for (int i = 0; i < 1000; ++i) {
        const M mensaje{datos};
        const std::array<M, 5> colas{mensaje, mensaje, mensaje, mensaje, mensaje};
        static_cast<void>(colas);
    }
    return cuenta;
}
// endregion

int main()
{
    std::printf("mil mensajes para cinco suscriptores\n");
    std::printf("                               pide memoria    copia\n");
    for (const std::size_t largo : {20uz, 100'000uz}) {
        const std::vector<char> datos(largo, 'x');
        const Cuenta copiando = reparte<SiempreCopia>(datos), nuestro = reparte<Mensaje>(datos);
        std::printf("de %6zu bytes, copiando siempre %8ld %13ld bytes\n", largo,
                    copiando.peticiones, copiando.copiados);
        std::printf("de %6zu bytes, según el tamaño  %8ld %13ld bytes\n", largo,
                    nuestro.peticiones, nuestro.copiados);
    }

    const std::vector<char> foto(100'000, 'x');
    const Mensaje uno{foto}, dos{uno}, tres{dos};
    std::printf("\ntres copias del largo, y los mismos bytes los tienen %ld. El Mensaje mide %zu\n",
                uno.cuantos_lo_tienen(), sizeof(Mensaje));
}
