#include <cstdio>
#include <string>
#include <vector>

struct Aviso {
    ~Aviso() {}
};
int leer_puerto();
int puerto() noexcept;

// region: preguntar
#define PREGUNTAR(e) std::printf("%-34s %s\n", #e, noexcept(e) ? "no lanza" : "puede lanzar")

int main() {
    std::vector<int> v;
    std::string s;
    PREGUNTAR(leer_puerto());
    PREGUNTAR(puerto());
    PREGUNTAR(1 + 1);
    PREGUNTAR(v.size());
    PREGUNTAR(v.push_back(1));
    PREGUNTAR(std::string(s));
    PREGUNTAR(std::string(std::move(s)));
    PREGUNTAR(Aviso().~Aviso());
    PREGUNTAR(new int);
}
// endregion
