import importlib.util, os
import mitad

print(os.listdir("__pycache__"))
with open(mitad.__cached__, "rb") as archivo:
    print("empieza por la versión del bytecode:",
          archivo.read(4) == importlib.util.MAGIC_NUMBER)
