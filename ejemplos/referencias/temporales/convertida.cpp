#include <print>

int main() {
    double media = 7.8;
    int const& entera = media;
    media = 2.5;
    std::println("{} {}", entera, media);
}
