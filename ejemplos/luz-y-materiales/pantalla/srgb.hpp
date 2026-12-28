#pragma once
#include <algorithm>
#include <cmath>

// region: srgb
// De luz a lo que espera la pantalla, y al revés. Todo entre 0 y 1.
inline double a_srgb(double luz) {
    return luz <= 0.0031308 ? 12.92 * luz
                            : 1.055 * std::pow(luz, 1 / 2.4) - 0.055;
}
inline double a_luz(double s) {
    return s <= 0.04045 ? s / 12.92 : std::pow((s + 0.055) / 1.055, 2.4);
}
// endregion
inline int octeto(double s) { return int(std::lround(255 * std::clamp(s, 0.0, 1.0))); }
