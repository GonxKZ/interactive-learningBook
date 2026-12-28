#include <cstring>

// region: tipo
using Dieciseis [[gnu::vector_size(64)]] = float;

Dieciseis lee(const float* v) {
    Dieciseis leidos;
    std::memcpy(&leidos, v, sizeof leidos);
    return leidos;
}
// endregion

// region: suma
float suma(const float* v, int n) {
    Dieciseis a{}, b{};
    int i = 0;
    for (; i + 32 <= n; i += 32) {
        a += lee(v + i);
        b += lee(v + i + 16);
    }
    a += b;
    float total = 0;
    for (int carril = 0; carril < 16; ++carril) total += a[carril];
    for (; i < n; ++i) total += v[i];
    return total;
}
// endregion
