#include <memory>

// region: copiar
void por_valor(std::shared_ptr<int> p);
void por_referencia(const int& n);

void con_copia(const std::shared_ptr<int>& p) { por_valor(p); }
void sin_copia(const std::shared_ptr<int>& p) { por_referencia(*p); }
// endregion
