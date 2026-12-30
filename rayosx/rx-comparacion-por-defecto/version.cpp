#include <compare>

struct Version {
    int mayor;
    int menor;
    auto operator<=>(const Version&) const = default;
};

bool iguales(const Version& a, const Version& b) { return a == b; }

bool anterior(const Version& a, const Version& b) { return a < b; }
