#include <compare>
#include <iostream>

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

int main() {
    std::cout << std::boolalpha;
    // region: preguntar
    const Altura a = 10, b = 20;
    std::cout << "b > a\n";
    std::cout << "  " << (b > a) << '\n';
    std::cout << "a <= 3\n";
    std::cout << "  " << (a <= 3) << '\n';
    std::cout << "3 != a\n";
    std::cout << "  " << (3 != a) << '\n';
    std::cout << "(3 <=> a) < 0\n";
    std::cout << "  " << ((3 <=> a) < 0) << '\n';
    // endregion
}
