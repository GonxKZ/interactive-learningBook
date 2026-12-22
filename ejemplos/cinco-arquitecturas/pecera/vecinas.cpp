#include "vecinas.hpp"
#include <algorithm>
#include <numeric>
#include "clases.hpp"

constexpr float RIGIDEZ = 64.0f;

Vecinas::Vecinas(int cuantas)
    : n_{std::max(1, static_cast<int>(lado_de_caja(cuantas)))},
      orden_(static_cast<std::size_t>(cuantas)), otro_(orden_.size()), celda_(orden_.size()),
      inicio_(static_cast<std::size_t>(n_ * n_) + 1), libre_(inicio_.size()) {
    std::iota(orden_.begin(), orden_.end(), 0u);
}

void Vecinas::empujar(partida *por_id) {
    std::fill(inicio_.begin(), inicio_.end(), 0);
    for (std::uint32_t id : orden_) {
        const int cx = std::clamp(static_cast<int>(por_id[id].x), 0, n_ - 1);
        const int cy = std::clamp(static_cast<int>(por_id[id].y), 0, n_ - 1);
        celda_[id] = cy * n_ + cx;
        ++inicio_[static_cast<std::size_t>(celda_[id]) + 1];
    }
    std::partial_sum(inicio_.begin(), inicio_.end(), inicio_.begin());
    std::copy(inicio_.begin(), inicio_.end(), libre_.begin());
    for (std::uint32_t id : orden_) otro_[static_cast<std::size_t>(libre_[static_cast<std::size_t>(celda_[id])]++)] = id;
    orden_.swap(otro_);
    for (std::uint32_t id : orden_) {
        partida &p = por_id[id];
        const int cx = celda_[id] % n_, cy = celda_[id] / n_;
        float fx = 0.0f, fy = 0.0f;
        for (int vy = std::max(0, cy - 1); vy <= std::min(n_ - 1, cy + 1); ++vy) {
            for (int vx = std::max(0, cx - 1); vx <= std::min(n_ - 1, cx + 1); ++vx) {
                const auto v = static_cast<std::size_t>(vy * n_ + vx);
                for (int j = inicio_[v]; j < inicio_[v + 1]; ++j) {
                    const std::uint32_t otra = orden_[static_cast<std::size_t>(j)];
                    if (otra == id) continue;
                    const float dx = p.x - por_id[otra].x, dy = p.y - por_id[otra].y;
                    const float r2 = dx * dx + dy * dy;
                    if (r2 >= 1.0f) continue;
                    const float w = 1.0f - r2;
                    const float f = RIGIDEZ * w * w;
                    fx = fx + f * dx;
                    fy = fy + f * dy;
                }
            }
        }
        p.fx = fx;
        p.fy = fy;
    }
}
