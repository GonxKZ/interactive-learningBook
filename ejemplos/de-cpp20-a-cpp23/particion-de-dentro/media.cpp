// region: media
module notas;
import :cuentas;

double media(const Notas &unas) { return suma(unas.valores, unas.cuantas) / unas.cuantas; }
// endregion

double mejor(const Notas &unas) {
    double alta = unas.valores[0];
    for (int i = 1; i < unas.cuantas; i++)
        if (unas.valores[i] > alta) alta = unas.valores[i];
    return alta;
}
