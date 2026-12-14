/* ================= Datos (en este dispositivo) ================= */
const KEY = 'rumbo_v1';
let DB;
/* Lista de precios CT Punta Arenas · noviembre 2026: [código, descripción, x display, precio unit. IVA incl., categoría, familia, descontinuado] */
const LP_CT = [["102200110","Caracol Chico Don Vittorio 250G",1,397,"Alicorp","Fideos Don Vittorio",0],["102200111","Codo Chico Don Vittorio 250G",1,397,"Alicorp","Fideos Don Vittorio",0],["102200112","Corbata Chico Don Vittorio 250G",1,427,"Alicorp","Fideos Don Vittorio",0],["102200100","GALLETA ZOOLOGICO 500GR 10PQT",1,1821,"Alicorp","Galletas",0],["102200092","ALACENA HUANCAÍNA 24x85G",1,949,"Alicorp","Salsas y Aderezos",0],["102200091","CREMA DE ROCOTO UCHUCUTA ALACENA 24x85g",1,949,"Alicorp","Salsas y Aderezos",0],["102200090","CREMA DE AJI TARI ALACENA 24x85g",1,949,"Alicorp","Salsas y Aderezos",0],["102200093","MAYONESA ALACENA 24 x95g",1,633,"Alicorp","Salsas y Aderezos",0],["209100000","Gomitas De Bloques Amos 100 G",1,778,"Amos","Gomitas",0],["209100250","PEELERZ MANGO 80G",1,1181,"Amos","Gomitas",0],["209100241","PEELERZ BANANA 40G",1,570,"Amos","Gomitas",1],["209100252","PEELERZ DURAZNO 80G",1,1181,"Amos","Gomitas",0],["209100240","PEELERZ MANGO 40G",1,570,"Amos","Gomitas",1],["209100251","PEELERZ NARANJA 80G",1,1296,"Amos","Gomitas",0],["209100266","PEELERZ MANZANA VERDE 80G",1,765,"Amos","Gomitas",0],["209100267","PEELERZ UVA 80G",1,1296,"Amos","Gomitas",0],["209100268","PEELERZ PIÑA 80G",1,765,"Amos","Gomitas",0],["209100305","PEELERZ FRUTILLA 80G",1,1295,"Amos","Gomitas",0],["209100313","PEELERZ MANZANA VERDE 35 g -Tiras",1,577,"Amos","Gomitas",0],["209100314","PEELERZ NARANJA 35 g -Tiras",1,577,"Amos","Gomitas",0],["209100316","PEELERZ PIÑA 35 g - Tiras",1,577,"Amos","Gomitas",0],["209100319","PEELERZ DURANZO 35 g - Tiras",1,577,"Amos","Gomitas",0],["209100317","PEELERZ MANGO 35 g - Tiras",1,577,"Amos","Gomitas",0],["105100223","Roll C6x15x34 g - Bauducco",1,410,"Bauducco","Colación",0],["105100226","Big Cookie C10X15X30 g - Bauducco",1,384,"Bauducco","Cookies",0],["105100228","CHOCOBISCUIT BLANCO 24X80 g - NETFLIX",1,1164,"Bauducco","Cookies",0],["105100227","CHOCO BROWNIE 12X80 g – NETFLIX",1,1304,"Bauducco","Cookies",0],["105100200","Oblea Chocolate Avellana Bauducco 140 G",1,774,"Bauducco","Obleas",0],["105100220","Oblea Chocolate Bauducco 140 G",1,774,"Bauducco","Obleas",0],["105100300","Oblea Frutilla Bauducco 140 G",1,736,"Bauducco","Obleas",0],["105100240","Oblea Vainilla Bauducco 140 G",1,774,"Bauducco","Obleas",0],["105100182","PAN INTEGRAL BAUDUCCO 390 g",1,769,"Bauducco","Pan",0],["105100181","PAN TRADICIONAL BAUDUCCO 390 g",1,769,"Bauducco","Pan",0],["105100225","Mini Budín Chocolate C9xD16x40 g - Bauducco",1,346,"Bauducco","Queques",0],["105100224","Mini Budín Gotas de chocolate C9xD16x40 g - Bauducco",1,346,"Bauducco","Queques",0],["104000082","Cereal Chocolate Mini Pillows 350G",1,3654,"CAO","Cereales",0],["104000182","CEREAL PILLOWS DUBAI 12X350G",1,3650,"CAO","Cereales",0],["104000190","CEREAL PILLOWS CHOCOLATE BLANCO 350G",1,3654,"CAO","Cereales",0],["104000019","Cola Cao Instantaneo Bolsa 180 G Rrp",1,1399,"CAO","Cola Cao",0],["201350000","Cacao Amargo 150G [Bolsa Nuevo]",1,3190,"Copacabana","Cacao",0],["201350001","Cacao Dulce 200G [Bolsa]",1,1616,"Copacabana","Cacao",0],["201300004","Cafe Entero Copacabana Robusta 250 G",1,4515,"Copacabana","Café",0],["201300000","Cafe Molido Copacabana Robusta 250 G",1,4515,"Copacabana","Café",0],["201300002","Cafe Molido Descaf Copacabana Robusta 250g",1,5502,"Copacabana","Café",0],["201200069","Aceituna Azapa Dj 12X200G",1,2126,"Don Juan","Aceitunas",0],["201200070","Aceituna Huasco Dj 12X200G",1,1668,"Don Juan","Aceitunas",0],["201200071","Aceituna Sevillana Dj 12X200G",1,2410,"Don Juan","Aceitunas",0],["201200063","Chucrut Don Juan 12X180G",1,845,"Don Juan","Aceitunas",0],["201220840","Aji Crema Don Juan 18 Uds. 100 G",1,346,"Don Juan","Ají",0],["201200010","Aji En Crema Don Juan 900 G Rrp.",1,1798,"Don Juan","Ají",0],["201220930","Aji En Crema Pet Don Juan 240 G",1,1182,"Don Juan","Ají",0],["201221380","Aji Merken Pet Don Juan 240 G",1,1232,"Don Juan","Ají",0],["201221360","Aji Pebre Pet Don Juan 240 G",1,1211,"Don Juan","Ají",0],["201200062","Americana Don Juan 12X180G",1,856,"Don Juan","Encurtidos",0],["201200065","Pepino Dill Extra Dj 12X180G",1,1587,"Don Juan","Encurtidos",0],["201200066","Pepino Extra Dj 12X180G",1,1239,"Don Juan","Encurtidos",0],["201200064","Pickle Surtido Dj 12X180G",1,1193,"Don Juan","Encurtidos",0],["201200154","Chucrut Morado Don Juan 6x180g",1,966,"Don Juan","Encurtidos",0],["201230470","Jugo De Limón Don Juan 250 Cc",1,535,"Don Juan","Jugo de Limón",0],["201230120","Sucedaneo Jugo Limon 500 Ml",1,762,"Don Juan","Jugo de Limón",0],["201221740","Ketchup Don Juan 18 Uds. 100 G",18,453,"Don Juan","Ketchup",0],["201200012","Ketchup Don Juan 900 G Rrp.",1,2324,"Don Juan","Ketchup",0],["201221830","Ketchup Don Juan Pet 240 G",1,1201,"Don Juan","Ketchup",0],["201221670","Ketchup Doypack Don Juan 800 G",1,2316,"Don Juan","Ketchup",0],["235001940","Mayonesa Clásica 4X18X100 G 21%",18,392,"Don Juan","Mayonesa",0],["201200072","Mayonesa Pet 210G Don Juan",1,1272,"Don Juan","Mayonesa",0],["201222380","Mostaza Don Juan 18 Uds. 100 G",18,365,"Don Juan","Mostaza",0],["201200014","Mostaza Don Juan 900 G Rrp",1,1444,"Don Juan","Mostaza",0],["201222770","Mostaza Pet Don Juan 240 G",1,1232,"Don Juan","Mostaza",0],["201221990","Salsa Ajo Don Juan 18 Uds. 100 G",1,634,"Don Juan","Salsas y Aderezos",0],["201222010","Salsa Queso Don Juan 18 Uds. 100 G",1,603,"Don Juan","Salsas y Aderezos",0],["201200161","SALSA DE SOYA DON JUAN 12X500 ML",1,1450,"Don Juan","Salsas y Aderezos",0],["201200164","SALSA DE SOYA DON JUAN 15X250 ML",1,731,"Don Juan","Salsas y Aderezos",0],["201200173","Aceto Balsámico Don Juan 12x500ml",1,1931,"Don Juan","Salsas y Aderezos",0],["201222860","Salsa Tartara Pet Don Juan 210 G",1,1344,"Don Juan","Tartara",0],["201230620","Vinagre Blanco Don Juan 500 Ml",1,854,"Don Juan","Vinagres",0],["201200132","VINAGRE INCOLORO 500ML",1,807,"Don Juan","Vinagres",0],["201230680","Vinagre Manzana Don Juan 500 Ml",1,1612,"Don Juan","Vinagres",0],["201230210","Vinagre Vino Tinto Don Juan 500 Ml",1,814,"Don Juan","Vinagres",0],["101310210","Cacao Amargo Edra 365X150 Gr",1,2699,"Edra","Cacao",0],["101310023","Ajo En Polvo Edra 15 G Rrp (Caja 50)",1,168,"Edra","Condimentos",0],["101310039","Aliño Completo Edra 15 G Rrp",1,238,"Edra","Condimentos",0],["101310037","Bicarbonato Edra 30 G Rrp",1,132,"Edra","Condimentos",0],["101310045","Canela Entera Edra 15 G Rrp",1,757,"Edra","Condimentos",0],["101310006","Canela Molida Edra 15 G Rrp",1,454,"Edra","Condimentos",0],["101310033","Comino Molido Edra 15 G Rrp",1,401,"Edra","Condimentos",0],["101310024","Merken Edra 15 G Rrp",1,287,"Edra","Condimentos",0],["101310069","Oregano Entero Edra 15 Uds 50G Rrp",1,734,"Edra","Condimentos",0],["101310028","Oregano Entero Edra 20G Rrp",1,356,"Edra","Condimentos",0],["101310030","Pimenton Edra Estuche 100 G",1,1091,"Edra","Condimentos",0],["101310012","Pimienta Negra Molida Edra 15G Rrp",1,454,"Edra","Condimentos",0],["101310170","Coco Rallado Edra 100 G",1,930,"Edra","Fiesta",0],["101200050","Salsa De Soya Edra 155 Cc",1,1645,"Edra","Salsas y Aderezos",0],["101500001","Atun Aceite Esmeralda 160 G",1,729,"Esmeralda","Atún Tradicional",0],["101500000","Atun Agua Esmeralda 160 G Importado",1,729,"Esmeralda","Atún Tradicional",0],["101500250","Champiñon Entero Esmeralda 400 G",1,1824,"Esmeralda","Champiñones",0],["101500300","Champiñon Laminado Esmeralda 400 G",1,1662,"Esmeralda","Champiñones",0],["101510500","Choclitos Cocktail Esmeralda 425 G",1,2256,"Esmeralda","Choclitos",0],["101500080","CHOCLO DESGRANADO 410G",1,1495,"Esmeralda","Choclitos",0],["101500042","Duraznos En Cubitos Esmeralda 425 G",1,1295,"Esmeralda","Duraznos",0],["101500041","Duraznos En Mitades Esmeralda 425 G",1,1295,"Esmeralda","Duraznos",0],["101500056","MANGO EN CONSERVA ESMERALDA 425g",1,2374,"Esmeralda","Frutas en Conserva",0],["101500026","Frutillas Esmeralda 410 G",1,1433,"Esmeralda","Frutillas",0],["101520120","Palmitos Esmeralda 400 G",1,2538,"Esmeralda","Palmitos",0],["101520200","Palmitos Rodajas Esmeralda 400 G",1,1889,"Esmeralda","Palmitos",0],["101530450","Piña En Rodajas Esmeralda 567 G",1,1767,"Esmeralda","Piñas",0],["101530500","Piña En Rodajas Esmeralda 822 G",1,2910,"Esmeralda","Piñas",0],["101530700","Piña En Trocitos Esmeralda 565 G",1,1486,"Esmeralda","Piñas",0],["102300520","Kinder Chocolate Maxi",10,633,"Ferrero","Chocolates",0],["102310340","Rocher Corazon T-8 100 G.",1,8248,"Ferrero","Chocolates",0],["102310250","Rocher T-3 37,5 G",1,1703,"Ferrero","Chocolates",0],["102310320","Rocher T-8 10 Uds 100 G",1,5464,"Ferrero","Chocolates",0],["102300154","KINDER BUENO T2X15 D15",1,1355,"Ferrero","Kinder",0],["102310110","Nutella & Go 52 G",1,1398,"Ferrero","Nutella",0],["102300001","Nutella 140G",1,3147,"Ferrero","Nutella",0],["102300093","Nutella B Ready T1X10X4",1,786,"Ferrero","Nutella",0],["102300230","Tic Tac Diversion Frutas 12 Uds. 16 G",12,498,"Ferrero","Tic - Tac",0],["102320050","Tic Tac Menta 16 G",12,498,"Ferrero","Tic - Tac",0],["102320100","Tic Tac Naranja 16 G",12,498,"Ferrero","Tic - Tac",0],["102300171","TIC TAC FRUTILLAS Y CREMA C288 x D12 x 16g",12,498,"Ferrero","Tic - Tac",0],["101800141","BARRA CHOCOLATE BLANCO 4X18X82GR",1,1557,"Hershey's","Hershey´s",0],["101800146","Barra Chocolate Cookies And Cream 4X18X7",1,1557,"Hershey's","Hershey´s",0],["101800144","Barra Chocolate Leche 4X18X82Gr",1,1557,"Hershey's","Hershey´s",0],["101800194","BARRA EXTRA CREMOSO 82g br",1,1557,"Hershey's","Hershey´s",0],["101800172","NUGGETS 893G HERSHEY'S",1,23197,"Hershey's","Hershey´s",0],["101800213","BARRA CHOCOLATE COOKIES AND CREAM 77g",1,1557,"Hershey's","Hershey´s",0],["101800214","BARRA CHOCOLATE LECHE 82G",1,1557,"Hershey's","Hershey´s",0],["101800216","BARRA SPECIAL DARK AIR 60% CACAO 85G",1,2243,"Hershey's","Hershey´s",0],["101800180","BARRA CHOCOLATE ALMENDRAS XL",1,3495,"Hershey's","Hershey´s",0],["101820121","Barra Nutrageous Reese´S 18 Uds. 47 G",1,1147,"Hershey's","Reese's",0],["101800040","Mini Reese´S 297 G",1,5793,"Hershey's","Reese's",0],["101310300","PAPAS INFERNO SPICY CHEDDAR 14X180g",1,1692,"Inferno","Papas Fritas",0],["108000193","Zucaritas 450 G (nuevo - 18 und. X caja)",1,3620,"Kellogg's","Cereales",0],["108000231","Zucaritas 90gx54",1,769,"Kellogg's","Cereales",0],["108000236","Choco Krispi 90gx54",1,769,"Kellogg's","Cereales",0],["108000252","Froot Loops Tutti Frutilla 220gx24",1,2873,"Kellogg's","Cereales",0],["108000241","ZUCARITAS 350G X 18UN",1,3292,"Kellogg's","Cereales",0],["201222236","MayonesaDeli Kraft 24x 200g",1,1027,"Kraft","Mayonesa",0],["201222230","MayonesaDeli Kraft 4x 18x 90g",1,673,"Kraft","Mayonesa",0],["101310400","Kraft Mayo 15z (394gr)",1,3586,"Kraft","Mayonesa",0],["201700513","CRUNCHIS MANÍ 9X200G",1,1427,"Marco Polo 1","Extruídos",0],["201700518","CRUNCHIS TUBOS 9X200G",1,1668,"Marco Polo 1","Extruídos",0],["201700671","Aritos Cola Cao 9x200g",1,1461,"Marco Polo 1","Extruídos",0],["201700516","CRUNCHIS SUFLES PAPA 9X200G",1,1585,"Marco Polo 1","Extruídos",0],["201700800","Mellows 200G x9",1,1668,"Marco Polo 1","Extruídos",0],["201700517","CRUNCHIS SUFLES QUESO 9X200G",1,1585,"Marco Polo 1","Extruídos",0],["201700051","Mani Con Miel Marco Polo 150 G Rrp",1,1302,"Marco Polo 1","Nuts",0],["201700054","Mani Con Pasas Marco Polo 180 G Rrp",1,1437,"Marco Polo 1","Nuts",0],["201112230","Mani Confitado Marco Polo 80 G",1,788,"Marco Polo 1","Nuts",0],["201700260","Maní Japonés Marco Polo 16X100G Rrp",1,864,"Marco Polo 1","Nuts",0],["201700459","MANI SALADO MARCO POLO 150g",1,1031,"Marco Polo 1","Nuts",0],["201700460","MANI SIN SAL MARCO POLO 150g",1,1031,"Marco Polo 1","Nuts",0],["201700496","PAPA FRITA CORTE AMERICANO 10x350G",1,2965,"Marco Polo 1","Papas Fritas",0],["201700509","PAPAS FRITAS BBQ 180G",1,1854,"Marco Polo 1","Papas Fritas",0],["201700594","Papas Fritas C/A Kétchup 180g Co Branding Kraft",1,1852,"Marco Polo 1","Papas Fritas",0],["201700555","Papas Fritas C/A Mostaza 180g Co Branding Kraft",1,1853,"Marco Polo 1","Papas Fritas",0],["201700506","PAPAS FRITAS C/A 13X200G",1,1657,"Marco Polo 1","Papas Fritas",0],["201700511","PAPAS FRITAS CREMA & CIBULETTE 180G",1,1855,"Marco Polo 1","Papas Fritas",0],["201700508","PAPAS FRITAS JAMON SERRANO 180G",1,1862,"Marco Polo 1","Papas Fritas",0],["201700238","Pf Rusticas Merken Marco Polo 185 G (12 X Caja)",1,2464,"Marco Polo 1","Papas Fritas",0],["201700590","Rústicas Mix Vegetales 150g",1,2213,"Marco Polo 1","Papas Fritas",0],["201700222","Terra Vegetales Rústicos 180G Dp",1,2895,"Marco Polo 1","Papas Fritas",0],["201700510","PAPAS FRITAS LIMON 180G",1,1854,"Marco Polo 1","Papas Fritas",0],["201700505","PAPAS FRITAS CASERAS 13X200G",1,1657,"Marco Polo 1","Papas Fritas",0],["201700733","Rústicas Queso Orégano 14x185g",1,2747,"Marco Polo 1","Papas Fritas",1],["201700734","Rústicas Sal de Mar 14x185g",1,2555,"Marco Polo 1","Papas Fritas",0],["201700732","Rústicas Merkén 14x185g",1,2555,"Marco Polo 1","Papas Fritas",0],["201700736","Rústicas Aceto Sal de Mar 14x185g",1,2555,"Marco Polo 1","Papas Fritas",0],["201700777","Papas Fritas Caseras 300g",1,2598,"Marco Polo 1","Papas Fritas",0],["201700778","Papas Fritas C/A 300g",1,2598,"Marco Polo 1","Papas Fritas",0],["201700420","Pop Corn Cookies & Cream 14X250G",1,1761,"Marco Polo 1","Popcorn",0],["201700673","Pop Corn Salted Caramel 14x250g",1,1745,"Marco Polo 1","Popcorn",0],["201700295","Pop Corn Caramelo Marco Polo 14x250 G",1,1622,"Marco Polo 1","Popcorn",0],["201700457","RAMITAS QUESO 230g",1,1386,"Marco Polo 1","Ramitas",0],["201700361","Snack Mix Marco Polo 290G",1,2354,"Marco Polo 1","Snack Mix",0],["201700291","SNACK MIX MARCO POLO 15x130g",1,898,"Marco Polo 1","Snack Mix",0],["201700694","SNACK MIX 18 x 130g",1,898,"Marco Polo 1","Snack Mix",0],["201700753","Snack Mix 220g (Caja 16)",1,1724,"Marco Polo 1","Snack Mix",0],["201700458","RAMITAS SAL 230g",1,1386,"Marco Polo 1","Ramitas",0],["201700771","Tortillas Mini Kraks Sal de Mar 140g",1,1167,"Marco Polo 1","Tortilla Chips",0],["201112400","Pistachos Salados Alum, 25X80G",1,2824,"Marco Polo 1","Tree Nuts",0],["201700392","Terra Pasas Morenas 80G",1,650,"Marco Polo 1","Tree Nuts",0],["201700391","Terra Pasas Rubias 80G",1,875,"Marco Polo 1","Tree Nuts",0],["201700638","Pistachos 150g x14",1,3921,"Marco Polo 1","Tree Nuts",0],["201700597","Pasas Morenas 150gx18",1,874,"Marco Polo 1","Tree Nuts",0],["201700598","Pasas Rubias 150gx18",1,1114,"Marco Polo 1","Tree Nuts",0],["101920030","Chupa Chups Extreme Belts 6X18X57 G",1,759,"Perfetti Van Melle","Mentos-Candies",0],["101920141","Mentos Fanta 29,04 Grs",14,415,"Perfetti Van Melle","Mentos-Candies",1],["101920040","Chupa Chups Xtremes Bites 9X12X57 G",1,759,"Perfetti Van Melle","Mentos-Candies",0],["101920035","Mentos Rollo Fruta 16G (Nuevo Codigo)",14,415,"Perfetti Van Melle","Mentos-Candies",0],["101920034","Mentos Rollo Menta 16G (Nuevo Codigo)",14,415,"Perfetti Van Melle","Mentos-Candies",0],["101920032","Mentos Rollo Tuttti Fruti 16 G (Nuevo Codigo)",14,415,"Perfetti Van Melle","Mentos-Candies",0],["101920183","MENTOS MONOPIEZA SABOR MENTA C12X105,6 g",1,2300,"Perfetti Van Melle","Mentos-Candies",0],["101920197","CLEARBREATH PEPERMINT AZUL 150P",1,3075,"Perfetti Van Melle","Mentos-Candies",0],["101920201","CHEW BAR CEREZA 15,6g",1,246,"Perfetti Van Melle","Mentos-Candies",0],["101920199","CHEW BAR MORA AZUL 15,6g",1,246,"Perfetti Van Melle","Mentos-Candies",0],["101920202","CHEW BAR WATERMELON 15,6g",1,246,"Perfetti Van Melle","Mentos-Candies",0],["101920217","CHUPA CHUPS SOUR BITES 80G",1,764,"Perfetti Van Melle","Mentos-Candies",0],["101920196","MENTOS KISS FRESA 150P",1,3075,"Perfetti Van Melle","Mentos-Candies",0],["101920100","Chicle Pb Frutas Mentos 10 Uds 30G",1,1072,"Perfetti Van Melle","Mentos-Chicles",0],["101920133","Chicle Pb Menta Azul 10 Uds Mentos 30 G",1,1072,"Perfetti Van Melle","Mentos-Chicles",0],["101920203","MENTOS CHICLE NANO MENTA VERDE 20G 12 D10",1,760,"Perfetti Van Melle","Mentos-Chicles",0],["101920198","MENTOS CHICLE NANO MENTA AZUL 20G 12 D10",1,760,"Perfetti Van Melle","Mentos-Chicles",0],["101920211","MENTOS CHICLE TRUMBULL MENTA AZUL 56g",1,1921,"Perfetti Van Melle","Mentos-Chicles",0],["101920212","MENTOS CHICLE TRUMBULL MENTA VERDE 56g.",1,1921,"Perfetti Van Melle","Mentos-Chicles",0],["101920213","MENTOS CHICLE TRUMBULL FRUTAS ROJO 56g",1,1921,"Perfetti Van Melle","Mentos-Chicles",0],["101920134","Chicle Pb Menta Verde Mentos 10 Uds 30G",1,1072,"Perfetti Van Melle","Mentos-Chicles",0],["102400071","Pringles Cebolla 109G (Caja 18)",1,1927,"Pringles","Papas Horneadas",0],["102400070","Pringles Original 104G (Caja 18)",1,1927,"Pringles","Papas Horneadas",0],["102400072","Pringles Queso 109G (Caja 18)",1,1927,"Pringles","Papas Horneadas",0],["101710150","TE CLUB MANZANILLA 20 BLS",1,790,"Te","Club",0],["101710083","Té Club Classic Sustentable 40 BLS",1,775,"Te","Club",0],["101710160","TE CLUB CLASSIC 80 BLS SE",1,2646,"Te","Club",0],["101710183","TÉ CLUB MENTA 20BLS",1,831,"Te","Club",0],["101710171","TE CLUB CLASSIC - 20BLS SE",1,896,"Te","Club",0],["101710181","TE CLUB PREMIUM 50X20BLS",1,1214,"Te","Club",0],["101710140","EMBLEM CEYLAN IMP 20 BLS",1,807,"Te","Emblem",0],["102100020","Atun Aceite Van Camps 142G",1,1559,"Van Camp's","Atún Tradicional",0],["102100021","Atun Agua Van Camps 142G",1,1559,"Van Camp's","Atún Tradicional",0],["102140410","Atun Aceite Van Camps 160 G Imp",1,1472,"Van Camp's","Atún Tradicional",0],["102140420","Atun Agua Van Camps 160 G Imp",1,1472,"Van Camp's","Atún Tradicional",0]];
const skuClave = s => String(s??'').trim().toUpperCase().replace(/\.0+$/,'').replace(/(UN|D\d+)$/,'').replace(/^0+/,'');
const LP_MAP = new Map(LP_CT.map(r=>[skuClave(r[0]), r]));
const prodsLista = () => LP_CT.filter(r=>!r[6]).map(r=>{ const p = {sku:r[0],desc:r[1],disp:r[2],precio:r[3],cat:r[4],fam:r[5]}; aplicaCaja(p); return p; }).sort((a,b)=>a.desc.localeCompare(b.desc,'es'));
// Productos de ejemplo de versiones anteriores (se quitan al actualizar)
const DEMO_PROD = {'10045':'Galleta soda 140 g','10046':'Galleta vino 160 g','20310':'Wafer chocolate 100 g','20311':'Wafer frutilla 100 g','30120':'Bebida cola 1,5 L','30121':'Bebida naranja 1,5 L'};
// Solo para las pruebas automáticas: datos de ejemplo antiguos
const DEMO_PRUEBAS = (()=>{ try { return localStorage.getItem('rumbo_pruebas')==='1'; } catch(e){ return false; } })();
function ejemplo(){
  const d = hoyDia(), otro = d === 1 ? 3 : 1;
  const P = DEMO_PRUEBAS ? [['10045',24,390],['10046',20,450],['20310',30,320],['20311',30,320],['30120',6,1490],['30121',6,1390]].map(([sku,disp,precio])=>({sku,desc:DEMO_PROD[sku],disp,precio})) : prodsLista();
  const S = DEMO_PRUEBAS ? ['10045','30120','20310','10046'] : ['101410060','102100020','201221740','101900010'].map(k=>P.find(p=>p.sku===k)?.sku).filter(Boolean);
  while (S.length<4) S.push(P[S.length*7].sku);
  const conPin = o => { o.salt = uid(); o.pinHash = hashPin(o.salt, o.rol==='admin' ? '1234' : o.ruta); return o; };
  const V = [1,2,3].map(n=>conPin({id:'v'+n,nombre:'Vendedor Ejemplo '+n,usuario:['C88','C89','C90'][n-1],rol:'vendedor',rut:'',fono:'',correo:'',ruta:['C88','C89','C90'][n-1],meta:600000,permisos:{pedidos:true,cobrar:true,stock:true,descuentos:false},activo:true}));
  V.unshift(conPin({id:'adm',nombre:'Administrador Ejemplo',usuario:'admin',rol:'admin',rut:'',fono:'',correo:'',ruta:'C89',meta:0,permisos:{pedidos:true,cobrar:true,stock:true,descuentos:true},activo:true}));
  const C = [
    ['1001','Almacén Doña Rosa','C89',[d],0],['1002','Minimarket Las Lengas','C89',[d,otro],7],['1003','Panadería San Miguel','C89',[d],0],
    ['1004','Kiosco El Faro','C89',[d],7],['1005','Botillería Austral','C89',[otro],0],['2001','Botillería Cabo de Hornos','C88',[d],0],
    ['3001','Almacén Río Seco','C90',[d],7]
  ].map((c,i)=>({id:'c'+(i+1),codigo:c[0],nombre:c[1],rut:'',dir:'',ruta:c[2],dias:c[3],credito:c[4],comuna:['Punta Arenas','Punta Arenas','Punta Arenas','Porvenir','Puerto Natales','Puerto Williams','Punta Arenas'][i],fono:['+56 9 8123 4567','+56 61 222 3344','','+56 9 7788 1122','','',''][i],giro:''}));
  const L = (sku,cant) => { const p = P.find(x=>x.sku===sku); return {sku,desc:p.desc,cant,modo:'display',disp:p.disp,precio:p.precio}; };
  const ahora = new Date().toISOString();
  const ped = (id,vid,cid,items,pago) => { const t = totales(items); return {id,fecha:ahora,vendedorId:vid,clienteId:cid,items,neto:t.neto,iva:t.iva,total:t.total,pago,doc:'factura',pagado:pago!=='credito'}; };
  const pedidos = [ped('e1','v2','c1',[L(S[0],2),L(S[1],4)],'efectivo'), ped('e2','v2','c2',[L(S[2],1),L(S[3],1)],'credito'), ped('e3','v1','c6',[L(S[1],6),L(S[0],4)],'transferencia')];
  const visitas = {}; visitas[hoy()] = {c1:{estado:'venta',hora:ahora}, c2:{estado:'venta',hora:ahora}, c3:{estado:'nocompra',motivo:'Local cerrado',hora:ahora}, c6:{estado:'venta',hora:ahora}};
  const ayer = new Date(Date.now()-86400000).toISOString();
  const abast = [{id:'a1',fecha:ayer,envio:ayer,vendedorId:'v2',estado:'recibido',lineas:[{sku:S[0],desc:P.find(p=>p.sku===S[0]).desc,cant:10},{sku:S[1],desc:P.find(p=>p.sku===S[1]).desc,cant:20}],recibido:{[S[0]]:10,[S[1]]:16},faltantesUsados:false}];
  return {v:2,rutas:['C88','C89','C90'],vendedores:V,clientes:C,productos:P,pedidos,visitas,jornadas:[],abast,ck:{config:null,historial:[],cola:[]},actual:'v2',ejemplo:true,
    stock:Object.fromEntries(V.map(v=>[v.id, Object.fromEntries(P.map(p=>[p.sku,{fisico:15*p.disp,transito:0}]))])), movStock:[],
    caja:[{id:'k1',fecha:ahora,vendedorId:'v2',tipo:'gasto',cat:'Estacionamiento',monto:2000,numero:'',nota:'',destinoId:'',fotoId:null},{id:'k2',fecha:ahora,vendedorId:'v2',tipo:'unired',cat:'',monto:10000,numero:'UN-884213',nota:'',destinoId:'',fotoId:null}],
    empresa:{razon:'Distribuidora Ejemplo SpA',rut:'76.000.000-0',giro:'Distribución de alimentos y bebidas',dir:'Av. Ejemplo 123',comuna:'Punta Arenas',fono:''}};
}
let migroProd = false;
function migrar(x){
  const base = {v:2,rutas:[],vendedores:[],clientes:[],productos:[],pedidos:[],visitas:{},jornadas:[],abast:[],caja:[],stock:{},movStock:[],ck:{config:null,historial:[],cola:[]},actual:'',ejemplo:false};
  x = Object.assign(base, x||{});
  x.ck = Object.assign({config:null,historial:[],cola:[]}, x.ck||{});
  if (!Array.isArray(x.caja)) x.caja = [];
  if (!x.stock || typeof x.stock!=='object') x.stock = {};
  if (!Array.isArray(x.movStock)) x.movStock = [];
  if (!Array.isArray(x.traspasos)) x.traspasos = [];
  if (!Array.isArray(x.mermas)) x.mermas = []; if (!Array.isArray(x.conteos)) x.conteos = [];
  // Pedidos a la central enviados antes de esta versión: pasan a «en tránsito» (no al stock disponible)
  x.abast.forEach(a=>{ if (a.estado==='enviado' && !a.stockReg){ a.lineas.forEach(l=>{ const p = (x.productos||[]).find(q=>q.sku===l.sku); l.disp = l.disp || p?.disp || 1; const v = x.stock[a.vendedorId] || (x.stock[a.vendedorId]={}); const s = v[l.sku] || (v[l.sku]={fisico:0,transito:0}); s.transito += l.cant*l.disp; }); a.stockReg = true; } });
  x.clientes.forEach(c=>{ if (!Array.isArray(c.dias)) c.dias = []; if (c.codigo==null) c.codigo=''; });
  x.empresa = Object.assign({razon:'',rut:'',giro:'',dir:'',comuna:'',fono:''}, x.empresa||{});
  x.impresora = Object.assign({protocolo:'cpcl',ancho:80,acuse:true}, x.impresora||{});
  if (typeof x.seq!=='number') x.seq = 0;
  x.pedidos.slice().sort((a,b)=>a.fecha.localeCompare(b.fecha)).forEach(p=>{ if (!p.nro){ x.seq++; p.nro = x.seq; } });
  x.clientes.forEach(c=>{ if (c.giro==null) c.giro=''; c.comuna = comunaStd(c.comuna); if (c.fono==null) c.fono=''; });
  x.vendedores.forEach(v=>{ if (!v.rol) v.rol='vendedor'; if (!v.usuario) v.usuario = slugUsuario(v.nombre); });
  // Vendedores sin contraseña: entran con el código de su ruta como usuario y contraseña (ej. C89 / C89)
  x.vendedores.forEach(v=>{ if (!v.pinHash && v.rol!=='admin' && v.ruta){
    const libre = !x.vendedores.some(o=>o!==v && norm(o.usuario)===norm(v.ruta));
    if (libre) v.usuario = v.ruta; v.salt = uid(); v.pinHash = hashPin(v.salt, v.ruta); } });
  // Quitar productos de ejemplo y completar categoría/familia desde la lista de precios real
  const demo = DEMO_PRUEBAS ? [] : x.productos.filter(p=>DEMO_PROD[p.sku]===p.desc);
  if (demo.length){ migroProd = true; x.productos = x.productos.filter(p=>DEMO_PROD[p.sku]!==p.desc); Object.values(x.stock).forEach(st=>demo.forEach(p=>{ delete st[p.sku]; })); if (!x.productos.length) x.productos = prodsLista(); }
  x.productos.forEach(p=>{ const r = LP_MAP.get(skuClave(p.sku)); if (r && (!p.cat || !p.fam)){ migroProd = true; if (!p.cat) p.cat = r[4]; if (!p.fam) p.fam = r[5]; } });
  x.productos.forEach(p=>{ if (aplicaCaja(p)) migroProd = true; });
  // Productos que solo se venden por display (lista entregada por el gestor, 27-11-2026).
  // La primera vez se aplica a todos; después solo a los que no tengan forma de venta definida.
  x.productos.forEach(p=>{ if (SOLO_DISPLAY.has(skuClave(p.sku)) && !p.envManual && (!x.ventaFix1 || !p.venta) && p.venta!=='envase'){ p.venta = 'envase'; migroProd = true; } });
  if (!x.ventaFix1){ x.ventaFix1 = true; migroProd = true; }
  if (!x.ventaFix2){ x.ventaFix2 = true; migroProd = true;
    x.productos.forEach(p=>{ const k = skuClave(p.sku);
      if (FIX_DISP[k] && (Number(p.disp)||1)<=1) p.disp = FIX_DISP[k];
      if (PEELERZ.test(String(p.desc||'').trim())){ p.env = 'tira'; p.disp = 5; p.venta = 'envase'; p.cajaOk = true; } }); }
  if (!x.ventaFix3){ x.ventaFix3 = true;   // Peelerz escrito «Pellerz» no se había detectado: se venden por tira de 5
    x.productos.forEach(p=>{ if (PEELERZ.test(String(p.desc||'').trim()) && !p.envManual && !(p.env==='tira' && Number(p.disp)===5)){ p.env = 'tira'; p.disp = 5; p.venta = 'envase'; p.cajaOk = true; migroProd = true; } }); }
  if (!x.ventaFix4){ x.ventaFix4 = true; migroProd = true;   // lista del 02-12-2026: se aplica una vez a todos los productos
    x.productos.forEach(p=>{ const k = skuClave(p.sku);
      if (PEELERZ.test(String(p.desc||'').trim())){ p.env = 'tira'; p.disp = 5; p.venta = 'envase'; p.cajaOk = true; }
      else if (SOLO_DISPLAY.has(k)){ p.venta = 'envase'; if (FIX_DISP[k] && (Number(p.disp)||1)<=1) p.disp = FIX_DISP[k]; }
      else delete p.venta; }); }
  if (!x.correoFix1){ x.correoFix1 = true;   // correo del cierre ya configurado (script de Gmail de Valdivia); solo si aún no hay uno
    if (!(x.correoCierre && x.correoCierre.url)){ x.correoCierre = {para:'valdivia.anibal@gmail.com', url:'https://script.google.com/macros/s/AKfycbxPalFAj0vq8bwY4ZhtV7PbENrzw2y4YSlJzeEGHSe2JHbidDgRPNkQhjPUlXqXzMh3/exec', clave:'1bcedbaaa7828c551d1f6ab1'}; migroProd = true; } }
  x.v = 2; return x;
}

/* ===== Rumbo 2.0: almacén principal en IndexedDB =====
   - IndexedDB guarda los datos sin el tope de ~5 MB de localStorage.
   - localStorage queda como espejo mientras quepa (si una versión anterior lo lee, sigue funcionando).
   - Al abrir se usa la copia más reciente de las dos (marca _ts).
   - Las escrituras se agrupan: si se guarda muchas veces seguidas, solo se escribe la última. */
const ALMA = (()=>{
  let dbp = null, pend = null, escribiendo = false, ultTam = 0, ok = null;
  function abrir(){ if (dbp) return dbp; dbp = new Promise(res=>{ try { const r = indexedDB.open('rumbo_datos',1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onblocked = () => res(null); } catch(e){ res(null); } }); return dbp; }
  async function leer(k){ const db = await abrir(); if (!db) return null; return new Promise(res=>{ try { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result||null); q.onerror = () => res(null); } catch(e){ res(null); } }); }
  async function escribir(k, v){ const db = await abrir(); if (!db) return false; return new Promise(res=>{ try { const tx = db.transaction('kv','readwrite'); tx.objectStore('kv').put(v,k); tx.oncomplete = () => res(true); tx.onerror = tx.onabort = () => res(false); } catch(e){ res(false); } }); }
  async function vaciar(){ if (escribiendo) return; escribiendo = true; while (pend !== null){ const j = pend; pend = null; const r = await escribir(KEY, j); ok = r; if (!r){ try { localStorage.setItem(KEY, j); } catch(_){ if (!falloGuardado){ falloGuardado = true; regError('No se pudo guardar en IndexedDB ni en localStorage', j.length); try { render(); } catch(_){} } } } } escribiendo = false; }
  function guardar(json){ ultTam = json.length*2; pend = json; try { localStorage.setItem(KEY, json); } catch(_){ try { localStorage.removeItem(KEY); } catch(__){} } vaciar(); return true; }
  addEventListener('pagehide', ()=>{ if (pend !== null) vaciar(); });
  document.addEventListener('visibilitychange', ()=>{ if (document.visibilityState==='hidden' && pend !== null) vaciar(); });
  return {leer, guardar, tam:()=>ultTam, estado:()=>ok, abrir};
})();
let ALMA_INI = null;
async function cargarAlmacen(){ try { ALMA_INI = await ALMA.leer(KEY); } catch(_){ ALMA_INI = null; } }
const tsDe = j => { const m = /"_ts":(\d+)/.exec(j.slice(-80)) || /"_ts":(\d+)/.exec(j); return m ? +m[1] : 0; };
function cargar(){
  try { let s = localStorage.getItem(KEY); if (ALMA_INI && (!s || tsDe(ALMA_INI) >= tsDe(s))) s = ALMA_INI; if (s) { DB = migrar(JSON.parse(s)); if (migroProd){ migroProd = false; guardar(); } return; } } catch(e){}
  DB = migrar(ejemplo());
}
let ultGuardado = null;
/* ===== 2.78: Confiabilidad =====
   1) Si el teléfono no deja guardar (memoria llena), se libera espacio del historial GPS y se avisa con un aviso fijo; la copia automática sigue en otra memoria.
   2) Los errores inesperados se registran (sin datos de clientes) y la pantalla no queda en blanco.
   3) Se pide al teléfono no borrar los datos de la app (almacenamiento protegido).
   4) El respaldo lleva también las fotos de comprobantes. */
const KEY_ERR = 'rumbo_err';
let falloGuardado = false, _errUltToast = 0;
function guardarSeguro(json){
  try { return ALMA.guardar(json); } catch(e){ try { localStorage.setItem(KEY, json); return true; } catch(_){ return false; } }
}
function liberarEspacio(){
  /* lo prescindible primero: puntos de recorrido de días antiguos (se mantienen las visitas) */
  let n = 0; if (DB.trazas){ const lim = new Date(Date.now()-14*864e5).toISOString().slice(0,10);
    Object.keys(DB.trazas).forEach(k=>{ if (k < lim){ delete DB.trazas[k]; n++; } else Object.values(DB.trazas[k]).forEach(L=>{ for (let i=L.length-1;i>=0;i--) if (!L[i][4] && i%3) { L.splice(i,1); } }); }); }
  return n;
}
function regError(msg, extra){
  try { const L = JSON.parse(localStorage.getItem(KEY_ERR)||'[]'); L.push({t:new Date().toISOString(), v:VERSION, vista:(location.hash||'').slice(0,30), msg:String(msg||'').slice(0,300), x:String(extra||'').slice(0,600)}); localStorage.setItem(KEY_ERR, JSON.stringify(L.slice(-30))); } catch(_){}
}
function errores(){ try { return JSON.parse(localStorage.getItem(KEY_ERR)||'[]'); } catch(_){ return []; } }
window.addEventListener('error', e=>{
  if (!e || (e.filename && !/ruta|github\.io|^file:|localhost/.test(e.filename))) return;   /* errores de extensiones del navegador: no son de la app */
  regError(e.message, (e.error && e.error.stack) || (e.filename+':'+e.lineno));
  if (Date.now()-_errUltToast > 30000){ _errUltToast = Date.now(); try { toast('Algo falló en esta pantalla. Tus datos están guardados. Si se repite, avísale al administrador.', 6000); } catch(_){} }
});
window.addEventListener('unhandledrejection', e=>{ const r = e && e.reason; regError(r && r.message || String(r), r && r.stack); });
/* almacenamiento protegido: el teléfono no borra los datos aunque le falte espacio */
let ALM = {persist:null, uso:0, cuota:0};
async function revisarAlmacen(){
  try { if (navigator.storage && navigator.storage.persist){ ALM.persist = await navigator.storage.persisted(); if (!ALM.persist) ALM.persist = await navigator.storage.persist(); } } catch(_){}
  try { if (navigator.storage && navigator.storage.estimate){ const e = await navigator.storage.estimate(); ALM.uso = e.usage||0; ALM.cuota = e.quota||0; } } catch(_){}
}
revisarAlmacen();
const mb = n => numTxt(n/1048576, n<10485760?1:0)+' MB';
function tamLocal(){ const t = ALMA.tam(); if (t) return t; try { return (ALMA_INI || localStorage.getItem(KEY) || '').length*2; } catch(_){ return 0; } }
function idsFotosDB(){ const s = JSON.stringify(DB), out = new Set(); const re = /"\w*[fF]otoId":"([^"]+)"/g; let m; while ((m = re.exec(s))) out.add(m[1]); return [...out]; }
async function fotosComprobantes(){ const o = {}; for (const id of idsFotosDB()){ try { const d = await FOTOS.get(id); if (typeof d==='string' && d.length < 3e6) o[id] = d; } catch(_){} } return o; }
function avisoGuardado(){
  return falloGuardado ? `<div class="alerta" role="alert"><b>El teléfono no tiene espacio para guardar</b><span>Lo último que registraste está en la copia automática, pero descarga un respaldo ahora y libera espacio en el teléfono (fotos o videos).</span><button class="btn primary" type="button" data-a="respaldo-bajar" style="align-self:flex-start">Descargar respaldo ahora</button></div>` : '';
}
function cardSalud(){
  const E = errores(), cop = (copiasLista||[]).find(c=>c.k==='ultima');
  const fila = (t, v, ok) => `<div class="total-line"><span>${t}</span><span class="${ok===false?'bad-t':ok?'ok-t':''}">${v}</span></div>`;
  return `<section class="card" id="salud"><h2>Estado del teléfono</h2>
    ${fila('Guardado de datos', falloGuardado ? 'Sin espacio' : 'Funcionando', !falloGuardado)}
    ${fila('Datos protegidos contra borrado', ALM.persist===true ? 'Sí' : ALM.persist===false ? 'No (instala la app para protegerlos)' : 'Revisando…', ALM.persist)}
    ${fila('Espacio usado por la app', ALM.cuota ? mb(ALM.uso)+' de '+mb(ALM.cuota) : mb(tamLocal()))}
    ${fila('Datos principales (IndexedDB)', mb(tamLocal())+' · sin límite de 5 MB', ALMA.estado()!==false)}
    ${fila('Copia automática', cop ? 'hace '+tiempoDesde(cop.fecha) : 'Aún no', !!cop)}
    ${fila('Fotos de productos guardadas', String(Object.keys(FP).length), Object.keys(FP).length>0 || null)}
    ${fila('Días con recorrido GPS', String(Object.keys(DB.trazas||{}).length))}
    ${fila('Abierta como', modoApertura())}
    ${fila('Errores registrados', E.length ? String(E.length) : 'Ninguno', !E.length)}
    ${E.length ? `<div class="row" style="gap:8px;margin-top:6px"><button class="btn sm" type="button" data-a="err-copiar">Copiar reporte de errores</button><button class="btn sm ghost" type="button" data-a="err-borrar">Borrar registro</button></div><p class="xs muted">El reporte no incluye datos de clientes ni montos. Envíalo a quien mantiene la app.</p>` : ''}
  </section>`;
}
function modoApertura(){ try { if (document.referrer.startsWith('android-app://')) return 'APK (app instalada)'; if (matchMedia('(display-mode: standalone)').matches) return 'App instalada desde Chrome'; if (location.protocol==='file:') return 'Archivo descargado'; return 'Página en el navegador'; } catch(_){ return '—'; } }
function tiempoDesde(f){ const s = Math.max(0, (Date.now()-new Date(f).getTime())/1000); return s<90 ? 'un momento' : s<3600 ? Math.round(s/60)+' min' : s<86400 ? Math.round(s/3600)+' h' : Math.round(s/86400)+' días'; }

function guardar(){
  DB._ts = Date.now();
  let ok = guardarSeguro(JSON.stringify(DB));
  if (!ok){ liberarEspacio(); ok = guardarSeguro(JSON.stringify(DB)); }
  if (ok){ ultGuardado = new Date(); if (falloGuardado){ falloGuardado = false; setTimeout(()=>{ try { render(); } catch(_){} }, 0); } }
  else { if (!falloGuardado){ falloGuardado = true; regError('No se pudo guardar: memoria llena', JSON.stringify(DB).length); setTimeout(()=>{ try { render(); } catch(_){} }, 0); } try { copiaAutomatica(); } catch(_){} }
  programarCopia();
  try { nubeMarcarCambio(); } catch(_){}
}

// Ofertas: precio oferta por unidad (misma base que el precio: IVA incluido o neto), con fecha de término opcional
const ofertaActiva = p => !!p && p.oferta>0 && p.oferta<p.precio && (!p.ofertaHasta || hoy()<=p.ofertaHasta);
const precioVigente = p => ofertaActiva(p) ? p.oferta : p.precio;
/* 2.57: oferta automática cuando una lista de precios nueva baja el precio de un SKU.
   Se compara con el precio de lista que tenía la app (ej. noviembre) y el nuevo (diciembre).
   El precio anterior queda como referencia («antes») y el nuevo como precio de oferta. */
const OF_AUTO_MIN = 0.01; /* baja mínima para marcar (1%): evita redondeos */
const listaAct = p => p.ofertaAuto ? p.oferta : p.precio;
const ofAutoOn = () => !imp || imp.ofAuto!==false;
const bajaDePrecio = (p, nuevo) => { const a = listaAct(p); return a>0 && nuevo>0 && nuevo < a && (a-nuevo)/a >= OF_AUTO_MIN; };
function aplicarPrecioNuevo(p, nuevo, auto){
  if (auto && bajaDePrecio(p, nuevo)){
    const ref = p.ofertaAuto ? p.ofertaAuto.antes : p.precio, man = !p.ofertaAuto && ofertaActiva(p) ? p.oferta : 0;
    p.precio = ref; p.oferta = man && man < nuevo ? man : nuevo; if (!man || man >= nuevo) delete p.ofertaHasta;
    p.ofertaAuto = {antes:ref, desde:hoy(), nuevo}; return 'oferta';
  }
  if (p.ofertaAuto){ delete p.oferta; delete p.ofertaHasta; delete p.ofertaAuto; }
  p.precio = nuevo; return 'normal';
}
/* Precios especiales por cliente: cliente.precios = {sku: precio unitario}. Si hay una oferta vigente más baja, gana la oferta. */
const precioEsp = (c, sku) => { const v = c && c.precios && c.precios[sku]; return v>0 ? v : 0; };
function precioCliente(p, cid, mapa){
  const e = mapa ? (mapa[p.sku]>0 ? mapa[p.sku] : 0) : precioEsp(cli(cid), p.sku), pv = precioVigente(p);
  if (e && !(ofertaActiva(p) && p.oferta < e)) return {precio:e, tipo:'especial'};
  return {precio:pv, tipo: ofertaActiva(p) ? 'oferta' : 'lista'};
}
const nEsp = c => Object.values(c?.precios||{}).filter(v=>v>0).length;
const pctDesc = (normal, oferta) => normal>0 && oferta>0 && oferta<normal ? Math.round((1-oferta/normal)*1000)/10 : 0;
const pctTxt = n => String(n).replace('.',',')+'%';
const fechaDMA = iso => iso ? iso.split('-').reverse().join('-') : '';
function lineaSubtotal(l){ const u = l.modo === 'display' ? l.cant * l.disp : l.cant; const gratis = l.promo && l.promo.n>1 ? Math.floor(u/l.promo.n)*(l.promo.n-l.promo.m) : 0; return (u-gratis) * l.precio; }
/* Precios con IVA incluido (por defecto): el total es la suma de las líneas; neto e IVA se desglosan desde el total.
   Si el administrador indica precios netos, el IVA se suma encima. */
const preciosConIva = () => !DB || DB.preciosConIva!==false;
const lblIva = () => preciosConIva() ? 'IVA incl.' : 'neto';
function totales(items){
  const suma = items.reduce((a,l)=>a+lineaSubtotal(l),0);
  if (preciosConIva()){ const neto = Math.round(suma/(1+IVA)); return {neto, iva:suma-neto, total:suma}; }
  const iva = Math.round(suma*IVA); return {neto:suma, iva, total:suma+iva};
}
const vend = id => DB.vendedores.find(v=>v.id===id);
const cli = id => DB.clientes.find(c=>c.id===id);
const prod = sku => DB.productos.find(p=>p.sku===sku);
const yo = () => vend(DB.actual);
const deudaCliente = id => DB.pedidos.filter(p=>vigente(p)&&p.clienteId===id&&!p.pagado).reduce((a,p)=>a+saldoPed(p),0);
const DIA_MS = 86400000;
function venceDe(p){ const c = cli(p.clienteId) || {}; const d = new Date(p.fecha); d.setHours(0,0,0,0); return d.getTime() + (Number(c.credito)||0)*DIA_MS; }
function deudaInfo(id){
  const pend = DB.pedidos.filter(p=>vigente(p) && p.clienteId===id && !p.pagado).sort((a,b)=>a.fecha.localeCompare(b.fecha));
  if (!pend.length) return null;
  const h = new Date(); h.setHours(0,0,0,0); const hoy0 = h.getTime();
  const venc = pend.filter(p=>venceDe(p) < hoy0);
  const total = pend.reduce((a,p)=>a+saldoPed(p),0), vencido = venc.reduce((a,p)=>a+saldoPed(p),0);
  const atraso = venc.length ? Math.round((hoy0 - venceDe(venc[0]))/DIA_MS) : 0;
  const prox = pend.filter(p=>venceDe(p) >= hoy0).map(venceDe).sort((a,b)=>a-b)[0];
  const enDias = prox!=null ? Math.round((prox - hoy0)/DIA_MS) : null;
  return {pend, n:pend.length, total, vencido, nVenc:venc.length, atraso, prox, enDias, primero:pend[0]};
}
const fechaDM = t => new Date(t).toLocaleDateString('es-CL',{day:'2-digit',month:'2-digit'});
function textoVence(d){
  if (d.nVenc) return 'vencida hace '+plural(d.atraso,'día');
  if (d.enDias===0) return 'vence hoy';
  if (d.enDias===1) return 'vence mañana';
  return 'vence el '+fechaDM(d.prox);
}
function alertaDeuda(id){
  const d = deudaInfo(id); if (!d) return '';
  const c = cli(id) || {};
  const doc = d.n===1 ? 'una factura pendiente' : d.n+' facturas pendientes';
  const titulo = d.nVenc ? 'Factura vencida' : 'Factura pendiente de pago';
  const detalle = d.nVenc
    ? `${esc(c.nombre)} tiene ${doc} por <b class="tnum">${clp(d.total)}</b>. ${d.nVenc===d.n?'':'<b class="tnum">'+clp(d.vencido)+'</b> ya vencido. '}La más antigua está ${textoVence(d)}.`
    : `${esc(c.nombre)} tiene ${doc} por <b class="tnum">${clp(d.total)}</b>, ${textoVence(d)}.`;
  return `<div class="deuda ${d.nVenc?'venc':''}" role="${d.nVenc?'alert':'status'}">
    <span class="deuda-i" aria-hidden="true">${d.nVenc?'!':'i'}</span>
    <div class="deuda-t"><b>${titulo}</b><span>${detalle}</span></div>
    <button class="btn sm ${d.nVenc?'':'ghost'}" type="button" data-a="cobrar" data-id="${esc(d.primero.id)}">Cobrar ${d.n>1?'la más antigua':'ahora'}</button>
    <details class="deuda-det" ${d.n<=3?'open':''}><summary>Ver ${d.n===1?'la factura':'las '+d.n+' facturas'}</summary>
      <ul class="deuda-l">${d.pend.slice().sort((a,b)=>venceDe(a)-venceDe(b)).map(p=>{ const venc = venceDe(p) < new Date().setHours(0,0,0,0), sal = saldoPed(p);
        return `<li><div class="row between"><b>${esc(docEtiqueta(p))}</b><b class="tnum">${clp(sal)}</b></div>
          <div class="xs muted">${fechaCorta(p.fecha)} · total ${clp(p.total)}${sal<p.total?' · abonado '+clp(p.total-sal):''} · ${venc?'<b class="bad-t">vencida '+fechaDM(venceDe(p))+'</b>':'vence '+fechaDM(venceDe(p))} · ${plural((p.items||[]).length,'producto')}</div>
          <div class="row" style="gap:6px"><button class="btn sm" type="button" data-a="doc-ver" data-id="${esc(p.id)}">Ver detalle</button><button class="btn sm ghost" type="button" data-a="cobrar" data-id="${esc(p.id)}">Cobrar esta</button></div></li>`; }).join('')}</ul></details>
  </div>`;
}
const visitasHoy = () => DB.visitas[hoy()] || (DB.visitas[hoy()] = {});
const jornadaAbierta = () => DB.jornadas.find(j=>!j.fin && j.vendedorId===DB.actual);
function clientesDelDia(dia, ruta){ return DB.clientes.filter(c=>(!ruta || c.ruta===ruta) && c.dias.includes(dia)); }
function inicioSemana(){ const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate() - ((d.getDay()+6)%7)); return d; }
// 2.138: el Check List Flota es obligatorio por defecto: si no se hizo el de la semana (corresponde el lunes), no se puede
// abrir la ruta ni tomar pedidos hasta hacerlo. Solo un administrador puede apagarlo (Perfil), y queda registrado como apagado.
const ckObligatorio = () => DB.ckObligatorio!==false;
const ckBloquea = () => ckObligatorio() && !!yo()?.ruta && !checklistSemana();
function checklistSemana(){ const ini = inicioSemana(); return DB.ck.historial.find(h=>h.vendedorId===DB.actual && new Date(h.fecha)>=ini); }
function abastHoy(){ return DB.abast.filter(a=>a.vendedorId===DB.actual && a.estado!=='borrador' && fechaLocal(a.envio)===hoy()); }
