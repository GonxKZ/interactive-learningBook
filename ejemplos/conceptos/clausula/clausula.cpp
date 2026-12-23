#include <print>
#include <string>

template <typename T>
    requires requires(T a) { a + a; }
void doblar(T a) { std::println("{}", a + a); }

template <typename T>
void doblar(T) { std::println("no se suma"); }

int main() {
    doblar(21);
    doblar(std::string{"tic"});
    int n = 7;
    doblar(&n);
}
