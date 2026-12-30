#include <compare>
#include <iostream>

// region: clase
struct Altura {
    int metros;
    Altura(int m) : metros(m) {}

    bool operator==(const Altura& otra) const {
        std::cout << "  " << metros << " == " << otra.metros << '\n';
        return metros == otra.metros;
    }
    std::strong_ordering operator<=>(const Altura& otra) const {
        std::cout << "  " << metros << " <=> " << otra.metros << '\n';
        return metros <=> otra.metros;
    }
};
// endregion

int main() {
    const Altura a = 10, b = 20;
    // region: preguntar
    std::cout << std::boolalpha;
    std::cout << "a < b\n";
    std::cout << "  " << (a < b) << '\n';
    std::cout << "a >= b\n";
    std::cout << "  " << (a >= b) << '\n';
    std::cout << "a != b\n";
    std::cout << "  " << (a != b) << '\n';
    std::cout << "15 < b\n";
    std::cout << "  " << (15 < b) << '\n';
    // endregion
}
