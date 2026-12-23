#include <string>

template <typename T>
class Caja {
public:
    void partir() { valor_ = valor_ / 2; }
    void vaciar() { valor_ = T{}; }

private:
    T valor_{};
};

template class Caja<int>;
#ifdef TEXTO
template class Caja<std::string>;
#endif
