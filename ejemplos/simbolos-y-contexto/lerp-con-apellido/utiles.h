#pragma once
#include <algorithm>

namespace juego {
    // Un punto entre a y b. Con t mayor que 1 se queda en b.
    inline float lerp(float a, float b, float t) {
        return a + (b - a) * std::min(t, 1.0f);
    }
}
