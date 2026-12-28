#include <cstdint>

using u64 = std::uint64_t;

// El hash ya ha elegido el bloque. Con otros 63 bits se eligen siete de
// sus 512.
bool con_saltos(const u64* bloque, u64 resto) {
    for (int i = 0; i < 7; ++i, resto >>= 9)
        if ((bloque[resto % 512 / 64] >> resto % 64 & 1) == 0) return false;
    return true;
}

bool sin_saltos(const u64* bloque, u64 resto) {
    u64 todos = 1;
    for (int i = 0; i < 7; ++i, resto >>= 9)
        todos &= bloque[resto % 512 / 64] >> resto % 64;
    return todos != 0;
}
