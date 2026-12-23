struct como_salio { char a; double b; char c; };
struct ordenada { double b; char a; char c; };
struct [[gnu::packed]] apretada { char a; double b; char c; };

double tercera(const struct como_salio *v) { return v[3].b; }
double tercera_ordenada(const struct ordenada *v) { return v[3].b; }
double tercera_apretada(const struct apretada *v) { return v[3].b; }
