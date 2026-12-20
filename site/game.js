'use strict';
const serverPhotos = typeof module !== 'undefined' && module.exports ? require('./car-photos.js') : null;
const catalog=[
 ['ВАЗ 2106',1988,'sedan',92000,'1,6'],['ВАЗ 2109',1995,'hatch',98000,'1,5'],['Москвич 2141',1994,'hatch',96000,'1,5'],['ИЖ 2126',1999,'hatch',90000,'1,6'],['ВАЗ 2104',1997,'wagon',99000,'1,5'],['ВАЗ 2107',2001,'sedan',105000,'1,5'],['ВАЗ 2110',2002,'sedan',114000,'1,5'],['ВАЗ 2111',2003,'wagon',118000,'1,5'],['ВАЗ 2112',2003,'hatch',121000,'1,5'],['Лада Самара 2114',2005,'hatch',128000,'1,5'],['ГАЗ 3110',2001,'sedan',112000,'2,3'],['Ока 11113',2002,'mini',83000,'0,75'],['Daewoo Nexia',2004,'sedan',130000,'1,5'],['Daewoo Matiz',2004,'mini',124000,'0,8'],['Opel Astra F',1995,'hatch',126000,'1,6'],['Volkswagen Golf II',1990,'hatch',122000,'1,6'],['Audi 80',1990,'sedan',137000,'1,8'],['Ford Escort Turnier (Европа)',1996,'wagon',119000,'1,6'],['Skoda Felicia',1997,'hatch',122000,'1,3'],['Renault 19',1995,'sedan',121000,'1,4'],
 ['Renault Logan',2006,'sedan',185000,'1,4'],['Chevrolet Lanos',2007,'sedan',172000,'1,5'],
 ['Hyundai Accent',2007,'sedan',225000,'1,5'],['Kia Rio I',2004,'sedan',248000,'1,5'],
 ['Nissan Almera N16',2004,'sedan',270000,'1,5'],
 ['Ford Focus II',2008,'hatch',355000,'1,6'],['Toyota Corolla E120',2005,'sedan',418000,'1,6'],
 ['Honda Civic VIII',2008,'sedan',505000,'1,8','АКПП'],['Mazda3 BK',2008,'hatch',460000,'1,6'],
 ['Skoda Octavia A5',2009,'liftback',546000,'1,6'],
 ['Hyundai Solaris I',2014,'sedan',725000,'1,6','АКПП'],['Volkswagen Polo Mk5',2014,'sedan',760000,'1,6'],
 ['Toyota Camry XV50',2012,'sedan',1050000,'2,5','АКПП'],['Nissan X-Trail T31',2012,'suv',990000,'2,0','вариатор'],
 ['Mitsubishi Outlander III',2013,'suv',1070000,'2,4','вариатор'],
 ['Mazda CX-5 II',2018,'suv',1740000,'2,0','АКПП'],['BMW 5 Series G30',2018,'sedan',2600000,'2,0','АКПП','Дизель'],
 ['Mercedes-Benz E-Class W213',2018,'sedan',2700000,'2,0','АКПП'],
 ['Lexus RX IV',2017,'suv',2480000,'3,5','АКПП'],['Volvo XC60 II',2019,'suv',2220000,'2,0','АКПП'],
 ['Porsche Panamera 4S (971)',2019,'liftback',4600000,'2,9','РКПП'],
 ['BMW M5 (F90)',2021,'sedan',5700000,'4,4','АКПП'],
 ['Porsche Taycan Turbo S',2021,'sedan',8200000,'электро','2-ступ. (задняя ось)'],
 ['Chevrolet Corvette C8 Stingray',2022,'coupe',9250000,'6,2','РКПП'],
 ['Audi R8 V10 Plus',2017,'coupe',13800000,'5,2','РКПП'],
 ['Porsche 911 GT3 (992)',2022,'coupe',18800000,'4,0','РКПП'],
 // models-1.0.2
 ["Volkswagen Touareg III", 2019, "suv", 4150000, "3,0", "АКПП", "Дизель"],
 ["Volvo XC90 II", 2018, "suv", 3760000, "2,0", "АКПП", ""],
 ["Audi Q7 (4M)", 2020, "suv", 4870000, "3,0", "АКПП", "Дизель"],
 ["BMW X5 (G05)", 2020, "suv", 5380000, "3,0", "АКПП", "Дизель"],
 ["Mercedes-Benz GLE (V167)", 2019, "suv", 5620000, "3,0", "АКПП", "Бензин"],
 ["Lexus GX 460 (J150)", 2021, "suv", 6450000, "4,6", "АКПП", "Бензин"],
 ["Toyota Land Cruiser 300", 2022, "suv", 7850000, "3,5", "АКПП", "Бензин"],
 ["Land Rover Defender 110 (L663)", 2023, "suv", 9450000, "5,0", "АКПП", "Бензин"],
 ["Honda Civic VII", 2005, "sedan", 329000, "1,7", "МКПП", "Бензин"],
 ["Renault Fluence", 2011, "sedan", 543000, "1,6", "МКПП", "Бензин"],
 ["Daewoo Lanos T100", 2002, "sedan", 159000, "1,5", "МКПП", "Бензин"],
 ["Peugeot 206", 2002, "hatch", 234000, "1,4", "МКПП", "Бензин"],
 ["Opel Astra H", 2008, "hatch", 446000, "1,6", "МКПП", "Бензин"],
 ["Aston Martin DB11 V12", 2017, "coupe", 15400000, "5,2", "АКПП", "Бензин"],
 ["Lamborghini Urus", 2019, "suv", 18800000, "4,0", "АКПП", "Бензин"],
 ["Volkswagen Tiguan II", 2017, "suv", 2090000, "2,0", "РКПП", "Бензин"],
 ["BMW X7 M50d (G07)", 2019, "suv", 8650000, "3,0", "АКПП", "Дизель"],
 ["Renault Captur I", 2013, "suv", 987000, "0,9", "МКПП", "Бензин"],
 ["Honda Civic X", 2017, "sedan", 1850000, "1,5", "вариатор", "Бензин"],
 ["Tesla Model 3", 2019, "sedan", 3650000, "электро", "Одноступенчатый редуктор", ""],
 ["Audi Q8 55 TFSI", 2019, "suv", 7550000, "3,0", "АКПП", "Бензин"],
 ["Mercedes-AMG GT S (C190)", 2015, "coupe", 11900000, "4,0", "РКПП", "Бензин"],
 ["Hyundai i20 I (PB)", 2009, "hatch", 286000, "1,2", "МКПП", "Бензин"],
 ["Škoda Fabia II", 2009, "hatch", 321000, "1,2", "МКПП", "Бензин"],
 ["Škoda Roomster", 2010, "mpv", 391000, "1,2", "МКПП", "Бензин"],
 ["Škoda Yeti", 2011, "suv", 835000, "1,2", "МКПП", "Бензин"],
 ["Toyota Land Cruiser Prado J150 (обвес Elford)", 2019, "suv", 4950000, "2,8", "АКПП", "Дизель"],
 ["Genesis GV80 3.5T", 2025, "suv", 8550000, "3,5", "АКПП", "Бензин"],
 ["Ferrari Portofino", 2018, "convertible", 16400000, "3,9", "РКПП", "Бензин"],
 ["Maserati MC20", 2022, "coupe", 18600000, "3,0", "РКПП", "Бензин"],
 ["Renault Talisman", 2016, "sedan", 1680000, "1,6", "РКПП", "Бензин"],
 ["Honda HR-V II", 2017, "suv", 1750000, "1,5", "Вариатор", "Бензин"],
 ["Toyota Prius Plug-in (XW50)", 2017, "liftback", 2130000, "1,8", "e-CVT", "Подключаемый гибрид"],
 ["Toyota C-HR I Hybrid", 2017, "suv", 2250000, "1,8", "e-CVT", "Гибрид"],
 ["BMW i8 (I12)", 2014, "coupe", 8360000, "1,5", "6-ступ. АКПП (ДВС)", "Подключаемый гибрид"],
 ["Lexus LC 500h", 2021, "coupe", 12500000, "3,5", "Multi Stage Hybrid", "Гибрид"],
 ["Audi RS Q8", 2020, "suv", 13300000, "4,0", "АКПП", "Бензин"],
 ["Dacia Sandero I", 2009, "hatch", 286000, "1,4", "МКПП", "Бензин"],
 ["Volkswagen Polo IV (9N)", 2003, "hatch", 273000, "1,2", "МКПП", "Бензин"],
 ["Citroën C1 II", 2015, "mini", 465000, "1,0", "МКПП", "Бензин"],
 ["Suzuki Celerio II", 2016, "mini", 535000, "1,0", "МКПП", "Бензин"],
 ["Dacia Sandero II", 2015, "hatch", 475000, "1,2", "МКПП", "Бензин"],
 ["Nissan Qashqai (J10)", 2009, "suv", 565000, "1,5", "МКПП", "Дизель"],
 ["Škoda Fabia III", 2019, "hatch", 588000, "1,0", "МКПП", "Бензин"],
 ["Citroën C4 Cactus I", 2015, "suv", 985000, "1,2", "МКПП", "Бензин"],
 ["Citroën C3 III", 2017, "hatch", 840000, "1,2", "МКПП", "Бензин"],
 ["Honda Civic Tourer (IX)", 2015, "wagon", 1150000, "1,8", "МКПП", "Бензин"],
 ["Dacia Dokker Stepway", 2015, "mpv", 945000, "1,5", "МКПП", "Дизель"],
 ["Dacia Lodgy Stepway", 2015, "mpv", 925000, "1,5", "МКПП", "Дизель"],
 ["Nissan Pulsar (C13)", 2015, "hatch", 875000, "1,2", "МКПП", "Бензин"],
 ["Suzuki Ignis III", 2017, "hatch", 1100000, "1,2", "МКПП", "Бензин"],
 ["Kia Rio IV (YB)", 2017, "hatch", 1050000, "1,25", "МКПП", "Бензин"],
 ["Ford Kuga I", 2010, "suv", 805000, "2,0", "МКПП", "Дизель"],
 ["Kia Soul EV (PS)", 2016, "hatch", 1380000, "электро", "Одноступенчатый редуктор", ""],
 ["Renault Zoe Z.E. 40", 2017, "hatch", 1220000, "электро", "Одноступенчатый редуктор", ""],
 ["Renault Scénic IV", 2017, "mpv", 1520000, "1,2", "МКПП", "Бензин"],
 ["Renault Espace V", 2015, "mpv", 1850000, "1,6", "РКПП", "Бензин"],
 ["Citroën DS5", 2014, "liftback", 1290000, "1,6", "АКПП", "Бензин"],
 ["Peugeot 508 RXH BlueHDi", 2015, "wagon", 1560000, "2,0", "АКПП", "Дизель"],
 ["Škoda Superb III", 2016, "liftback", 1930000, "2,0", "РКПП", "Бензин"],
 ["Suzuki SX4 S-Cross (рестайлинг)", 2017, "suv", 1550000, "1,4", "АКПП", "Бензин"],
 ["Toyota RAV4 III (XA30)", 2009, "suv", 1280000, "2,4", "АКПП", "Бензин"],
 ["Kia Sportage IV GT Line", 2017, "suv", 2250000, "1,6", "РКПП", "Бензин"],
 ["Škoda Kodiaq I 4×4", 2017, "suv", 2570000, "2,0", "РКПП", "Дизель"],
 ["Audi Q5 (FY) 2.0 TFSI quattro", 2017, "suv", 3340000, "2,0", "РКПП", "Бензин"],
 ["Audi RS 3 Sedan (8V)", 2017, "sedan", 5850000, "2,5", "РКПП", "Бензин"],
 ["Porsche Panamera 4S Diesel (971)", 2017, "liftback", 6850000, "4,0", "РКПП", "Дизель"],
 ["BMW M2 (F87)", 2016, "coupe", 6650000, "3,0", "РКПП", "Бензин"],
 ["Porsche 718 Cayman S (982)", 2018, "coupe", 7650000, "2,5", "РКПП", "Бензин"],
 ["Mercedes-Benz S 500 4MATIC (223)", 2021, "sedan", 11300000, "3,0", "АКПП", "Мягкий гибрид"],
 ["BMW M4 GTS (F82)", 2016, "coupe", 12800000, "3,0", "РКПП", "Бензин"],
 ["Mercedes-AMG GT R (C190)", 2017, "coupe", 15300000, "4,0", "РКПП", "Бензин"],
 ["Audi R8 Spyder V10 (4S)", 2017, "convertible", 14600000, "5,2", "РКПП", "Бензин"],
 ["Nissan GT-R Nismo (R35)", 2015, "coupe", 18200000, "3,8", "РКПП", "Бензин"],
 ["Lamborghini Huracán LP 610-4", 2015, "coupe", 17500000, "5,2", "РКПП", "Бензин"],
 ["Opel Corsa C (рестайлинг)", 2004, "hatch", 249000, "1,2", "МКПП", "Бензин"],
 ["Chevrolet Spark III (M300)", 2014, "mini", 295000, "1,2", "МКПП", "Бензин"],
 ["BMW X3 xDrive30i (G01 LCI)", 2023, "suv", 5780000, "2,0", "АКПП", "Бензин"],
 ["Jaguar F-Pace S 3.0", 2017, "suv", 3720000, "3,0", "АКПП", "Бензин"],
 ["Lexus ES 300h (XZ10)", 2019, "sedan", 3790000, "2,5", "e-CVT", "Гибрид"],
 ["Porsche Macan GTS (95B)", 2017, "suv", 6290000, "3,0", "РКПП", "Бензин"],
 ["Porsche 718 Boxster (982)", 2018, "convertible", 6750000, "2,0", "РКПП", "Бензин"],
 ["BMW M3 (F80)", 2016, "sedan", 6250000, "3,0", "РКПП", "Бензин"],
 ["Renault Clio II (фаза 2)", 2003, "hatch", 224000, "1,4", "МКПП", "Бензин"],
 ["Peugeot 307 I", 2003, "hatch", 259000, "1,6", "МКПП", "Бензин"],
 ["Fiat Punto II (188)", 2002, "hatch", 212000, "1,2", "МКПП", "Бензин"],
 ["Renault Symbol I", 2005, "sedan", 247000, "1,4", "МКПП", "Бензин"],
 ["Suzuki Swift (MZ/EZ)", 2008, "hatch", 446000, "1,5", "МКПП", "Бензин"],
 ["Jaguar F-Type P300 (X152)", 2018, "coupe", 5520000, "2,0", "АКПП", "Бензин"],
 ["ВАЗ 2101", 1978, "sedan", 113000, "1,2", "МКПП", "Бензин"],
 ["ВАЗ 2103", 1978, "sedan", 124000, "1,5", "МКПП", "Бензин"],
 ["ВАЗ 2108", 1997, "hatch", 118000, "1,5", "МКПП", "Бензин"],
 ["ВАЗ 2115", 2004, "sedan", 141000, "1,5", "МКПП", "Бензин"],
 ["ГАЗ 31029", 1996, "sedan", 109000, "2,4", "МКПП", "Бензин"],
 ["ГАЗ 24", 1981, "sedan", 146000, "2,4", "МКПП", "Бензин"],
 ["Ford Focus III (рестайлинг)", 2017, "hatch", 957000, "1,0", "МКПП", "Бензин"],
 ["Peugeot 308 GTi (T9)", 2018, "hatch", 1630000, "1,6", "МКПП", "Бензин"],
 ["Alfa Romeo Tonale Veloce", 2022, "suv", 3890000, "1,5", "РКПП", "Мягкий гибрид"],
 ["Ferrari FF", 2012, "shooting-brake", 15300000, "6,3", "РКПП", "Бензин"],
 ["Rolls-Royce Dawn", 2017, "convertible", 18700000, "6,6", "АКПП", "Бензин"],
 ["ЗАЗ 1102 Таврия", 1995, "hatch", 86500, "1,1", "МКПП", "Бензин"],
 ["Citroën C4 I", 2006, "hatch", 348000, "1,6", "МКПП", "Бензин"],
 ["Citroën C3 Picasso", 2010, "mpv", 496000, "1,6", "МКПП", "Дизель"],
 ["Citroën C4 Picasso II", 2015, "mpv", 1180000, "1,6", "АКПП", "Бензин"],
 ["ВАЗ 2105", 1989, "sedan", 105000, "1,2", "МКПП", "Бензин"],
 ["Peugeot 405", 1989, "sedan", 133000, "1,6", "МКПП", "Бензин"],
 ["Renault 21", 1988, "sedan", 132000, "1,7", "МКПП", "Бензин"],
 ["Volkswagen Passat B7", 2011, "sedan", 1040000, "2,0", "РКПП", "Дизель"],
 ["Honda Jazz III (GK)", 2017, "hatch", 1020000, "1,3", "Вариатор", "Бензин"],
 ["Mazda3 IV Sedan (BP)", 2020, "sedan", 2210000, "2,0", "АКПП", "Бензин"],
 ["Fiat Tempra", 1993, "sedan", 113000, "1,6", "МКПП", "Бензин"],
 ["SEAT Córdoba I (6K)", 1997, "sedan", 137000, "1,6", "МКПП", "Бензин"],
 ["Ford Scorpio I Sedan", 1991, "sedan", 146000, "2,0", "МКПП", "Бензин"],
 ["Mazda CX-7 (рестайлинг)", 2011, "suv", 955000, "2,2", "МКПП", "Дизель"],
 ["Kia Venga", 2011, "mpv", 658000, "1,4", "МКПП", "Бензин"],
 ["Opel Mokka A", 2015, "suv", 1090000, "1,4", "МКПП", "Бензин"],
 ["Fiat 500L", 2014, "mpv", 750000, "1,3", "МКПП", "Дизель"],
 ["Honda CR-V I (RD1)", 1996, "suv", 605000, "2,0", "АКПП", "Бензин"],
 ["Ford Fusion (Европа)", 2003, "mpv", 276000, "1,4", "РКПП", "Бензин"],
 ["Fiat Panda II 100HP", 2009, "hatch", 388000, "1,4", "МКПП", "Бензин"],
 ["Fiat Doblò I (рестайлинг)", 2008, "mpv", 284000, "1,4", "МКПП", "Бензин"],
 ["BMW 120d (E87)", 2004, "hatch", 638000, "2,0", "АКПП", "Дизель"],
 ["BMW 320i (E90 LCI)", 2009, "sedan", 995000, "2,0", "АКПП", "Бензин"],
 ["Audi A3 Sportback (8V)", 2016, "hatch", 1380000, "1,6", "МКПП", "Дизель"],
 ["Mitsubishi ASX I", 2016, "suv", 1170000, "2,3", "АКПП", "Дизель"],
 ["Citroën C2 VTR", 2007, "hatch", 269000, "1,6", "РКПП", "Бензин"],
 ["Peugeot 207 I", 2007, "hatch", 273000, "1,4", "МКПП", "Бензин"],
 ["Peugeot 406 (рестайлинг)", 2001, "sedan", 265000, "2,0", "МКПП", "Бензин"],
 ["Nissan Micra (K12)", 2003, "hatch", 237000, "1,0", "МКПП", "Бензин"],
 ["Subaru XV I (GP)", 2012, "suv", 1110000, "2,0", "Вариатор", "Бензин"],
 ["Peugeot 3008 II GT", 2018, "suv", 2045000, "2,0", "АКПП", "Дизель"],
 ["Peugeot 508 II", 2019, "liftback", 2310000, "1,6", "АКПП", "Бензин"],
 ["Chevrolet Lacetti Wagon (J200)", 2008, "wagon", 288000, "1,6", "МКПП", "Бензин"],
 ["Hyundai Getz Cross", 2007, "hatch", 278000, "1,4", "МКПП", "Бензин"],
 ["Kia Picanto I (SA)", 2004, "mini", 219000, "1,1", "МКПП", "Бензин"],
 ["Suzuki Ignis I (FH)", 2002, "hatch", 260000, "1,3", "МКПП", "Бензин"],
 ["SEAT Ibiza II (6K)", 1999, "hatch", 192000, "1,4", "МКПП", "Бензин"],
 ["Kia EV6 GT-Line (рестайлинг)", 2025, "suv", 5200000, "электро", "Одноступенчатый редуктор", ""],
 ["Hyundai Ioniq 5 AWD", 2024, "suv", 4770000, "электро", "Одноступенчатый редуктор", ""],
 ["Citroën C5 Aircross I", 2022, "suv", 2320000, "1,6", "АКПП", "Бензин"],
 ["Hyundai Kona I 1.6 T-GDI", 2018, "suv", 1660000, "1,6", "РКПП", "Бензин"],
 ["Volkswagen Rabbit V (1K)", 2007, "hatch", 463000, "2,5", "АКПП", "Бензин"],
 ["Citroën C5 II (X7)", 2008, "sedan", 550000, "2,0", "АКПП", "Дизель"],
 ["Renault Mégane II", 2005, "hatch", 354000, "1,6", "МКПП", "Бензин"],
 ["Renault Mégane III TCe", 2009, "hatch", 581000, "1,4", "МКПП", "Бензин"],
 ["Volvo V40 I", 1998, "wagon", 263000, "2,0", "МКПП", "Бензин"],
 ["Лада Калина I (1119)", 2008, "hatch", 241000, "1,6", "МКПП", "Бензин"],
 ["Tesla Model Y RWD", 2024, "suv", 4390000, "электро", "Одноступенчатый редуктор", ""],
 ["Volvo XC40 Recharge P8 AWD", 2021, "suv", 3850000, "электро", "Одноступенчатый редуктор", ""],
 ["Kia Stinger GT (CK)", 2022, "liftback", 3850000, "3,3", "АКПП", "Бензин"],
 ["Mercedes-Benz EQE 350+ (V295)", 2022, "sedan", 6440000, "электро", "Одноступенчатый редуктор", ""],
 ["BMW Z4 sDrive20i (G29)", 2019, "convertible", 4760000, "2,0", "АКПП", "Бензин"],
 ["BMW M4 (F82)", 2016, "coupe", 5860000, "3,0", "РКПП", "Бензин"],
 ["Volkswagen ID.4 CROZZ", 2021, "suv", 3250000, "электро", "Одноступенчатый редуктор", ""],
 ["Volkswagen ID. Buzz 4MOTION", 2025, "mpv", 7180000, "электро", "Одноступенчатый редуктор", ""],
 ["Ford Focus I (рестайлинг)", 2003, "hatch", 318000, "1,6", "МКПП", "Бензин"],
 ["Mazda6 I (GG)", 2004, "sedan", 424000, "2,0", "АКПП", "Бензин"],
 ["Mazda6 II (GH)", 2008, "sedan", 572000, "2,0", "МКПП", "Бензин"],
 ["Kia cee’d I (ED)", 2008, "hatch", 433000, "1,6", "МКПП", "Бензин"],
 ["Hyundai i30 I (FD)", 2010, "hatch", 478000, "1,6", "МКПП", "Бензин"],
 ["BMW M3 Coupe (E46)", 2003, "coupe", 6150000, "3,2", "МКПП", "Бензин"],
 ["BMW iX xDrive40 (I20)", 2022, "suv", 7120000, "электро", "Одноступенчатый редуктор", ""],
 ["Audi S e-tron GT", 2025, "sedan", 9960000, "электро", "2-ступ. (задняя ось)", ""],
 ["Audi A7 3.0 TFSI quattro (4G)", 2011, "liftback", 2310000, "3,0", "РКПП", "Бензин"],
 ["Audi SQ5 3.0 TFSI (FY)", 2018, "suv", 4950000, "3,0", "АКПП", "Бензин"],
 ["Peugeot 5008 I", 2015, "mpv", 1080000, "1,6", "МКПП", "Дизель"],
 ["Nissan Note (E11)", 2009, "mpv", 419000, "1,6", "АКПП", "Бензин"],
 ["Volkswagen Jetta V (1K)", 2007, "sedan", 547000, "2,0", "МКПП", "Дизель"],
 ["Škoda Enyaq iV 80", 2021, "suv", 4230000, "электро", "Одноступенчатый редуктор", ""],
 ["Jeep Grand Cherokee Summit Reserve (WL)", 2022, "suv", 7620000, "3,6", "АКПП", "Бензин"],
 ["Kia EV9 GT", 2026, "suv", 8490000, "электро", "Одноступенчатый редуктор", ""],
 ["Mercedes-AMG CLE 53 (C236)", 2024, "coupe", 8620000, "3,0", "АКПП", "Мягкий гибрид"],
 ["Mercedes-AMG SL 43 (R232)", 2023, "convertible", 10200000, "2,0", "АКПП", "Мягкий гибрид"],
 ["Ford Mustang EcoBoost (S650)", 2024, "coupe", 6420000, "2,3", "АКПП", "Бензин"],
 ["Audi RS4 Avant (B8)", 2013, "wagon", 6380000, "4,2", "РКПП", "Бензин"],
 ["Genesis G90 (RS4)", 2023, "sedan", 9460000, "3,5", "АКПП", "Бензин"],
 ["Lexus RC 300h F Sport", 2016, "coupe", 3240000, "2,5", "e-CVT", "Гибрид"],
 ["Chevrolet Aveo I (T200)", 2006, "hatch", 214000, "1,6", "МКПП", "Бензин"],
 ["BMW 330i (G20)", 2019, "sedan", 3600000, "2,0", "АКПП", "Бензин"],
 ["Mercedes-Benz C 200 (W206)", 2022, "sedan", 3970000, "1,5", "АКПП", "Мягкий гибрид"],
 ["Hyundai Ioniq 6", 2023, "sedan", 4430000, "электро", "Одноступенчатый редуктор", ""],
 ["Range Rover Velar P400e (L560)", 2022, "suv", 6450000, "2,0", "АКПП", "Подключаемый гибрид"],
 ["Lexus RC F (USC10)", 2015, "coupe", 6890000, "5,0", "АКПП", "Бензин"],
 ["Hyundai Ioniq 6 N", 2026, "sedan", 7750000, "электро", "Одноступенчатый редуктор", ""],
 ["Aston Martin Vantage V8 (2024)", 2024, "coupe", 17500000, "4,0", "АКПП", "Бензин"],
 ["Aston Martin DBS Superleggera", 2018, "coupe", 18100000, "5,2", "АКПП", "Бензин"],
 ["Aston Martin DBX", 2021, "suv", 16200000, "4,0", "АКПП", "Бензин"],
 ["Aston Martin Vanquish II", 2015, "coupe", 13400000, "5,9", "АКПП", "Бензин"],
 ["Bentley Continental GT V8 III", 2019, "coupe", 15000000, "4,0", "РКПП", "Бензин"],
 ["Bentley Continental Supersports II", 2017, "coupe", 13600000, "6,0", "АКПП", "Бензин"],
 ["Ferrari 488 GTB", 2017, "coupe", 18400000, "3,9", "РКПП", "Бензин"],
 ["Porsche 718 Cayman GT4", 2022, "coupe", 10900000, "4,0", "РКПП", "Бензин"],
 ["Bentley Bentayga W12 I", 2016, "suv", 11400000, "6,0", "АКПП", "Бензин"],
 ["Mercedes-Benz CLE 200 Cabriolet (A236)", 2024, "convertible", 6080000, "2,0", "АКПП", "Мягкий гибрид"],
 ["Bentley Mulsanne", 2011, "sedan", 12500000, "6,75", "АКПП", "Бензин"],
 ["Ferrari 458 Italia", 2011, "coupe", 14700000, "4,5", "РКПП", "Бензин"],
 ["Ferrari California T", 2016, "convertible", 13100000, "3,9", "РКПП", "Бензин"],
 ["ЗАЗ 1103 Славута", 2007, "liftback", 117000, "1,2", "МКПП", "Бензин"],
 ["Renault 9 TL", 1985, "sedan", 111000, "1,4", "МКПП", "Бензин"],
 ["Volkswagen Golf III (1H)", 1996, "hatch", 142000, "1,8", "МКПП", "Бензин"],
 ["Hyundai Excel II (X2)", 1990, "sedan", 116000, "1,5", "МКПП", "Бензин"],
 ["Ford Fiesta III (BE13)", 1992, "hatch", 149000, "1,3", "МКПП", "Бензин"],
 ["Mitsubishi Lancer (CS, Тайвань)", 2003, "sedan", 284000, "1,6", "АКПП", "Бензин"],
 ["Hyundai Elantra IV (HD)", 2008, "sedan", 480000, "1,6", "АКПП", "Бензин"],
 ["Mitsubishi Colt VI CZ2 (Z30)", 2007, "hatch", 372000, "1,3", "МКПП", "Бензин"],
 ["Chevrolet Cruze I (J305)", 2013, "hatch", 556000, "1,8", "АКПП", "Бензин"],
 ["Opel Astra J 1.4 Turbo", 2011, "hatch", 570000, "1,4", "МКПП", "Бензин"],
 ["Volkswagen Passat B5", 1998, "sedan", 283000, "1,9", "МКПП", "Дизель"],
 ["Лада Гранта (2190)", 2017, "sedan", 422000, "1,6", "МКПП", "Бензин"],
 ["Dacia Duster I 4×4", 2012, "suv", 748000, "1,5", "МКПП", "Дизель"],
 ["Subaru Impreza WRX (GD)", 2003, "sedan", 1080000, "2,0", "МКПП", "Бензин"],
 ["Renault Twingo III GT", 2017, "mini", 852000, "0,9", "МКПП", "Бензин"],
 ["Kia Seltos I (SP2 PE)", 2024, "suv", 2680000, "1,6", "АКПП", "Бензин"],
 ["Mercedes-Benz GLB 250 4MATIC (X247)", 2020, "suv", 3470000, "2,0", "РКПП", "Бензин"],
 ["Mercedes-Benz GLA 200 d (H247)", 2020, "suv", 3230000, "2,0", "РКПП", "Дизель"],
 ["Volvo S90 D4 (SPA)", 2018, "sedan", 3220000, "2,0", "АКПП", "Дизель"],
 ["Volvo V60 Cross Country D4 (SPA)", 2019, "wagon", 3550000, "2,0", "АКПП", "Дизель"],
 ["Alfa Romeo Stelvio 2.0 Q4 (949)", 2018, "suv", 3670000, "2,0", "АКПП", "Бензин"],
 ["Ford Mustang GT (S550)", 2018, "coupe", 4800000, "5,0", "АКПП", "Бензин"],
 ["BMW 4 Series Coupé (G22)", 2022, "coupe", 4480000, "2,0", "АКПП", "Бензин"],
 ["Mercedes-Benz GLC 300 4MATIC (X254)", 2023, "suv", 5730000, "2,0", "АКПП", "Мягкий гибрид"],
 ["Audi TT 3.2 quattro (8N)", 2005, "coupe", 1120000, "3,2", "РКПП", "Бензин"],
 ["Audi RS 6 Avant (C7)", 2015, "wagon", 6980000, "4,0", "АКПП", "Бензин"],
 ["Audi RS 7 Sportback (C8)", 2021, "liftback", 11500000, "4,0", "АКПП", "Мягкий гибрид"],
 ["Lexus LX 600 (J310)", 2023, "suv", 13400000, "3,5", "АКПП", "Бензин"],
 ["Ferrari F8 Tributo", 2020, "coupe", 18900000, "3,9", "РКПП", "Бензин"],
 ["Ferrari F12berlinetta", 2014, "coupe", 15600000, "6,3", "РКПП", "Бензин"],
 ["Ferrari Roma", 2021, "coupe", 16500000, "3,9", "РКПП", "Бензин"],
 ["Ferrari GTC4Lusso T", 2017, "shooting-brake", 13900000, "3,9", "РКПП", "Бензин"],
 ["Lamborghini Gallardo LP 570-4 Squadra Corse", 2013, "coupe", 14900000, "5,2", "РКПП", "Бензин"],
 ["McLaren 570S", 2017, "coupe", 14800000, "3,8", "РКПП", "Бензин"],
 ["McLaren 720S Coupé", 2018, "coupe", 18600000, "4,0", "РКПП", "Бензин"],
 ["McLaren GT", 2020, "coupe", 16000000, "4,0", "РКПП", "Бензин"],
 ["Rolls-Royce Wraith Black Badge", 2018, "coupe", 19200000, "6,6", "АКПП", "Бензин"],
 ["Rolls-Royce Ghost II", 2021, "sedan", 19800000, "6,75", "АКПП", "Бензин"],
 ["Maserati GranTurismo S MC Sport Line", 2010, "coupe", 7380000, "4,7", "РКПП", "Бензин"],
 ["Maserati Levante Trofeo", 2019, "suv", 8900000, "3,8", "АКПП", "Бензин"],
 ["ЗАЗ 965А", 1967, "mini", 137000, "0,9", "МКПП", "Бензин"],
 ["Москвич 2140", 1980, "sedan", 94000, "1,5", "МКПП", "Бензин"],
 ["Москвич 408", 1967, "sedan", 126000, "1,36", "МКПП", "Бензин"],
 ["ГАЗ 24-10 Волга", 1990, "sedan", 116000, "2,45", "МКПП", "Бензин"],
 ["ВАЗ 2102", 1978, "wagon", 105000, "1,2", "МКПП", "Бензин"],
 ["Lada 4×4 Urban (21214)", 2015, "suv", 146000, "1,7", "МКПП", "Бензин"],
 ["Volvo 340", 1987, "hatch", 130000, "1,4", "МКПП", "Бензин"],
 ["Volvo 440", 1995, "hatch", 136000, "1,8", "МКПП", "Бензин"],
 ["Volvo 760 GLE", 1989, "sedan", 149500, "2,8", "АКПП", "Бензин"],
 ["Audi 100 (C3)", 1989, "sedan", 134000, "2,0", "МКПП", "Бензин"],
 ["Volkswagen Jetta II", 1989, "sedan", 135000, "1,8", "МКПП", "Бензин"],
 ["Opel Kadett E Caravan", 1989, "wagon", 112000, "1,6", "МКПП", "Бензин"],
 ["Opel Omega B (рестайлинг)", 2001, "sedan", 237000, "2,2", "АКПП", "Бензин"],
 ["Daewoo Tacuma", 2002, "mpv", 188000, "1,6", "МКПП", "Бензин"],
 ["Renault Scénic II", 2004, "mpv", 353000, "1,6", "АКПП", "Бензин"],
 ["Renault Scénic III", 2010, "mpv", 555000, "1,6", "МКПП", "Бензин"],
 ["Chevrolet Orlando (J309)", 2012, "mpv", 672000, "1,8", "АКПП", "Бензин"],
 ["Peugeot 407", 2007, "sedan", 383000, "2,0", "МКПП", "Бензин"],
 ["Peugeot 607 2.7 HDi", 2008, "sedan", 483000, "2,7", "АКПП", "Дизель"],
 ["Peugeot 107", 2005, "mini", 342000, "1,0", "МКПП", "Бензин"],
 ["Citroën C4 Aircross", 2013, "suv", 858000, "2,0", "вариатор", "Бензин"],
 ["Hyundai i30 II (GD)", 2013, "hatch", 740000, "1,6", "МКПП", "Бензин"],
 ["Hyundai i10 II (IA)", 2014, "mini", 697000, "1,2", "МКПП", "Бензин"],
 ["Hyundai i40 (VF, рестайлинг)", 2015, "sedan", 1100000, "1,7", "РКПП", "Дизель"],
 ["Honda Stream II RSZ (RN6)", 2012, "mpv", 790000, "1,8", "АКПП", "Бензин"],
 ["Mazda CX-60 PHEV", 2023, "suv", 4690000, "2,5", "АКПП", "Подключаемый гибрид"],
 ["Volkswagen ID.5 GTX", 2022, "suv", 3750000, "электро", "Одноступенчатый редуктор", "Электро"],
 ["Volkswagen ID.7 GTX Tourer", 2025, "wagon", 4940000, "электро", "Одноступенчатый редуктор", "Электро"],
 ["Cupra Formentor VZ5", 2022, "suv", 5260000, "2,5", "РКПП", "Бензин"],
 ["Cupra Born", 2026, "hatch", 3390000, "электро", "Одноступенчатый редуктор", "Электро"],
 ["Land Rover Discovery Sport (L550)", 2020, "suv", 3700000, "2,0", "АКПП", "Дизель"],
 ["Range Rover Evoque D180 (L551)", 2019, "suv", 3920000, "2,0", "АКПП", "Дизель"],
 ["Renault Kardian", 2024, "suv", 2230000, "1,0", "РКПП", "Бензин"],
 ["Dacia Jogger Hybrid 140", 2024, "mpv", 2420000, "1,6", "АКПП", "Гибрид"],
 ["Škoda Kamiq", 2024, "suv", 1710000, "1,0", "РКПП", "Бензин"],
 ["Škoda Scala 1.6 TDI", 2019, "hatch", 1840000, "1,6", "МКПП", "Дизель"],
 ["MG4 XPower", 2024, "hatch", 2850000, "электро", "Одноступенчатый редуктор", "Электро"],
 ["Ferrari 812 Superfast", 2018, "coupe", 19300000, "6,5", "РКПП", "Бензин"],
 ["Ferrari 599 GTO", 2010, "coupe", 19600000, "6,0", "РКПП", "Бензин"],
 ["Mazda CX-80 PHEV", 2025, "suv", 6550000, "2,5", "АКПП", "Подключаемый гибрид"],
 ["Aston Martin DB12", 2024, "coupe", 19400000, "4,0", "АКПП", "Бензин"],
 ["Aston Martin Virage Volante", 2012, "convertible", 11000000, "5,9", "АКПП", "Бензин"],
 ["Lamborghini Huracán STO", 2021, "coupe", 19800000, "5,2", "РКПП", "Бензин"],
 ["Ferrari 612 Scaglietti", 2005, "coupe", 10300000, "5,7", "РКПП", "Бензин"],
 ["Ferrari 360 Modena", 2002, "coupe", 9400000, "3,6", "РКПП", "Бензин"],
 ["BYD Song Plus DM-i", 2023, "suv", 3250000, "1,5", "EHS", "Подключаемый гибрид"],
 ["BYD Dolphin", 2021, "hatch", 1720000, "электро", "Одноступенчатый редуктор", "Электро"],
 ["Geely Binyue (рестайлинг)", 2023, "suv", 1960000, "1,5", "РКПП", "Бензин"],
 ["Chery Tiggo 5x (рестайлинг)", 2020, "suv", 1480000, "1,5", "вариатор", "Бензин"],
 ["Haval Jolion", 2021, "suv", 1740000, "1,5", "РКПП", "Бензин"],
 ["Aston Martin DBS V8", 1972, "coupe", 12800000, "5,3", "АКПП", "Бензин"],
 ["Ferrari 550 Maranello", 2000, "coupe", 12600000, "5,5", "МКПП", "Бензин"],
 ["Ford Mondeo II", 1998, "sedan", 241000, "1,8", "МКПП", "Бензин"],
 ["Mitsubishi Carisma (рестайлинг)", 2004, "liftback", 231000, "1,6", "МКПП", "Бензин"],
 ["Lexus RX 300 (XU10)", 2001, "suv", 626000, "3,0", "АКПП", "Бензин"],
 ["Yangwang U8", 2024, "suv", 9950000, "2,0", "Одноступенчатый редуктор", "Последовательный гибрид"],
 ["Mercedes-AMG EQE 43 SUV (X294)", 2023, "suv", 8260000, "электро", "Одноступенчатый редуктор", "Электро"],
 ["Mercedes-Benz GLC 220 d Coupé (C254)", 2024, "suv", 6300000, "2,0", "АКПП", "Мягкий гибрид"],
 ["BMW X5 xDrive40d (F15)", 2016, "suv", 3420000, "3,0", "АКПП", "Дизель"],
 ["BMW 840i xDrive (G15)", 2020, "coupe", 7640000, "3,0", "АКПП", "Бензин"],
 ["SEAT León II (1P)", 2007, "hatch", 389000, "1,6", "МКПП", "Бензин"],
 ["Honda Freed Hybrid (GP3)", 2014, "mpv", 1080000, "1,5", "вариатор", "Гибрид"],
 ["Chevrolet Captiva I (C100)", 2009, "suv", 551000, "2,4", "АКПП", "Бензин"],
 ["Mercedes-Benz GLE 400 d Coupé (C167)", 2020, "suv", 7100000, "2,9", "АКПП", "Дизель"],
 ["Cadillac Escalade V Premium Luxury", 2021, "suv", 9800000, "6,2", "АКПП", "Бензин"],
 ["Cadillac CT5 Sport 350T", 2021, "sedan", 4240000, "2,0", "АКПП", "Бензин"],
 ["Chevrolet Tahoe V High Country", 2021, "suv", 8040000, "6,2", "АКПП", "Бензин"],
 ["Lincoln Navigator L IV", 2019, "suv", 7550000, "3,5", "АКПП", "Бензин"],
 ["Ford Explorer VI XLT", 2020, "suv", 4120000, "2,3", "АКПП", "Бензин"],
 ["BMW i5 eDrive40 Touring (G61)", 2025, "wagon", 8480000, "электро", "Одноступенчатый редуктор", "Электро"],
 ["BMW i7 M70 (G70)", 2024, "sedan", 9950000, "электро", "Одноступенчатый редуктор", "Электро"],
 ["Kia K5 GT-Line (DL3)", 2021, "sedan", 2650000, "1,6", "АКПП", "Бензин"],
 ["Kia Soul III EX (SK3)", 2020, "hatch", 1630000, "2,0", "вариатор", "Бензин"],
 ["Hyundai Venue 1.0 Turbo", 2025, "suv", 1690000, "1,0", "РКПП", "Бензин"],
 ["Hyundai Tucson III CRDi (TL)", 2018, "suv", 1920000, "2,0", "АКПП", "Дизель"],
 ["Hyundai Elantra VII (CN7)", 2021, "sedan", 1760000, "2,0", "вариатор", "Бензин"],
 ["Nissan Juke II (F16)", 2019, "suv", 1470000, "1,0", "МКПП", "Бензин"],
 ["Nissan Note II (E12)", 2014, "mpv", 625000, "1,2", "вариатор", "Бензин"],
 ["Nissan Note e-POWER III (E13)", 2021, "mpv", 1600000, "1,2", "Одноступенчатый редуктор", "Последовательный гибрид"],
 ["Nissan Leaf II (ZE1)", 2018, "hatch", 1390000, "электро", "Одноступенчатый редуктор", "Электро"],
 ["BMW XM (G09)", 2023, "suv", 9800000, "4,4", "АКПП", "Подключаемый гибрид"],
 ["Mitsuoka Buddy 20ST", 2022, "suv", 5290000, "2,0", "вариатор", "Бензин"],
 ["Dodge Charger I", 1966, "coupe", 7800000, "6,3", "АКПП", "Бензин"],
 ["Mercedes-Benz EQS SUV (X296)", 2023, "suv", 9050000, "электро", "Одноступенчатый редуктор", "Электро"],
 ["Renault Laguna I (X56)", 1997, "liftback", 191000, "2,0", "МКПП", "Бензин"],
 ["Renault Laguna II (X74)", 2003, "liftback", 252000, "1,8", "МКПП", "Бензин"],
 ["Honda Civic VI (EK)", 1997, "hatch", 252000, "1,4", "МКПП", "Бензин"],
 ["Honda HR-V I (GH)", 1999, "suv", 294000, "1,6", "вариатор", "Бензин"],
 ["Nissan Almera N15", 1998, "hatch", 206000, "1,4", "МКПП", "Бензин"],
 ["Mitsubishi Space Star I", 2003, "mpv", 238000, "1,8", "МКПП", "Бензин"],
 ["Peugeot 306 II", 1998, "hatch", 183000, "1,4", "МКПП", "Бензин"],
 ["Citroën Xsara Picasso 2.0 HDi", 2002, "mpv", 242000, "2,0", "МКПП", "Дизель"],
 ["Renault Kangoo I dCi", 2006, "mpv", 284000, "1,5", "МКПП", "Дизель"],
 ["Fiat Marea", 2000, "sedan", 164000, "1,6", "МКПП", "Бензин"],
 ["Fiat Brava", 1999, "hatch", 163000, "1,6", "МКПП", "Бензин"],
 ["Fiat Stilo 1.4 16V", 2004, "hatch", 238000, "1,4", "МКПП", "Бензин"],
 ["Opel Agila A", 2003, "mini", 213000, "1,2", "МКПП", "Бензин"],
 ["Ford Mondeo III", 2001, "sedan", 278000, "1,8", "МКПП", "Бензин"],
 ["Ford Galaxy II (рестайлинг)", 2010, "mpv", 595000, "2,0", "МКПП", "Дизель"],
 ["Ford S-Max I TDCi", 2010, "mpv", 586000, "2,0", "МКПП", "Дизель"],
 ["Opel Zafira B CDTI", 2009, "mpv", 462000, "1,9", "МКПП", "Дизель"],
 ["Hyundai Santa Fe I (SM)", 2001, "suv", 450000, "2,0", "МКПП", "Дизель"],
 ["Kia Magentis I SE V6", 2004, "sedan", 336000, "2,7", "АКПП", "Бензин"],
 ["Mazda2 II (DE)", 2009, "hatch", 490000, "1,3", "МКПП", "Бензин"],
 ["Renault Clio III Dynamique", 2006, "hatch", 395000, "1,6", "МКПП", "Бензин"],
 ["BMW 3 Series (E46)", 2000, "sedan", 496000, "1,9", "МКПП", "Бензин"],
 ["Ford B-Max EcoBoost", 2016, "mpv", 785000, "1,0", "МКПП", "Бензин"],
 ["Ford Kuga II EcoBoost", 2017, "suv", 1160000, "1,5", "АКПП", "Бензин"],
 ["Škoda Citigo", 2018, "mini", 710000, "1,0", "МКПП", "Бензин"],
 ["Škoda Rapid I TSI", 2014, "liftback", 745000, "1,2", "МКПП", "Бензин"],
 ["Citroën DS3", 2010, "hatch", 638000, "1,6", "МКПП", "Бензин"],
 ["DS 4 BlueHDi (рестайлинг)", 2016, "hatch", 875000, "1,6", "МКПП", "Дизель"],
 ["BMW X1 xDrive20d (E84)", 2011, "suv", 984000, "2,0", "АКПП", "Дизель"],
 ["Hyundai Accent V (HC)", 2018, "sedan", 1310000, "1,6", "АКПП", "Бензин"],
 ["Hyundai i20 III (BC3, рестайлинг)", 2024, "hatch", 1680000, "1,0", "РКПП", "Бензин"],
 ["Aston Martin Rapide", 2012, "sedan", 9140000, "5,9", "АКПП", "Бензин"],
 ["Dodge Hornet GT", 2023, "suv", 6140000, "2,0", "АКПП", "Бензин"]
];

const fmt=n=>n.toLocaleString('ru-RU'), money=n=>fmt(n)+' ₽';
const marketRotationMs = 900000;
let marketClockSample;
function marketNow() {
  return marketClockSample ? marketClockSample.time + performance.now() - marketClockSample.received : Date.now();
}
const slot = () => Math.floor(marketNow() / marketRotationMs);
function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function shuffle(list,r){for(let i=list.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list}
const marketBands = [
 [50000,150000], [150000,300000], [300000,600000],
 [600000,1200000], [1200000,3000000],
 [3000000,6000000], [6000000,10000000], [10000000,20000000]
];
const marketModels = marketBands.map(([min,max]) =>
  catalog.flatMap((model,index) => model[3] >= min && model[3] < max ? [index] : []));
const offersPerRotation = 20;
const rotationsPerPool = 5;

function visibleOffers(seed, period) {
 return marketBands.flatMap(([min,max],band) => {
  const order = shuffle([...marketModels[band]], random(seed ^ Math.imul(band + 1, 0x9e3779b1)));
  const size = Math.min(offersPerRotation, order.length);
  const r = random(seed ^ Math.imul(period + 1, 0x85ebca77) ^ Math.imul(band + 1, 0xc2b2ae3d));
  const int = (min,max) => min + Math.floor(r() * (max - min + 1));
  const group = shuffle(Array.from({length: size}, (_, position) =>
    order[(period * size + position) % order.length]), r);
  if (band === 0) {
   const found = group.findIndex(index => catalog[index][3] <= startingBalance);
   if (found >= 0) [group[0], group[found]] = [group[found], group[0]];
   else {
    const inexpensive = order.filter(index => catalog[index][3] <= startingBalance);
    group[0] = inexpensive[period % inexpensive.length];
   }
  }
  const photos = serverPhotos ?? {carPhotos, extraCarPhotos};
  return shuffle(group.map((index,position) => {
   const [name,baseYear,body,mean,engine,gearbox='МКПП',fuel=''] = catalog[index];
   const rate = position < 3 ? int(88,93) : int(100,108);
   const price = Math.min(band === marketBands.length - 1 ? max : max - 1,
     Math.max(min, Math.round(mean * rate / 100)));
   const km = ((band >= 5 ? 7 : 121) + (period * 13 + index * 19 + (seed >>> 0) % 181) % 181) * 1000;
   const pair = [...photos.carPhotos[index], ...(photos.extraCarPhotos[index] ?? [])].slice(0, 2);
   return {id: period + '-' + index + '-' + position + '-v12',
     name, year: baseYear, body, mean, engine, gearbox, fuel, km,
     condition: int(0,2), price, band, photo: pair[int(0, pair.length - 1)] ?? null};
  }), r);
 });
}

const sellerNames = ['Алексей','Дмитрий','Ирина','Виктор','Сергей','Ольга','Андрей','Наталья','Павел','Анна',
  'Михаил','Мария','Илья','Елена','Олег','Юлия','Роман','Светлана','Артём','Ксения','Вадим','Дарья',
  'Николай','Татьяна','Антон','Вера','Максим','Екатерина','Константин','Алина','Игорь','Людмила'];
const sellerTurns = 4;
const sellerDialogue = {
  hello: [
    (name, price) => `Здравствуйте, ${name}! Машина ещё в продаже? Заберу сегодня за ${price}.`,
    (_, price) => `Здравствуйте! Машина ещё продаётся? За ${price} отдадите?`,
    (name, price) => `Добрый день, ${name}! Рассмотрите ${price}? Могу забрать сегодня.`,
    (_, price) => `Добрый день! Машина ещё у вас? Могу предложить ${price}.`
  ],
  bid: [
    price => `А за ${price} отдадите?`,
    price => `Тогда могу предложить ${price}.`,
    price => `Как насчёт ${price}?`,
    price => `Может сойдемся на ${price}?`
  ],
  smallBid: [price => `Тогда ${price}?`, price => `Может, ${price}?`],
  counter: [
    (offer, price) => `Да, в продаже. За ${offer} — нет. Могу отдать за ${price}.`,
    (offer, price) => `Нет, за ${offer} не продам. За ${price} можете забрать.`,
    (_, price) => `Машина ещё у меня. За такую сумму не отдам. Готовы на ${price}?`
  ],
  largeDiscountCounter: (_, price) => `Здравствуйте! Нет, настолько не уступлю. Могу за ${price}.`,
  next: [
    (_, price) => `Нет, до такой суммы не опущусь. Могу за ${price}.`,
    (_, price) => `Если забираете сегодня, могу уступить до ${price}.`,
    (offer, price) => `${offer} мало. Давайте ${price}.`,
    (_, price) => `Могу немного уступить. Отдам за ${price}.`
  ],
  hold: [
    (_, price) => `Нет, цена остаётся ${price}.`,
    (offer, price) => `Нет, за ${offer} не отдам. Моё предложение — ${price}.`
  ],
  final: [(_, price) => `Нет, ${price} крайняя цена. Могу за нее прямо сейчас отдать.`],
  yes: [price => `Если хотите, забирайте сейчас за ${price}.`],
  no: [
    offer => `Нет, за ${offer} не продам.`,
    () => 'Нет, спасибо. За такую сумму машину не отдам.',
    () => 'Нет, не получится. Оставлю объявление по своей цене.'
  ],
  accept: [price => `Хорошо, забираю за ${price}.`, price => `Договорились, беру за ${price}.`],
  reject: [
    () => 'Спасибо за предложение. По такой цене взять не готов.',
    () => 'Спасибо, что ответили. За такую сумму пока не готов брать.',
    () => 'Понимаю. Мне эта цена не подходит, пока откажусь.'
  ]
};

function sellerName(seed, id) {
  const identity = id.split('-').slice(0, 3).map(Number);
  const [period, model, position] = identity;
  const r = random(seed ^ Math.imul(period + 1, 0x85ebca77) ^ Math.imul(model + 1, 0x9e3779b1) ^ position);
  return sellerNames[Math.floor(r() * sellerNames.length)];
}

const legacyNpcTypingMs = 1800;
const npcIdleMs = 60000;

function npcTypingDelay(roll = Math.random()) {
  return 3400 + Math.floor(roll * 2201);
}

function npcIsTyping(pending, now) {
  return Boolean(pending && now >= (pending.startsAt ?? pending.due - legacyNpcTypingMs) && now < pending.due);
}

function sellerLastOnline(seed, id, chat, now = marketNow()) {
  if (chat?.status === 'waiting' && Math.floor(now / marketRotationMs) === chat.period &&
      npcIsTyping(chat.pendingOffer, now)) return null;
  const lastActivity = chat?.lastActivityAt ??
    (chat?.messages.some(message => !message.me) ? chat.period * marketRotationMs : null);
  if (lastActivity !== null) return now - lastActivity >= npcIdleMs ? lastActivity : null;
  const [period, model, position] = id.split('-').map(Number);
  const r = random(seed ^ Math.imul(period + 1, 0x9e3779b1) ^ Math.imul(model + 1, 0x27d4eb2d) ^ position);
  const idleMinutes = [0, 0, 1, 3, 7, 15, 28, 58, 90, 150];
  const idle = idleMinutes[Math.floor(r() * idleMinutes.length)];
  return idle ? period * marketRotationMs - idle * 60000 : null;
}

function sellerBidBounds(chat) {
  return {min: Math.max(Math.ceil(chat.askingPrice * .75), (chat.lastPrice ?? 0) + 1), max: chat.askingPrice};
}

const removableSellerStatuses = new Set(['agreed', 'final', 'rejected', 'refused', 'expired', 'purchased']);

function sellerChat(data, id) {
  return data.purchaseChats?.find(chat => chat.id === id && sellerChatStarted(chat));
}

function sellerChatStarted(chat) {
  return Boolean(chat.messages?.some(message => message.me));
}

function sellerStatus(chat, period = slot()) {
  return chat.period !== period && !['purchased', 'refused', 'rejected'].includes(chat.status) ? 'expired' : chat.status;
}

function sellerPrice(data, car) {
  const chat = sellerChat(data, car.id);
  return chat && sellerStatus(chat) === 'agreed' ? chat.agreedPrice : car.price;
}

function liveMarketCar(data, id, period = slot()) {
  if (typeof id !== 'string' || !id.startsWith(period + '-')) throw Error('Подборка обновилась. Открой новое объявление.');
  const car = visibleOffers(data.seed, period).find(listing => listing.id === id);
  if (!car) throw Error('Подборка обновилась. Открой новое объявление.');
  if (data.sold?.includes(id) || data.cars.some(owned => owned.id === id)) throw Error('Машина уже куплена.');
  return car;
}

function openSellerChat(data, id) {
  liveMarketCar(data, id);
  return id;
}

function sellerChatDraft(seed, car, period = Number(car.id.split('-')[0])) {
  return {
    id: car.id, period, seller: sellerName(seed, car.id), model: modelTitle(car.name) + ', ' + car.year,
    askingPrice: car.price, revision: 0, status: 'new', messages: []
  };
}

function saveSellerChat(data, thread) {
  const rolls = crypto.getRandomValues(new Uint32Array(2));
  const flexibility = rolls[0] / 2 ** 32;
  thread.terms = {floor: Math.ceil(thread.askingPrice * (.96 - flexibility * .10)), flexibility, dialogue: rolls[1]};
  const threads = data.purchaseChats ?? [];
  const previous = threads.filter(chat => chat.period !== thread.period).slice(-30);
  data.purchaseChats = [...previous, ...threads.filter(chat => chat.period === thread.period), thread];
}

function sellerLine(chat, type, ...args) {
  const choices = type === 'counter' && chat.lastPrice * 100 <= chat.askingPrice * 85
    ? [...sellerDialogue.counter, sellerDialogue.largeDiscountCounter]
    : sellerDialogue[type];
  // Successive lines draw from different phrasings while the dialogue stays stable after reload.
  const variant = (chat.terms.dialogue + chat.revision) % choices.length;
  return choices[variant](...args);
}

function sellerTerms(data, id, revision, validStates) {
  const chat = sellerChat(data, id);
  if (!chat) throw Error('Сначала открой чат с продавцом.');
  const status = sellerStatus(chat);
  if (status === 'expired') throw Error('Объявление истекло.');
  if (!validStates.includes(status)) throw Error('Этот торг уже завершён.');
  if (revision !== chat.revision) throw Error('Продавец уже ответил. Посмотри новое сообщение.');
  liveMarketCar(data, id);
  return chat;
}

function concludeSellerOffer(chat, price) {
  chat.status = 'agreed';
  chat.agreedPrice = price;
  chat.messages.push({me: false, text: sellerLine(chat, 'yes', money(price))});
}

function queueSellerReply(data, chat, price, increase) {
  const now = Date.now();
  const lastOnline = sellerLastOnline(data.seed, chat.id, chat, now);
  const offlineMinutes = lastOnline === null ? 0 : (now - lastOnline) / 60000;
  const wait = lastOnline === null ? 0 :
    Math.min(180000, Math.max(5000, Math.round(5000 + (offlineMinutes - 1) * 175000 / 149)));
  const startsAt = now + wait;
  chat.pendingOffer = {price, increase, startsAt, due: startsAt + npcTypingDelay()};
  chat.status = 'waiting';
}

function removeSellerChat(data, id) {
  const chat = sellerChat(data, id);
  if (!chat) return;
  if (!removableSellerStatuses.has(sellerStatus(chat))) throw Error('Сначала заверши торг.');
  // Keep the outcome for this listing, even when the thread is hidden in the inbox.
  chat.hidden = true;
}

function bidToSeller(data, {id, revision, price}) {
  const existing = sellerChat(data, id);
  const chat = existing ? sellerTerms(data, id, revision, ['negotiating']) :
    sellerChatDraft(data.seed, liveMarketCar(data, id));
  if (revision !== chat.revision) throw Error('Открой чат с продавцом заново.');
  const target = chat.counterPrice ?? chat.askingPrice;
  const {min, max} = sellerBidBounds(chat);
  if (!Number.isSafeInteger(price) || price < min || price > max) {
    throw Error('Введи цену от ' + money(min) + ' до ' + money(max) + '.');
  }
  if (!existing) saveSellerChat(data, chat);
  const increase = price - (chat.lastPrice ?? price);
  const meaningfulIncrease = Math.max(100, Math.ceil(chat.askingPrice * .003));
  chat.lastPrice = price;
  const first = chat.revision++ === 0;
  chat.unread = false;
  const smallIncrease = !first && increase < meaningfulIncrease && price < target;
  chat.messages.push({me: true, text: first
    ? sellerLine(chat, 'hello', chat.seller, money(price))
    : sellerLine(chat, smallIncrease ? 'smallBid' : 'bid', money(price))});
  queueSellerReply(data, chat, price, increase);
}

function syncSellerChats(data) {
  const now = Date.now();
  let changed = false;
  if (data.purchaseChats?.some(chat => !sellerChatStarted(chat))) {
    data.purchaseChats = data.purchaseChats.filter(sellerChatStarted);
    changed = true;
  }
  for (const chat of data.purchaseChats ?? []) {
    const pending = chat.pendingOffer;
    if (chat.status !== 'waiting' || !pending || pending.due > now) continue;
    delete chat.pendingOffer;
    if (Math.floor(pending.due / marketRotationMs) !== chat.period) {
      chat.status = 'expired';
      changed = true;
      continue;
    }
    chat.lastActivityAt = pending.due;
    if (pending.accepted) concludeSellerOffer(chat, pending.price);
    else replyAsSeller(chat, pending.price, pending.increase ?? 0);
    chat.unread = true;
    changed = true;
  }
  return changed;
}

function replyAsSeller(chat, price, increase) {
  const target = chat.counterPrice ?? chat.askingPrice;
  if (price >= target) {
    concludeSellerOffer(chat, price);
    return;
  }
  const first = chat.revision === 1;
  if (!first && increase < Math.max(100, Math.ceil(chat.askingPrice * .003))) {
    const final = chat.revision >= sellerTurns;
    chat.status = final ? 'final' : 'negotiating';
    chat.messages.push({me: false, text: sellerLine(chat, final ? 'final' : 'hold', money(price), money(target))});
    return;
  }
  const gap = (target - price) / chat.askingPrice;
  const lift = increase / chat.askingPrice;
  const chance = price < chat.terms.floor ? 0 : first ? .05 :
    Math.min(.86, .09 + Math.max(0, .10 - gap) * 4.4 + lift * 2.8 + chat.terms.flexibility * .08);
  const roll = crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
  if (roll < chance) {
    concludeSellerOffer(chat, price);
  } else {
    const refusal = Math.min(.55, .035 + chat.revision * .025 +
      Math.max(0, (chat.terms.floor - price) / chat.askingPrice) * 2 + (1 - chat.terms.flexibility) * .08);
    if (roll < chance + (1 - chance) * refusal) {
      chat.status = 'refused';
      chat.messages.push({me: false, text: sellerLine(chat, 'no', money(price))});
    } else {
      const concession = Math.floor((target - price) * (.22 + chat.terms.flexibility * .23));
      const lowestCounter = Math.max(chat.terms.floor, price + 1,
        target - (first ? concession : Math.min(concession, increase)));
      const step = chat.askingPrice < 300000 ? 100 : 500;
      // Rounding up gives a natural price without exceeding the computed concession.
      chat.counterPrice = Math.min(target, Math.ceil(lowestCounter / step) * step);
      chat.status = chat.revision >= sellerTurns ? 'final' : 'negotiating';
      const reply = chat.status === 'final' ? 'final' : first ? 'counter' :
        chat.counterPrice === target ? 'hold' : 'next';
      chat.messages.push({me: false, text: sellerLine(chat, reply, money(price), money(chat.counterPrice))});
    }
  }
}

function acceptSellerOffer(data, {id, revision, price}) {
  const chat = sellerTerms(data, id, revision, ['negotiating', 'final']);
  buyCar(data, id, undefined, price, chat.counterPrice);
  chat.messages.push({me: true, text: sellerLine(chat, 'accept', money(chat.counterPrice))});
}

function rejectSellerOffer(data, {id, revision}) {
  const chat = sellerTerms(data, id, revision, ['negotiating', 'final']);
  chat.revision++;
  chat.messages.push({me: true, text: sellerLine(chat, 'reject')});
  chat.unread = false;
  chat.status = 'rejected';
}

function offers(seed, period) {
 const blockStart = period - period % rotationsPerPool;
 return Array.from({length: rotationsPerPool}, (_, offset) => visibleOffers(seed, blockStart + offset)).flat();
}

function compactPrice(amount) {
 if (amount >= 1000000) return (amount / 1000000).toLocaleString('ru-RU', {maximumFractionDigits: 2}) + ' млн';
 return (amount / 1000).toLocaleString('ru-RU') + ' тыс.';
}
function modelTitle(name){
 return name==='Ford Escort' ? 'Ford Escort Turnier (Европа)' : name;
}
// The public admin IDs follow the same append-only catalog order as market offers.
const adminCarCatalog = catalog.map(([name, year], index) => ({id: index + 1, name, year}));

function grantCatalogCars(profile, modelId = null, now = Date.now()) {
  const owned = new Set(profile.cars.map(car => modelTitle(car.name)));
  const grants = modelId === null
    ? adminCarCatalog.filter(({name}) => !owned.has(name))
    : [adminCarCatalog[modelId - 1]];
  for (const {id} of grants) {
    const [name, year, body, mean, engine, gearbox = 'МКПП', fuel = ''] = catalog[id - 1];
    const car = {
      id: '0-' + (id - 1) + '-0-grant-' + crypto.randomUUID(),
      name, year, body, mean, engine, gearbox, fuel,
      price: mean, condition: 1, km: mean < 1200000 ? 150000 : 65000,
      acquiredAt: now
    };
    [car.photo, car.secondPhoto] = listingPhotos(car, profile.seed);
    profile.cars.push(car);
  }
  rememberGarageIndex(profile);
  return grants.length;
}

const carIndexCatalog = catalog.map(([name, year, , price]) => ({name, year, price}))
  .sort((left, right) => left.price - right.price || left.name.localeCompare(right.name, 'ru'));
const indexedModels = new Set(carIndexCatalog.map(car => car.name));

function rememberGarageIndex(profile) {
  const previous = profile.carIndex ?? [];
  const models = new Set(previous);
  // Recover the models still recorded in older saves.
  const recorded = [
    ...profile.cars.map(car => car.name),
    ...(profile.history ?? []).map(trade => trade.name),
    ...Object.keys(profile.tradeAnalytics?.models ?? {})
  ];
  for (const name of recorded) {
    const model = modelTitle(name);
    if (indexedModels.has(model)) models.add(model);
  }
  const earnedPlatinum = !hasPlatinumIndex(profile) && carIndexCatalog.every(car => models.has(car.name));
  if (models.size === previous.length && !earnedPlatinum) return false;
  profile.carIndex = [...models];
  if (earnedPlatinum) {
    profile.indexPlatinum = true;
    profile.indexCompletedAt = Date.now();
    profile.indexCelebrationPending = true;
  }
  return true;
}

function hasPlatinumIndex(profile) {
  return profile?.indexPlatinum === true;
}

function claimIndexCelebration(profile, completedAt) {
  if (!hasPlatinumIndex(profile) || profile.indexCelebrationPending !== true ||
      profile.indexCompletedAt !== completedAt) return false;
  delete profile.indexCelebrationPending;
  return true;
}

function catalogPictures(name) {
 const index = catalog.findIndex(model => model[0] === modelTitle(name));
 const photos = serverPhotos ?? {carPhotos, extraCarPhotos};
 return {index, files: index < 0 ? [] : [...photos.carPhotos[index], ...(photos.extraCarPhotos[index] ?? [])]};
}

function listingPhotos(car, playerSeed) {
 const {index, files} = catalogPictures(car.name);
 if (index < 0) return [];
 const stored = [car.photo, car.secondPhoto].filter(file => files.includes(file));
 const [period,,occurrence=0]=car.id.split('-').map(Number);
 const seed=playerSeed ^ Math.imul(period, 0x9e3779b1) ^ Math.imul(index+1, 0x85ebca77);
 const roll=random(seed);
 roll();
 const ordered=shuffle(files,roll);
 const start=occurrence % ordered.length;
 return [...new Set([...stored,...ordered.slice(start),...ordered.slice(0,start)])].slice(0,2);
}
function listingPhoto(car, playerSeed) {
 return listingPhotos(car, playerSeed)[0] ?? null;
}
function engineLabel(engine) {
 return engine === 'электро' ? 'Электро' : engine + ' л';
}
// Покупатели приходят по расписанию, сохранённому вместе с объявлением.
function waitRange(car, price) {
  const premium = Math.max(0, (price - car.mean) / car.mean);
  if (premium > 0.5) return null;
  const min = premium <= .2 ? 60 + 600*premium : 180 + 400*(premium-.2);
  const max = premium <= .2 ? 180 + 600*premium : 300 + 600*(premium-.2);
  return {min,max};
}
function schedule(car, price) {
  const ad = {price, demandVersion:1, seed:crypto.getRandomValues(new Uint32Array(1))[0]};
  const range = waitRange(car, price);
  if (!range) return ad;
  const {min,max} = range;
  const delay = () => Math.round(min + Math.random()*(max-min))*1000;
  ad.first = Date.now() + delay();
  ad.interval = delay();
  return ad;
}
function buyerOfferForRound(car, round, index = 0) {
  const ad = car.ad;
  const roll = random(ad.seed ^ Math.imul(round + 1, 2654435761) ^ Math.imul(index, 2246822519));
  const type = roll();
  let percent = 100;
  if (type < .35) percent = 78 + Math.floor(roll() * 11);
  else if (type < .85) percent = 89 + Math.floor(roll() * 8);
  const premium = Math.max(0, (ad.price - car.mean) / car.mean);
  percent += (100-percent)*premium*1.6;
  const bid = Math.min(ad.price, Math.round(car.mean * percent / 100));
  // Надбавка масштабируется относительно стоимости автомобиля.
  const span = Math.round(car.mean * (0.25 + 0.05 * roll()));
  const limit = Math.min(Math.round(car.mean * (1.18 - .30*premium)), bid + span);
  return {round, bid, limit, premium};
}
function probability(price, offer, askingPrice) {
  if (price > askingPrice) return 0;
  if (price <= offer.bid) return 100;
  if (price >= offer.limit) return 0;
  const t = (price - offer.bid) / (offer.limit - offer.bid);
  const smooth = t*t*(3-2*t);
  return Math.round(1000*(1-smooth)**(1+2*(offer.premium || 0)))/10;
}
const buyers=['Андрей','Наталья','Дмитрий','Ольга','Антон','Сергей','Ирина'];
const phrases={
  hello:[
    (c,p)=>'Здравствуйте! Я по поводу вашей машины '+c+'. Заберу её сейчас за '+p+'.',
    (c,p)=>'Добрый день! Увидел объявление о продаже '+c+'. Готов предложить '+p+'. Договоримся?',
    (c,p)=>'Здравствуйте! Меня интересует '+c+'. Если устроит '+p+', могу забрать сегодня.',
    (c,p)=>'Добрый вечер! Подскажите, '+c+' ещё продаётся? Моё предложение — '+p+'.'
  ],
  accept:[()=>'Здравствуйте, я согласен!',()=>'Хорошо, договорились. Цена меня устраивает.',()=>'Согласен, машина ваша.'],
  counter:[p=>'Я готов продать за '+p+'. Вас устроит такая цена?',p=>'Моя цена — '+p+'. Что скажете?',p=>'Предлагаю сойтись на '+p+'. Подойдёт?'],
  yes:[p=>'Договорились, беру за '+p+'!',p=>'Отлично, '+p+' меня устраивает. Забираю.',p=>'По рукам! Перевожу '+p+'.'],
  no:[()=>'Для меня это дороговато. Спасибо за ответ!',()=>'За такую сумму пока не готов взять. Удачи с продажей!',()=>'Пожалуй, поищу другой вариант. Спасибо!'],
  expired:[
    ()=>'Спасибо! Машина уже не нужна, нашёл другой вариант.',
    ()=>'Моё предложение уже не актуально. Спасибо и удачи с продажей!',
    ()=>'Уже договорился о покупке другой машины. Спасибо!'
  ],
  expiredWithoutReply:[
    ()=>'Машина уже не нужна, нашёл другой вариант.',
    ()=>'Снимаю своё предложение. Оно уже не актуально.',
    ()=>'Уже договорился о покупке другой машины.'
  ]
};
const labels={rejected:'Вы отказались',soldElsewhere:'Продано другому покупателю',open:'Торг открыт',sold:'Сделка завершена',declined:'Покупатель отказался',expired:'Предложение истекло'};
const buyerOfferLifetimeMs = 10 * 60 * 1000;
const legacyBuyerOfferLifetimeMs = 30 * 60 * 1000;
function line(type,seq,...args){const list=phrases[type];return list[seq%list.length](...args)}
// Число покупателей и задержки воспроизводятся после перезапуска.
function buyerArrivalOffsets(ad, round) {
  if (round >= 2) return [0];
  const roll = random(ad.seed ^ Math.imul(round + 1, 3266489917) ^ 0x7ad31e);
  roll();
  const group = roll();
  const offsets = [0];
  if (group < .40) offsets.push(5000 + Math.floor(roll()*10001));
  if (round === 0 && group < .10) offsets.push(16000 + Math.floor(roll()*9001));
  return offsets;
}

function arrivals(car, time) {
  const ad = car.ad;
  if (!ad?.interval || time < ad.first || ad.price > car.mean * 1.5) return null;
  const latest = Math.floor((time - ad.first) / ad.interval);
  // Учитываем время между началом волны и отправкой самого позднего сообщения.
  const earliest = Math.floor((time - ad.first - buyerOfferLifetimeMs - 31000) / ad.interval);
  for (let round = Math.max(0, earliest, ad.lastChat ?? 0); round <= latest; round++) {
    if (round === ad.closed) continue;
    const startedAt = ad.first + round * ad.interval;
    const offsets = buyerArrivalOffsets(ad, round);
    const delivered = ad.lastChat === round ? (ad.delivered ?? 1) : 0;
    const due = offsets.filter(offset => startedAt + offset <= time).length;
    if (due > delivered) return {round, delivered, due, startedAt, offsets};
  }
  return null;
}

function buyerFarewell(thread) {
  const type = thread.messages.some(message => message.me) ? 'expired' : 'expiredWithoutReply';
  return line(type, thread.seq);
}

function expireBuyerThread(thread) {
  if (thread.messages.length) {
    thread.messages.push({me:false, text:buyerFarewell(thread)});
    thread.unread = true;
  }
  thread.status = 'expired';
  delete thread.pendingReply;
}

function syncBuyerExpirations(data, now) {
  let changed = false;
  for (const thread of data.chats) {
    if (thread.status === 'expired' && Number.isSafeInteger(thread.seq)) {
      const last = thread.messages.at(-1);
      if (last && !last.me && last.text === line('expired', thread.seq)) {
        const text = buyerFarewell(thread);
        if (last.text !== text) {
          last.text = text;
          changed = true;
        }
      }
    }
    if (thread.status !== 'open') continue;
    const ad = data.cars.find(car => car.id === thread.car)?.ad;
    if (!ad) {
      expireBuyerThread(thread);
      changed = true;
      continue;
    }
    if (!Number.isFinite(thread.offeredAt)) {
      const firstMessageAt = thread.pendingReply?.first ? thread.pendingReply.due :
        thread.lastActivityAt ?? ad.first + thread.offer.round * ad.interval;
      const offeredAt = Number.isFinite(thread.expiresAt) ? thread.expiresAt - legacyBuyerOfferLifetimeMs : firstMessageAt;
      thread.offeredAt = Number.isFinite(offeredAt) ? offeredAt : now;
      changed = true;
    }
    const expiresAt = thread.offeredAt + buyerOfferLifetimeMs;
    if (thread.expiresAt !== expiresAt) {
      thread.expiresAt = expiresAt;
      changed = true;
    }
    if (!thread.pendingReply && expiresAt <= now) {
      expireBuyerThread(thread);
      changed = true;
    }
  }
  return changed;
}
function syncChats(data){
  data.chats ??= [];
  const now = Date.now();
  let changed = syncSellerChats(data);
  if (syncBuyerReplies(data, now)) changed = true;
  if (syncBuyerExpirations(data, now)) changed = true;
  for(const car of data.cars){
    if(!car.ad)continue;
    if (!car.ad.demandVersion) {
      for (const chat of data.chats) {
        if (chat.car === car.id && chat.status === 'open') expireBuyerThread(chat);
      }
      car.ad = schedule(car, car.ad.price);
      changed = true;
    }
    const model = modelTitle(car.name)+', '+car.year;
    const ad = car.ad;
    for (let batch = arrivals(car, now); batch; batch = arrivals(car, now)) {
      if (!batch.delivered) ad.groupStart = data.nextChat ?? 0;
      const groupStart = ad.groupStart ?? data.nextChat ?? 0;
      for (let index = batch.delivered; index < batch.due; index++) {
        const seq = data.nextChat ?? 0;
        const startsAt = batch.startedAt + batch.offsets[index];
        const duration = npcTypingDelay(random(ad.seed ^ Math.imul(batch.round + 1, 0x85ebca77) ^ index)());
        const due = startsAt + duration;
        const expiresAt = due + buyerOfferLifetimeMs;
        if (expiresAt <= now) continue;
        const offer = buyerOfferForRound(car, batch.round, index);
        const buyer = buyers[(groupStart + index) % buyers.length];
        const thread = {id:'c'+seq, seq, car:car.id, model, buyer, offer, status:'open', unread:false, messages:[],
          photo: listingPhoto(car, data.seed), offeredAt: due, expiresAt};
        data.nextChat = seq + 1;
        if (due > now) thread.pendingReply = {first: true, startsAt, due};
        else firstBuyerMessage(thread, due);
        data.chats.push(thread);
      }
      ad.lastChat = batch.round;
      ad.delivered = batch.due;
      changed = true;
    }
  }
  return changed;
}

function firstBuyerMessage(thread, at) {
  thread.messages.push({me:false,text:line('hello',thread.seq,thread.model,money(thread.offer.bid))});
  thread.unread = true;
  thread.lastActivityAt = at;
}

function syncBuyerReplies(data, now) {
  const ready = data.chats.filter(thread => thread.pendingReply?.due <= now)
    .sort((a, b) => a.pendingReply.due - b.pendingReply.due);
  for (const thread of ready) {
    const pending = thread.pendingReply;
    delete thread.pendingReply;
    if (thread.status !== 'open') continue;
    const car = data.cars.find(item => item.id === thread.car);
    if (!car?.ad) expireBuyerThread(thread);
    else if (pending.first) firstBuyerMessage(thread, pending.due);
    else {
      finishBuyerReply(data, thread, car, pending.price);
      thread.unread = true;
      thread.lastActivityAt = pending.due;
    }
  }
  return ready.length > 0;
}
const trainingReward = 5000;

function needsTraining(profile, period = slot()) {
  if (profile.cars.length) return false;
  const sold = new Set(profile.sold);
  return !visibleOffers(profile.seed, period).some(car => !sold.has(car.id) && sellerPrice(profile, car) <= profile.balance);
}

function trainingOffers(profile) {
  const round = profile.trainingRound ?? 0;
  const seed = profile.seed ^ 0x379b2435;
  const roll = random(seed ^ Math.imul(round + 1, 0x85ebca77));
  const listings = shuffle(offers(seed, round).filter(car => car.band === 0), roll);
  const bargain = listings.find(car => car.price < car.mean);
  const others = listings.filter(car => car.price >= car.mean).slice(0, 3);
  return shuffle([bargain, ...others], roll);
}

function finishTraining(profile, round, listingId, period = slot()) {
  if ((profile.trainingRound ?? 0) !== round || !needsTraining(profile, period)) return false;
  const selectedOffer = trainingOffers(profile).find(car => car.id === listingId);
  if (!selectedOffer || selectedOffer.price >= selectedOffer.mean) return false;
  profile.balance += trainingReward;
  profile.trainingRound = round + 1;
  return true;
}

const startingBalance = 100000;

function publishCar(data, id, price) {
  if (!Number.isSafeInteger(price) || price < 1 || price > 999999999999999) throw Error('Введите цену целыми рублями.');
  const car = data.cars.find(c => c.id === id);
  if (!car) throw Error('Машина уже продана.');
  if (car.marketId) throw Error('Сначала сними объявление с рынка игроков.');
  if (data.premium?.exhibition?.carId === id) throw Error('Сначала сними машину с выставки.');
  if (car.ad && car.ad.price === price) return 'Цена уже указана в объявлении.';
  for (const chat of data.chats) {
    if (chat.car === id && chat.status === 'open') expireBuyerThread(chat);
  }
  car.ad = schedule(car, price);
  return car.ad.interval ? 'Цена сохранена. Покупатели напишут во вкладку «Чат».' : 'Наценка выше 50%. Чтобы получать предложения, снизьте цену.';
}
function refuseSale(data, id) {
  const t=data.chats.find(chat=>chat.id===id);
  if(t?.status!=='open' || t.expiresAt <= Date.now()) throw Error('Предложение уже закрыто.');
  if (t.pendingReply) throw Error('Дождись ответа покупателя.');
  const replies=['Спасибо за предложение. Пока поищу покупателя с другой ценой.',
    'За эту сумму продавать не буду. Спасибо за интерес!',
    'Спасибо, но ваше предложение мне не подходит.'];
  t.messages.push({me:true,text:replies[t.seq%replies.length]});
  t.unread=false;
  t.status='rejected';
}
function replyToBuyer(data, id, price, displayedBid) {
  const t=data.chats.find(c=>c.id===id), car=t&&data.cars.find(c=>c.id===t.car);
  const startsAt = Date.now();
  if(!car?.ad || t.status!=='open' || t.expiresAt <= startsAt) throw Error('Покупатель уже завершил этот диалог.');
  if(t.pendingReply) throw Error('Дождись ответа покупателя.');
  if(price!==null&&(!Number.isSafeInteger(price)||price<1))throw Error('Введите целую положительную сумму.');
  const offer=t.offer;
  if(displayedBid!==null && displayedBid!==offer.bid) throw Error('Ставка изменилась. Проверь новое предложение покупателя.');
  t.messages.push({me:true,text:price===null?line('accept',t.seq):price===t.lastPrice?'Моя цена прежняя — '+money(price)+'.':line('counter',t.seq,money(price))});
  if (price !== null) t.lastPrice=price;
  t.unread=false;
  t.pendingReply = {price, startsAt, due: startsAt + npcTypingDelay()};
}

function finishBuyerReply(data, t, car, price) {
  const offer = t.offer;
  const sale = price ?? offer.bid;
  if(price!==null&&Math.random()*100>=probability(price,offer,car.ad.price)){
    const ceiling = Math.min(price - 1, offer.limit, car.ad.price);
    if (price <= car.ad.price && !t.raised && ceiling > offer.bid && Math.random() < 0.6) {
      offer.bid += Math.round((ceiling - offer.bid) / 2);
      t.raised = true;
      t.messages.push({me:false,text:'Могу немного добавить. За '+money(offer.bid)+' договоримся?'});
      return;
    }
    t.status='declined';t.messages.push({me:false,text:line('no',t.seq)});return;
  }
  t.messages.push({me:false,text:line('yes',t.seq,money(sale))});
  t.status='sold';t.profit=sale-car.price;t.sale=sale;
  completeCarSale(data, car, sale);
}

function playerMarketNet(price) {
  return price - Math.ceil(price * 3 / 100);
}

function addTradeResult(analytics, {name, paid, sale, duration}) {
  const profit = sale - paid;
  const model = Object.hasOwn(analytics.models, name) ? analytics.models[name] : null;
  const result = model ?? {sales: 0, profit: 0, timedSales: 0, totalDuration: 0};
  result.sales++;
  result.profit += profit;
  if (Number.isFinite(duration) && duration >= 0) {
    result.timedSales++;
    result.totalDuration += duration;
  }
  Object.defineProperty(analytics.models, name, {value: result, enumerable: true, writable: true, configurable: true});
  analytics.sales++;
  analytics.revenue += sale;
  analytics.cost += paid;
  if (profit > 0) analytics.gains += profit;
  if (profit < 0) analytics.losses -= profit;
}

function seasonTradeAnalytics(data) {
  if (data.tradeAnalytics) return data.tradeAnalytics;
  const history = data.history ?? [];
  const analytics = {models: {}, sales: 0, revenue: 0, cost: 0,
    gains: 0, losses: 0, legacySales: history.length};
  for (const trade of history) addTradeResult(analytics, trade);
  return analytics;
}

function completeCarSale(data, car, sale) {
  const analytics = seasonTradeAnalytics(data);
  const duration = Number.isSafeInteger(car.acquiredAt) ? Math.max(0, Date.now() - car.acquiredAt) : null;
  const trade = {name: car.name, paid: car.price, sale};
  addTradeResult(analytics, {...trade, duration});
  data.tradeAnalytics = analytics;
  for(const other of data.chats) {
    if(other.car===car.id && other.status==='open') other.status='soldElsewhere';
  }
  data.balance+=sale;data.cars=data.cars.filter(c=>c.id!==car.id);
  data.sold=(data.sold||[]).filter(key=>key.startsWith(slot()+'-'));data.sold.push(car.id);
  data.completedDeals = (data.completedDeals ?? data.history?.length ?? 0) + 1;
  data.history=[...(data.history||[]),trade].slice(-30);
}


function buyCar(data, id, photograph, expectedPrice, counterPrice) {
  const car = liveMarketCar(data, id);
  const price = counterPrice ?? sellerPrice(data, car);
  if (expectedPrice !== undefined && expectedPrice !== price) throw Error('Цена изменилась. Проверь сумму покупки.');
  if (data.balance < price) throw Error('Недостаточно денег.');
  if (photograph != null && photograph !== car.photo) throw Error('Фото объявления обновилось.');
  data.balance -= price;
  car.price = price;
  car.acquiredAt = Date.now();
  data.cars.push(car);
  const thread = sellerChat(data, id);
  if (thread) {
    thread.status = 'purchased';
    thread.unread = false;
    delete thread.pendingOffer;
    thread.purchasePrice = price;
    thread.revision++;
  }
}

function applyGameAction(data, action, args) {
  switch (action) {
    case 'buy': return buyCar(data, args.id, args.photo, args.price);
    case 'openSellerChat': return openSellerChat(data, args.id);
    case 'removeSellerChat': return removeSellerChat(data, args.id);
    case 'sellerBid': return bidToSeller(data, args);
    case 'acceptSellerOffer': return acceptSellerOffer(data, args);
    case 'rejectSellerOffer': return rejectSellerOffer(data, args);
    case 'publish': return publishCar(data, args.id, args.price);
    case 'unpublish': {
      const car = data.cars.find(item => item.id === args.id);
      if (!car?.ad) throw Error('Объявление уже снято.');
      delete car.ad;
      for (const chat of data.chats) {
        if (chat.car === car.id && chat.status === 'open') expireBuyerThread(chat);
      }
      return 'Объявление снято с авторынка.';
    }
    case 'refuse': return refuseSale(data, args.id);
    case 'reply': {
      if (!Number.isSafeInteger(args.bid) || args.bid < 1) throw Error('Открой предложение покупателя заново.');
      return replyToBuyer(data, args.id, args.price, args.bid);
    }
    case 'readChat': {
      const chat = data.chats.find(row => row.id === args.id) ?? sellerChat(data, args.id);
      if (!chat || (args.messageCount !== undefined && args.messageCount !== chat.messages.length)) return false;
      chat.unread = false;
      return true;
    }
    case 'removeExpiredChats': {
      const count = data.chats.length;
      data.chats = data.chats.filter(chat => chat.status !== 'expired');
      return count - data.chats.length;
    }
    case 'removeChat':
      data.chats = data.chats.filter(chat => chat.id !== args.id || chat.status === 'open');
      return;
    case 'claimFirstRunGuide':
      if (data.firstRunGuideSeen) return false;
      data.firstRunGuideSeen = true;
      return true;
    case 'training': return finishTraining(data, args.round, args.id);
    default: throw Error('Неизвестное действие.');
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {startingBalance, applyGameAction, syncChats, offers, slot, arrivals, completeCarSale, listingPhoto, listingPhotos, marketBands, visibleOffers, catalogPictures, playerMarketNet, seasonTradeAnalytics, rememberGarageIndex, hasPlatinumIndex, adminCarCatalog, grantCatalogCars};
  module.exports.claimIndexCelebration = claimIndexCelebration;
}
