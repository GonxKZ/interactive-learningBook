"""Lo que se separan dos relojes de cuarzo que nadie corrige."""

DIA = 24 * 60 * 60

print("deriva      en una hora     en un día   en treinta días")
for ppm in (1, 20, 50, 100):
    # Una parte por millón es un microsegundo de error cada segundo.
    hora, dia, mes = (s * ppm / 1e6 for s in (3600, DIA, 30 * DIA))
    print(f"{ppm:3} ppm  {hora * 1000:8.1f} ms   {dia:7.3f} s"
          f"   {mes:11.1f} s".replace(".", ","))
