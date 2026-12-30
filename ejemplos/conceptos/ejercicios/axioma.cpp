#include <print>

double con_resta(double a, double b, double t) { return a + (b - a) * t; }
double sin_resta(double a, double b, double t) { return a * (1 - t) + b * t; }

int main() {
    int con = 0, sin = 0;
    for (int i = 1; i <= 20; ++i)
        for (int j = 1; j <= 20; ++j) {
            double a = i / 10.0, b = j / 10.0;
            if (con_resta(a, b, 1) != b) ++con;
            if (sin_resta(a, b, 1) != b) ++sin;
        }
    std::println("a + (b - a) * t      falla {} de 400", con);
    std::println("a * (1 - t) + b * t  falla {} de 400", sin);
    std::println("{}", con_resta(0.2, 0.9, 1));
}
