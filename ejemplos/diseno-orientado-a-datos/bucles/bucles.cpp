// Ocho bucles sobre columnas. ¿Cuáles hace GCC de ocho en ocho?
#include <cstddef>
#include <span>

using Columna = std::span<float>;
using Lee = std::span<const float>;

float frena(float);  // está en otro archivo

void mueve(Columna x, Lee vx, float dt) {
    for (std::size_t i = 0; i < x.size(); ++i) x[i] += vx[i] * dt;
}

void llama(Columna vx) {
    for (std::size_t i = 0; i < vx.size(); ++i) vx[i] = frena(vx[i]);
}

// region: si
void apaga_a_veces(Columna brillo, Lee edad, float dura) {
    for (std::size_t i = 0; i < brillo.size(); ++i)
        if (edad[i] > dura) brillo[i] = 0;
}

void apaga_siempre(Columna brillo, Lee edad, float dura) {
    for (std::size_t i = 0; i < brillo.size(); ++i)
        brillo[i] = edad[i] > dura ? 0 : brillo[i];
}
// endregion

std::size_t busca(Lee edad, float dura) {
    for (std::size_t i = 0; i < edad.size(); ++i)
        if (edad[i] > dura) return i;
    return edad.size();
}

// region: orden
float suma(Lee energia) {
    float total = 0;
    for (const float una : energia) total += una;
    return total;
}

float suma_en_ocho(Lee energia) {
    float parte[8]{};
    const std::size_t n = energia.size() / 8 * 8;
    for (std::size_t i = 0; i < n; i += 8)
        for (std::size_t k = 0; k < 8; ++k) parte[k] += energia[i + k];
    float total = 0;
    for (const float una : parte) total += una;
    for (std::size_t i = n; i < energia.size(); ++i) total += energia[i];
    return total;
}
// endregion

void arrastra(Columna x, Lee paso) {
    for (std::size_t i = 1; i < x.size(); ++i) x[i] = x[i - 1] + paso[i];
}
