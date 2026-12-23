#include <cstdio>
#include "anillo.hpp"

/// Un solo hilo, para que siempre salga lo mismo. Primero se publican unas
/// cuantas y después entra quien consume.
int main()
{
    constexpr long total = 1024;
    std::printf("publicadas antes de mirar   veces que mira el cursor\n");
    for (const long tanda : {1, 8, 64, 1024}) {
        Anillo<long, total> anillo;
        long mira = 0, leida = 0, suma = 0;
        // region: alcanza
        for (long n = 0; n < total; ++n) {
            anillo[n] = n;
            anillo.cursor.valor.store(n, std::memory_order_release);
            if ((n + 1) % tanda != 0) continue;

            const long hasta = anillo.cursor.valor.load(std::memory_order_acquire);
            ++mira;
            for (; leida <= hasta; ++leida) suma += anillo[leida];
        }
        // endregion
        if (suma != total * (total - 1) / 2) return 1;
        std::printf("%25ld %26ld\n", tanda, mira);
    }
}
