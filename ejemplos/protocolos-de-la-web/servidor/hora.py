"""Un programa de los que lanza el servidor. No sabe nada de redes."""

import os
from urllib.parse import parse_qs

quien = parse_qs(os.environ["QUERY_STRING"]).get("quien", ["nadie"])[0]
print("Content-Type: text/plain; charset=utf-8")
print()
print(f"Hola, {quien}. Soy el proceso que te ha tocado.")
