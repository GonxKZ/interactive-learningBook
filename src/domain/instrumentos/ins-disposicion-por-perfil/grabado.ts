/**
 * Lo que hizo GCC 15.2 con `cobrar`, sin perfil y con veintisiete. Está copiado del ejemplo grabado
 * `lo-que-hace-el-compilador/disposicion`, y una prueba compara los dos.
 *
 * De cada perfil van sus trozos, `zona:byte+cuántos`, y sus saltos, `detrás de qué byte:cuándo>adónde`. Los bytes que
 * empiezan por `a` son de la parte que va aparte.
 */
import type { ClaveDePerfil } from './perfil.ts';

export const GRABADO: Readonly<Record<ClaveDePerfil, readonly [trozos: string, saltos: string]>> = {
  sin: [
    'todos:0+19 falta:19+31 todos:50+10 vale:60+24 todos:84+8 fuera:92+76 todos:168+1',
    '19:no-falta>50 60:no-vale>84 92:no-fuera>168 169:siempre>fin',
  ],
  '0-0-0': [
    'falta:a0+29 todos:a29+15 vale:a44+21 fuera:a65+31 todos:a96+13 todos:0+55',
    'a44:no-vale>35 a65:siempre>35 a104:siempre>47 a109:siempre>a44 25:falta>a0 35:vale>50 47:fuera>a65 50:siempre>fin 55:siempre>a104',
  ],
  '0-0-1': [
    'falta:a0+31 todos:a31+14 vale:a45+24 todos:a69+4 todos:0+44 fuera:48+73 todos:121+10',
    'a45:no-vale>33 a69:siempre>33 a73:siempre>a45 23:falta>a0 33:vale>126 41:fuera>48 44:siempre>fin 126:siempre>41 131:siempre>a69',
  ],
  '0-0-99': [
    'falta:a0+29 todos:a29+15 vale:a44+21 todos:a65+5 todos:0+43 fuera:43+73 todos:116+11',
    'a44:no-vale>35 a65:siempre>35 a70:siempre>a44 25:falta>a0 35:vale>122 43:no-fuera>119 122:siempre>fin 127:siempre>a65',
  ],
  '0-1-0': [
    'falta:a0+31 todos:a31+19 fuera:a50+31 todos:a81+8 todos:0+48 vale:48+26',
    'a45:no-vale>33 a50:siempre>48 a89:siempre>45 23:falta>a0 33:vale>48 45:fuera>a50 48:siempre>fin 74:siempre>33',
  ],
  '0-1-1': [
    'falta:a0+31 todos:a31+19 todos:0+42 fuera:48+73 todos:121+4 vale:128+26',
    'a45:no-vale>33 a50:siempre>128 23:falta>a0 33:vale>128 41:fuera>48 42:siempre>fin 125:siempre>fin 154:siempre>33',
  ],
  '0-1-99': [
    'falta:a0+31 todos:a31+19 todos:0+41 fuera:41+73 todos:114+4 vale:128+26',
    'a45:no-vale>33 a50:siempre>128 23:falta>a0 33:vale>128 41:no-fuera>117 118:siempre>fin 154:siempre>33',
  ],
  '0-99-0': [
    'falta:a0+31 todos:a31+15 fuera:a46+39 todos:a85+5 todos:0+33 vale:33+24 todos:57+29',
    'a41:no-vale>a85 a46:siempre>33 a85:siempre>65 a90:siempre>68 23:falta>a0 33:no-vale>68 65:fuera>81 68:siempre>fin 76:no-fuera>65 81:siempre>a46 86:siempre>a46',
  ],
  '0-99-1': [
    'falta:a0+31 todos:a31+20 todos:0+33 vale:33+24 todos:57+23 fuera:80+76 todos:156+2',
    'a41:no-vale>a46 a46:siempre>33 a51:siempre>68 23:falta>a0 33:no-vale>68 65:fuera>80 68:siempre>fin 76:no-fuera>65 158:siempre>65',
  ],
  '0-99-99': [
    'falta:a0+31 todos:a31+20 todos:0+33 vale:33+22 todos:55+3 vale:58+2 todos:60+5 fuera:65+73 todos:138+13 todos:160+1',
    'a41:no-vale>a46 a46:siempre>33 a51:siempre>142 23:falta>a0 33:no-vale>142 65:no-fuera>160 142:siempre>fin 150:fuera>65 151:siempre>fin 161:siempre>fin',
  ],
  '1-0-0': [
    'fuera:a0+32 todos:a32+11 vale:a43+21 todos:0+47 falta:47+25 todos:72+4 falta:76+4 todos:80+24',
    'a40:siempre>44 a64:siempre>32 19:falta>47 32:vale>94 44:fuera>a0 47:siempre>fin 89:vale>99 94:siempre>32 99:siempre>a40 104:siempre>a43',
  ],
  '1-0-1': [
    'todos:a0+2 vale:a2+24 todos:0+44 falta:44+24 todos:68+3 falta:71+5 todos:76+11 fuera:96+73 todos:169+18',
    'a26:siempre>33 19:falta>44 33:vale>177 41:fuera>96 44:siempre>fin 83:vale>182 87:siempre>33 177:siempre>41 182:siempre>a0 187:siempre>a2',
  ],
  '1-0-99': [
    'todos:a0+3 vale:a3+21 todos:0+43 fuera:43+73 todos:116+6 falta:122+22 todos:144+4 falta:148+4 todos:152+25',
    'a24:siempre>35 21:falta>122 35:vale>167 43:no-fuera>119 122:siempre>fin 159:vale>172 167:siempre>35 172:siempre>a0 177:siempre>a3',
  ],
  '1-1-0': [
    'fuera:a0+31 todos:a31+8 todos:0+44 falta:44+31 todos:75+21 vale:96+26',
    'a39:siempre>41 19:falta>44 29:vale>96 41:fuera>a0 44:siempre>fin 85:no-vale>29 122:siempre>29',
  ],
  '1-1-1': [
    'todos:0+42 fuera:48+73 todos:121+4 falta:125+31 todos:156+20 vale:176+29',
    '19:falta>125 33:vale>176 41:fuera>48 42:siempre>fin 125:siempre>fin 170:no-vale>33 205:siempre>33',
  ],
  '1-1-99': [
    'todos:0+41 fuera:41+73 todos:114+4 falta:118+31 todos:149+11 vale:160+29',
    '19:falta>118 33:vale>160 41:no-fuera>117 118:siempre>fin 159:no-vale>33 189:siempre>33',
  ],
  '1-99-0': [
    'fuera:a0+39 todos:0+29 vale:29+24 todos:53+11 falta:64+31 todos:95+28',
    'a39:siempre>61 19:falta>64 29:no-vale>105 61:fuera>118 64:siempre>fin 105:vale>29 113:no-fuera>61 118:siempre>a0 123:siempre>a0',
  ],
  '1-99-1': [
    'todos:0+29 vale:29+24 todos:53+11 falta:64+31 todos:95+33 fuera:128+76 todos:204+5',
    '19:falta>64 29:no-vale>105 61:fuera>128 64:siempre>fin 105:vale>29 113:no-fuera>61 209:siempre>61',
  ],
  '1-99-99': [
    'todos:0+33 vale:33+22 todos:55+3 vale:58+2 todos:60+9 fuera:69+73 todos:142+4 falta:146+31 todos:177+27 todos:208+1',
    '19:falta>146 33:no-vale>191 69:no-fuera>208 146:siempre>fin 191:vale>33 203:fuera>69 204:siempre>fin 209:siempre>fin',
  ],
  '99-0-0': [
    'fuera:a0+32 todos:a32+8 falta:a40+3 vale:a43+23 todos:0+18 falta:18+22 todos:40+4 falta:44+4 todos:48+51',
    'a40:siempre>69 a66:siempre>57 18:no-falta>72 57:vale>89 69:fuera>a0 72:siempre>fin 84:vale>94 89:siempre>57 94:siempre>a40 99:siempre>a43',
  ],
  '99-0-1': [
    'falta:a0+3 vale:a3+23 todos:0+18 falta:18+22 todos:40+4 falta:44+4 todos:48+37 fuera:88+74 todos:162+15',
    'a26:siempre>57 18:no-falta>68 57:vale>167 65:fuera>88 68:siempre>fin 80:vale>172 85:siempre>57 167:siempre>65 172:siempre>a0 177:siempre>a3',
  ],
  '99-0-99': [
    'falta:a0+3 vale:a3+23 todos:0+21 falta:21+22 todos:43+4 falta:47+4 todos:51+15 fuera:66+74 todos:140+31',
    'a26:siempre>58 21:no-falta>146 58:vale>161 66:no-fuera>143 146:siempre>fin 156:vale>166 161:siempre>58 166:siempre>a0 171:siempre>a3',
  ],
  '99-1-0': [
    'fuera:a0+32 todos:a32+8 todos:0+18 falta:18+22 todos:40+4 falta:44+4 todos:48+48 vale:96+26',
    'a40:siempre>67 18:no-falta>70 55:vale>96 67:fuera>a0 70:siempre>fin 83:no-vale>55 122:siempre>55',
  ],
  '99-1-1': [
    'todos:0+22 falta:22+26 todos:48+22 fuera:80+74 todos:154+22 vale:176+29',
    '22:no-falta>158 61:vale>176 69:fuera>80 70:siempre>fin 158:siempre>fin 173:no-vale>61 205:siempre>61',
  ],
  '99-1-99': [
    'todos:0+19 falta:19+23 todos:42+3 falta:45+5 todos:50+15 fuera:65+73 todos:138+22 vale:160+29',
    '19:no-falta>142 57:vale>160 65:no-fuera>141 142:siempre>fin 154:no-vale>57 189:siempre>57',
  ],
  '99-99-0': [
    'fuera:a0+39 todos:0+19 falta:19+23 todos:42+3 falta:45+5 todos:50+7 vale:57+24 todos:81+41',
    'a39:siempre>89 19:no-falta>92 57:no-vale>104 89:fuera>117 92:siempre>fin 104:vale>57 112:no-fuera>89 117:siempre>a0 122:siempre>a0',
  ],
  '99-99-1': [
    'todos:0+18 falta:18+22 todos:40+4 falta:44+4 todos:48+7 vale:55+24 todos:79+33 fuera:112+77 todos:189+2',
    '18:no-falta>90 55:no-vale>103 87:fuera>112 90:siempre>fin 103:vale>55 111:no-fuera>87 191:siempre>87',
  ],
  '99-99-99': [
    'todos:0+23 falta:23+23 todos:46+3 falta:49+5 todos:54+7 vale:61+22 todos:83+3 vale:86+2 todos:88+5 fuera:93+73 todos:166+25 todos:192+1',
    '23:no-falta>170 61:no-vale>182 93:no-fuera>192 170:siempre>fin 182:vale>61 190:fuera>93 191:siempre>fin 193:siempre>fin',
  ],
};
