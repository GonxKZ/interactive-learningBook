-- region: tablas
local ficha = {titulo = "Solfeo", ano = 1944}      -- un registro
local notas = {"do", "re", "mi"}                   -- un array
local vistas = {[ficha] = true}                    -- un conjunto
print(ficha.titulo, ficha["titulo"], notas[2], vistas[ficha])
-- endregion

-- region: meta
local reglas = {
  __index = function(tabla, clave) return "no hay " .. clave end,
  __add = function(a, b) return a.ano + b.ano end,
}
setmetatable(ficha, reglas)
print(ficha.autor, ficha + ficha)
-- endregion
