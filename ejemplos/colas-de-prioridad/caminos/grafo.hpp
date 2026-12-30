#pragma once
#include <cstddef>
#include <cstdint>
#include <random>
#include <span>
#include <vector>

struct Arista {
    std::uint32_t hasta, largo;
};

// Las aristas que salen de cada vértice, todas en un array y una detrás de otra.
class Grafo {
public:
    std::size_t vertices() const { return empieza_.size() - 1; }
    std::size_t aristas() const { return aristas_.size(); }
    std::span<const Arista> de(std::uint32_t v) const {
        return {aristas_.data() + empieza_[v], aristas_.data() + empieza_[v + 1]};
    }

    // Una cuadrícula de calles, con cada esquina unida a las de al lado.
    static Grafo calles(std::uint32_t lado, std::uint32_t semilla) {
        std::mt19937 azar(semilla);
        std::vector<Tramo> tramos;
        const auto unir = [&](std::uint32_t a, std::uint32_t b) {
            const std::uint32_t largo = 1 + std::uint32_t(azar() % 1000);
            tramos.push_back({a, {b, largo}});
            tramos.push_back({b, {a, largo}});
        };
        for (std::uint32_t f = 0; f < lado; ++f)
            for (std::uint32_t c = 0; c < lado; ++c) {
                if (c + 1 < lado) unir(f * lado + c, f * lado + c + 1);
                if (f + 1 < lado) unir(f * lado + c, (f + 1) * lado + c);
            }
        return Grafo(std::size_t{lado} * lado, tramos);
    }

    // Cada vértice tiene aristas hacia otros elegidos al azar. La primera va siempre al siguiente,
    // para que se pueda llegar a todos.
    static Grafo al_azar(std::uint32_t vertices, std::uint32_t por_vertice, std::uint32_t semilla) {
        std::mt19937 azar(semilla);
        std::vector<Tramo> tramos;
        for (std::uint32_t v = 0; v < vertices; ++v)
            for (std::uint32_t k = 0; k < por_vertice; ++k) {
                const std::uint32_t hasta = k == 0 ? (v + 1) % vertices : std::uint32_t(azar() % vertices);
                tramos.push_back({v, {hasta, 1 + std::uint32_t(azar() % 1000)}});
            }
        return Grafo(vertices, tramos);
    }

private:
    struct Tramo {
        std::uint32_t desde;
        Arista arista;
    };
    std::vector<std::size_t> empieza_;
    std::vector<Arista> aristas_;

    Grafo(std::size_t vertices, const std::vector<Tramo>& tramos) : empieza_(vertices + 1), aristas_(tramos.size()) {
        for (const Tramo& t : tramos) ++empieza_[t.desde + 1];
        for (std::size_t v = 0; v < vertices; ++v) empieza_[v + 1] += empieza_[v];
        std::vector<std::size_t> hueco(empieza_.begin(), empieza_.end() - 1);
        for (const Tramo& t : tramos) aristas_[hueco[t.desde]++] = t.arista;
    }
};
