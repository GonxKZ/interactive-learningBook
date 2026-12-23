#include <print>

struct Flecha {
    double x, y;
    double operator*(Flecha otra) const { return x * otra.x + y * otra.y; }
    Flecha& doblar() {
        x *= 2;
        y *= 2;
        return *this;
    }
};

int main() {
    int n = 6;
    int* p = &n;
    std::println("{}", *p);
    std::println("{}", n * 7);
    std::println("{}", n * *p);

    Flecha a{1, 2}, b{3, 4};
    std::println("{}", a * b);
    a.doblar().doblar();
    std::println("{} {}", a.x, a.y);
}
