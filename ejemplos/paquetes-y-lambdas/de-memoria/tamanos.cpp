#include <print>
#include <string>

int main() {
    int a = 1;
    double b = 2.5;
    static int c = 3;
    std::string s = "hola";

    auto uno = [=] { return a; };
    auto dos = [=] { return a + b; };
    auto tres = [=] { return c; };
    auto cuatro = [&, a] { return a + b; };
    auto cinco = [n = s.size()] { return n; };

    std::println("{} {} {} {} {}", sizeof uno, sizeof dos, sizeof tres,
                 sizeof cuatro, sizeof cinco);
}
