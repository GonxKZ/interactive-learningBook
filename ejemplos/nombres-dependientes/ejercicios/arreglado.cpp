#include <map>
#include <print>
#include <string>
#include <vector>

template <typename Lista>
class Contador {
protected:
    using Clave = Lista::value_type;
    std::map<Clave, int> veces_;
    void apuntar(Clave const& x) { ++veces_[x]; }
};

template <typename Lista>
class Censo : public Contador<Lista> {
public:
    explicit Censo(Lista const& lista) {
        typename Lista::const_iterator i = lista.begin();
        for (; i != lista.end(); ++i) this->apuntar(*i);
    }
    int de(Lista::value_type const& x) { return this->veces_[x]; }

    template <typename Destino>
    Destino como() const { return Destino(this->veces_.begin(), this->veces_.end()); }
};

template <typename Lista>
auto en_orden(Lista const& lista) {
    using Pareja = std::pair<typename Lista::value_type, int>;
    Censo<Lista> censo(lista);
    return censo.template como<std::vector<Pareja>>();
}

int main() {
    std::vector<std::string> votos{"sol", "mar", "sol"};
    std::println("{}", Censo<std::vector<std::string>>(votos).de("sol"));
    std::println("{}", en_orden(votos));
}
