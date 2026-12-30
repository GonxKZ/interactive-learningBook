#include <cstdio>
#include <string>

int main() {
    // region: puntero
    std::string a(1000, 'x');
    const char* primera = a.c_str();
    {
        std::string b = a;
        a[1] = 'y';
    }
    std::printf("la primera letra es una %c\n", *primera);
    // endregion
}
