#pragma once
#include <cstdio>

// region: espia
struct Espia {
    Espia() = default;
    Espia(const Espia&) { std::puts("    se copia"); }
    Espia(Espia&&) noexcept { std::puts("    se mueve"); }
};
// endregion
