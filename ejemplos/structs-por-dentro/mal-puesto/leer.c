struct como_salio { char a; double b; char c; };
struct [[gnu::packed]] apretada { char a; double b; char c; };

double normal(const struct como_salio *v) { return v->b; }
double empaquetada(const struct apretada *v) { return v->b; }
