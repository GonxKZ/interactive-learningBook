#pragma once
#include <compare>
#include <cstddef>
#include <iterator>
#include <vector>

// region: espia
/** Un puntero que apunta en una lista cada casilla que se mira a través de él. */
struct Espia {
    using value_type = int;
    using difference_type = std::ptrdiff_t;
    using reference = int&;
    using pointer = int*;
    using iterator_category = std::random_access_iterator_tag;

    static inline void (*al_mirar)(const int*) = nullptr;
    int* donde = nullptr;

    int& operator*() const {
        al_mirar(donde);
        return *donde;
    }
    // endregion
    int& operator[](std::ptrdiff_t i) const { return *(*this + i); }
    Espia& operator++() { return ++donde, *this; }
    Espia& operator--() { return --donde, *this; }
    Espia operator++(int) { return {donde++}; }
    Espia operator--(int) { return {donde--}; }
    Espia& operator+=(std::ptrdiff_t n) { return donde += n, *this; }
    Espia& operator-=(std::ptrdiff_t n) { return donde -= n, *this; }
    friend Espia operator+(Espia e, std::ptrdiff_t n) { return {e.donde + n}; }
    friend Espia operator+(std::ptrdiff_t n, Espia e) { return {e.donde + n}; }
    friend Espia operator-(Espia e, std::ptrdiff_t n) { return {e.donde - n}; }
    friend std::ptrdiff_t operator-(Espia a, Espia b) { return a.donde - b.donde; }
    friend auto operator<=>(const Espia&, const Espia&) = default;
};
