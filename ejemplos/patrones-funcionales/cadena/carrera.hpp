#pragma once
#include <optional>
#include <span>

// region: carrera
// Una carrera popular. No todos los dorsales tienen dueño, ni todos los
// corredores tienen club, ni todos los clubes tienen quien los entrene.
struct Corredor { std::optional<int> club; };
struct Club { std::optional<int> entrenador; };
struct Entrenador { std::optional<long> telefono; };

struct Carrera {
    std::span<const std::optional<int>> dorsales;
    std::span<const Corredor> corredores;
    std::span<const Club> clubes;
    std::span<const Entrenador> entrenadores;

    std::optional<int> dueno(int dorsal) const {
        if (dorsal < 0 || dorsal >= std::ssize(dorsales)) return {};
        return dorsales[dorsal];
    }
    std::optional<int> club(int corredor) const {
        return corredores[corredor].club;
    }
    std::optional<int> entrenador(int club) const {
        return clubes[club].entrenador;
    }
    std::optional<long> telefono(int entrenador) const {
        return entrenadores[entrenador].telefono;
    }
};
// endregion
