/* Generated from schema60-contract.json; Ajv 8.20.0, MIT (vendor/AJV-8.20.0-LICENSE.txt). */
(function(root){
'use strict';
const validate=(function(){const module={exports:{}};
"use strict";
module.exports = validate10;
module.exports.default = validate10;
const schema11 = {"title":"Единый контракт Нового города — ТЭП 0.60","type":"object","properties":{"opt":{"title":"Параметры проекта","type":"object","properties":{"name":{"title":"Наименование ЖК","type":"string"},"region":{"title":"Регион расчёта","enum":["tver","batino","vladimir","cherepovets","saratov","nn","yaroslavl","samara"]},"stage":{"title":"Стадия расчёта","enum":["pd","dpt"]},"scope":{"title":"Разделение земельных участков","enum":["shared","separate"]},"contour":{"title":"Расчётный контур","type":["string","null"],"enum":["lot","quarter","micro",null]}},"required":["name","region","stage","scope"],"additionalProperties":true},"shared":{"title":"Общие ТЭП","type":"object","properties":{"area":{"title":"Площадь квартир","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"sales":{"title":"Реализуемая площадь","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"commercial":{"title":"Площадь коммерции","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"gfa":{"title":"Надземная площадь","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"footprint":{"title":"Пятно зданий","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"land":{"title":"Площадь ЗУ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"green":{"title":"Озеленение","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"kids":{"title":"Детские площадки","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"sport":{"title":"Спортивные площадки","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"rest":{"title":"Площадки отдыха","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"utility":{"title":"Хозяйственные площадки","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"apartments":{"title":"Квартиры","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кв.","min":0,"max":9007199254740991,"integer":true}},"population":{"title":"Жители","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"чел.","min":0,"max":9007199254740991,"integer":true}},"long":{"title":"Длительная парковка","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"short":{"title":"Гостевая парковка","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"longIn":{"title":"Длительные места в ЗУ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"shortIn":{"title":"Гостевые места в ЗУ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"publicNeed":{"title":"Потребность коммерции в парковке","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"publicActual":{"title":"Места коммерции","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"publicIn":{"title":"Места коммерции в ЗУ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"ev":{"title":"Зарядные места","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"doo":{"title":"Места ДОУ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"мест","min":0,"max":9007199254740991,"integer":true}},"school":{"title":"Места школ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"мест","min":0,"max":9007199254740991,"integer":true}},"historicNeed":{"title":"Потребность исторической зоны в парковке","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"historicActual":{"title":"Места исторической зоны","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"unclassified":{"title":"Неклассифицированная парковка","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"ageDoo":{"title":"Дошкольники","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"чел.","min":0,"max":9007199254740991,"integer":true}},"ageSchool":{"title":"Школьники","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"чел.","min":0,"max":9007199254740991,"integer":true}},"ageSenior":{"title":"Дети 16–18 лет","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"чел.","min":0,"max":9007199254740991,"integer":true}},"electric":{"title":"Места для электромобилей","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"floors":{"title":"Этажность","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"эт.","min":1,"max":1000,"integer":true}},"height":{"title":"Высота здания","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м","min":0,"max":9007199254740991,"integer":false}}},"required":[],"additionalProperties":true},"houses":{"title":"Дома","type":"array","items":{"title":"Дом","type":"object","properties":{"name":{"title":"Название дома","type":"string"},"method":{"title":"Вид исходных ТЭП","type":["string","null"],"enum":["direct","mix",null]},"area":{"title":"Площадь квартир","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"sales":{"title":"Реализуемая площадь","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"commercial":{"title":"Площадь коммерции","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"gfa":{"title":"Надземная площадь","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"footprint":{"title":"Пятно зданий","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"land":{"title":"Площадь ЗУ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"green":{"title":"Озеленение","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"kids":{"title":"Детские площадки","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"sport":{"title":"Спортивные площадки","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"rest":{"title":"Площадки отдыха","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"utility":{"title":"Хозяйственные площадки","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"apartments":{"title":"Квартиры","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кв.","min":0,"max":9007199254740991,"integer":true}},"population":{"title":"Жители","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"чел.","min":0,"max":9007199254740991,"integer":true}},"long":{"title":"Длительная парковка","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"short":{"title":"Гостевая парковка","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"longIn":{"title":"Длительные места в ЗУ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"shortIn":{"title":"Гостевые места в ЗУ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"publicNeed":{"title":"Потребность коммерции в парковке","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"publicActual":{"title":"Места коммерции","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"publicIn":{"title":"Места коммерции в ЗУ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"ev":{"title":"Зарядные места","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"doo":{"title":"Места ДОУ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"мест","min":0,"max":9007199254740991,"integer":true}},"school":{"title":"Места школ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"мест","min":0,"max":9007199254740991,"integer":true}},"historicNeed":{"title":"Потребность исторической зоны в парковке","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"historicActual":{"title":"Места исторической зоны","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"unclassified":{"title":"Неклассифицированная парковка","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"ageDoo":{"title":"Дошкольники","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"чел.","min":0,"max":9007199254740991,"integer":true}},"ageSchool":{"title":"Школьники","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"чел.","min":0,"max":9007199254740991,"integer":true}},"ageSenior":{"title":"Дети 16–18 лет","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"чел.","min":0,"max":9007199254740991,"integer":true}},"electric":{"title":"Места для электромобилей","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"floors":{"title":"Этажность","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"эт.","min":1,"max":1000,"integer":true}},"height":{"title":"Высота здания","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м","min":0,"max":9007199254740991,"integer":false}},"mix":{"title":"Квартирография","type":["array","null"],"items":{"title":"Строка квартирографии","type":"object","properties":{"name":{"title":"Тип квартиры","type":["string","null"]},"count":{"title":"Число квартир","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"шт.","min":0,"max":9007199254740991,"integer":true}},"avg":{"title":"Средняя площадь квартиры","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}}},"required":[],"additionalProperties":true},"minItems":0,"maxItems":1000}},"required":["name"],"additionalProperties":true},"minItems":1,"maxItems":1000},"planning":{"title":"Концепция","type":["object","null"],"properties":{"site":{"title":"Концепция ЗУ","type":["object","null"],"properties":{"cad":{"title":"Кадастровый номер","type":["string","null"]},"gpzu":{"title":"ГПЗУ / реквизиты","type":["string","null"]},"pzz":{"title":"ПЗЗ / реквизиты","type":["string","null"]},"regStatus":{"title":"Статус градостроительного регламента","type":["string","null"]},"land":{"title":"Площадь участка","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"excluded":{"title":"Исключаемая площадь","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"roads":{"title":"Проезды","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"%","min":0,"max":100,"integer":false}},"green":{"title":"Озеленение","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"%","min":0,"max":100,"integer":false}},"reserve":{"title":"Резерв территории","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"perPlace":{"title":"Площадь наземного места","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"kpd":{"title":"КПЗ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"д. ед.","min":0,"max":9007199254740991,"integer":false}},"kz":{"title":"Кз","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"%","min":0,"max":100,"integer":false}},"floors":{"title":"Максимальная этажность","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"эт.","min":0,"max":1000,"integer":true}},"density":{"title":"Предельная плотность населения","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"чел./га","min":0,"max":9007199254740991,"integer":false}},"parkPerFlat":{"title":"Парковки на квартиру","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":false}},"publicPark":{"title":"Парковка коммерции","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"parkCap":{"title":"Предельная вместимость стоянки","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м/м","min":0,"max":9007199254740991,"integer":true}},"commPer24":{"title":"Удельная площадь коммерции на место","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²/м/м","min":0,"max":9007199254740991,"integer":false}},"dooRate55":{"title":"ДОУ на 1000 жителей","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"мест/1000 чел.","min":0,"max":1000,"integer":false}},"schoolRate55":{"title":"Школа на 1000 жителей","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"мест/1000 чел.","min":0,"max":1000,"integer":false}},"maxFootprint":{"title":"Предельное пятно","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"cases":{"title":"Варианты концепции","type":["array","null"],"items":{"title":"Вариант","type":"object","properties":{"kz":{"title":"Кз","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"%","min":0,"max":100,"integer":false}},"floors":{"title":"Этажность","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"эт.","min":1,"max":1000,"integer":true}},"eff":{"title":"Доля жилья","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"%","min":0,"max":100,"integer":false}},"avg":{"title":"Средняя площадь квартиры","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"comm":{"title":"Доля коммерции","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"%","min":0,"max":100,"integer":false}},"people":{"title":"Жителей на квартиру","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"чел./кв.","min":0,"max":9007199254740991,"integer":false}},"under":{"title":"Доля подземных парковок","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"%","min":0,"max":100,"integer":false}}},"required":[],"additionalProperties":true},"minItems":0,"maxItems":100}},"required":[],"additionalProperties":true}},"required":[],"additionalProperties":true},"gip":{"title":"ГИП","type":["object","null"],"properties":{"land":{"title":"Паспорт ЗУ","type":["object","null"],"properties":{"cad":{"title":"Кадастровый номер","type":["string","null"]},"gpzu":{"title":"ГПЗУ / реквизиты","type":["string","null"]},"pzz":{"title":"ПЗЗ / реквизиты","type":["string","null"]},"regStatus":{"title":"Статус градостроительного регламента","type":["string","null"]},"land":{"title":"Площадь ЗУ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"maxKz":{"title":"Кз","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"%","min":0,"max":100,"integer":false}},"maxKpd":{"title":"КПЗ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"д. ед.","min":0,"max":9007199254740991,"integer":false}},"maxFloors":{"title":"Максимальная этажность","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"эт.","min":0,"max":1000,"integer":true}},"maxHeight":{"title":"Максимальная высота","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м","min":0,"max":9007199254740991,"integer":false}},"minArea":{"title":"Минимальная площадь ЗУ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"maxArea":{"title":"Максимальная площадь ЗУ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}}},"required":[],"additionalProperties":true}},"required":[],"additionalProperties":true},"rso32":{"title":"Расчётные контуры РСО","type":["object","null"],"properties":{"profiles":{"title":"Контуры РСО","type":"array","items":{"title":"Контур","type":"object","properties":{"label":{"title":"Название контура","type":["string","null"]},"scope":{"title":"Разрез расчёта","enum":["project","detail"]},"detail":{"title":"Группа из нагрузок","type":["string","null"]},"systems":{"title":"Системы","type":"object","properties":{"power":{"title":"Электроснабжение","type":"object","properties":{"mode":{"title":"Режим расчёта","enum":["","auto","linked","manual","na","vk","mix56",null]},"tu":{"title":"Лимит ТУ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кВт","min":0,"max":9007199254740991,"integer":false}},"requested34":{"title":"Запрашиваемая нагрузка","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кВт","min":0,"max":9007199254740991,"integer":false}},"p":{"title":"Максимальная активная мощность","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кВт","min":0,"max":9007199254740991,"integer":false}},"pExtra":{"title":"Прочая одновременная мощность","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кВт","min":0,"max":9007199254740991,"integer":false}},"pFire":{"title":"Мощность в режиме Пожар","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кВт","min":0,"max":9007199254740991,"integer":false}},"pf":{"title":"cos φ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"д. ед.","min":0,"max":1,"integer":false}},"u":{"title":"Линейное напряжение","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"В","min":0,"max":9007199254740991,"integer":false}},"org":{"title":"Организация","type":["string","null"]},"point":{"title":"Точка подключения","type":["string","null"]},"basis":{"title":"Основание расчёта","type":["string","null"]},"tuRef":{"title":"Реквизиты ТУ","type":["string","null"]},"basis34":{"title":"Обоснование запрашиваемой нагрузки","type":["string","null"]},"tuIssued66":{"title":"Дата выдачи ТУ (ДД.ММ.ГГГГ)","type":"string"},"tuUntil66":{"title":"ТУ действуют по (ДД.ММ.ГГГГ)","type":"string"},"tuOrg66":{"title":"Организация по ТУ","type":"string"},"tuPoint66":{"title":"Граница по ТУ","type":"string"},"tuUnit66":{"title":"Единица документа ТУ","type":"string"},"tuRegime66":{"title":"Режим по ТУ","type":"string"}},"required":[],"additionalProperties":true},"water":{"title":"Водоснабжение","type":"object","properties":{"mode":{"title":"Режим расчёта","enum":["","auto","linked","manual","na","vk","mix56",null]},"tu":{"title":"Лимит ТУ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³/сут ХВС","min":0,"max":9007199254740991,"integer":false}},"requested34":{"title":"Запрашиваемая нагрузка","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³/сут ХВС","min":0,"max":9007199254740991,"integer":false}},"res":{"title":"Среднесуточная вода для жилья","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³/сут","min":0,"max":9007199254740991,"integer":false}},"hot":{"title":"ГВС жилья","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³/сут","min":0,"max":9007199254740991,"integer":false}},"other":{"title":"Вода остальных потребителей","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³/сут","min":0,"max":9007199254740991,"integer":false}},"otherHot":{"title":"В том числе ГВС других потребителей","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³/сут","min":0,"max":9007199254740991,"integer":false}},"irr":{"title":"Полив","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³/сут","min":0,"max":9007199254740991,"integer":false}},"nfix":{"title":"Приборы ввода ХВС","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"шт.","min":0,"max":9007199254740991,"integer":true}},"nfixH":{"title":"Приборы ввода ГВС","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"шт.","min":0,"max":9007199254740991,"integer":true}},"hHour":{"title":"Пик ГВС","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³/ч","min":0,"max":9007199254740991,"integer":false}},"hSec":{"title":"Пик ГВС","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/с","min":0,"max":9007199254740991,"integer":false}},"dayMax":{"title":"Максимальный суточный расход ХВС","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³/сут","min":0,"max":9007199254740991,"integer":false}},"wh":{"title":"Часовой максимум ХВС","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³/ч","min":0,"max":9007199254740991,"integer":false}},"ws":{"title":"Секундный максимум ХВС","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/с","min":0,"max":9007199254740991,"integer":false}},"org":{"title":"Организация","type":["string","null"]},"point":{"title":"Точка подключения","type":["string","null"]},"basis":{"title":"Основание расчёта","type":["string","null"]},"tuRef":{"title":"Реквизиты ТУ","type":["string","null"]},"basis34":{"title":"Обоснование запрашиваемой нагрузки","type":["string","null"]},"water56":{"title":"Профили потребителей воды","type":"array","items":{"title":"Группа расхода воды","type":"object","properties":{"U":{"title":"Потребители","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"ед.","min":1,"max":9007199254740991,"integer":true}},"Nt":{"title":"Приборы общей воды","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"шт.","min":0,"max":9007199254740991,"integer":true}},"Nc":{"title":"Приборы ХВС","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"шт.","min":0,"max":9007199254740991,"integer":true}},"Nh":{"title":"Приборы ГВС","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"шт.","min":0,"max":9007199254740991,"integer":true}},"dt":{"title":"Среднесуточная общая вода","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/(ед.·сут)","min":0,"max":9007199254740991,"integer":false}},"dc":{"title":"Среднесуточная холодная вода","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/(ед.·сут)","min":0,"max":9007199254740991,"integer":false}},"dh":{"title":"Среднесуточная горячая вода","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/(ед.·сут)","min":0,"max":9007199254740991,"integer":false}},"st":{"title":"Секундный общий приборный расход","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/с","min":0,"max":9007199254740991,"integer":false}},"sc":{"title":"Секундный приборный расход ХВС","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/с","min":0,"max":9007199254740991,"integer":false}},"sh":{"title":"Секундный приборный расход ГВС","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/с","min":0,"max":9007199254740991,"integer":false}},"ht":{"title":"Макс. час. общий расход на потребителя","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/(ед.·ч)","min":0,"max":9007199254740991,"integer":false}},"hc":{"title":"Макс. час. расход ХВС на потребителя","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/(ед.·ч)","min":0,"max":9007199254740991,"integer":false}},"hh":{"title":"Макс. час. расход ГВС на потребителя","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/(ед.·ч)","min":0,"max":9007199254740991,"integer":false}},"qt":{"title":"Часовой общий приборный расход","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/ч","min":0,"max":9007199254740991,"integer":false}},"qc":{"title":"Часовой приборный расход ХВС","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/ч","min":0,"max":9007199254740991,"integer":false}},"qh":{"title":"Часовой приборный расход ГВС","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/ч","min":0,"max":9007199254740991,"integer":false}}},"required":[],"additionalProperties":true},"minItems":0,"maxItems":20},"water34":{"title":"Сводные группы воды","type":"array","items":{"title":"Группа","type":"object","properties":{"w":{"title":"Водопотребление","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³/сут","min":0,"max":9007199254740991,"integer":false}},"h":{"title":"ГВС","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³/сут","min":0,"max":9007199254740991,"integer":false}}},"required":[],"additionalProperties":true},"minItems":0,"maxItems":20},"tuIssued66":{"title":"Дата выдачи ТУ (ДД.ММ.ГГГГ)","type":"string"},"tuUntil66":{"title":"ТУ действуют по (ДД.ММ.ГГГГ)","type":"string"},"tuOrg66":{"title":"Организация по ТУ","type":"string"},"tuPoint66":{"title":"Граница по ТУ","type":"string"},"tuUnit66":{"title":"Единица документа ТУ","type":"string"},"tuRegime66":{"title":"Режим по ТУ","type":"string"}},"required":[],"additionalProperties":true},"sewer":{"title":"Бытовые стоки","type":"object","properties":{"mode":{"title":"Режим расчёта","enum":["","auto","linked","manual","na","vk","mix56",null]},"tu":{"title":"Лимит ТУ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³/сут","min":0,"max":9007199254740991,"integer":false}},"requested34":{"title":"Запрашиваемая нагрузка","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³/сут","min":0,"max":9007199254740991,"integer":false}},"loss":{"title":"Безвозвратные расходы","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³/сут","min":0,"max":9007199254740991,"integer":false}},"import":{"title":"Внешние поступления стоков","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³/сут","min":0,"max":9007199254740991,"integer":false}},"sd":{"title":"Суточные стоки","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³/сут","min":0,"max":9007199254740991,"integer":false}},"ss":{"title":"Пик на выпуске","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/с","min":0,"max":9007199254740991,"integer":false}},"org":{"title":"Организация","type":["string","null"]},"point":{"title":"Точка подключения","type":["string","null"]},"basis":{"title":"Основание расчёта","type":["string","null"]},"tuRef":{"title":"Реквизиты ТУ","type":["string","null"]},"basis34":{"title":"Обоснование запрашиваемой нагрузки","type":["string","null"]},"tuIssued66":{"title":"Дата выдачи ТУ (ДД.ММ.ГГГГ)","type":"string"},"tuUntil66":{"title":"ТУ действуют по (ДД.ММ.ГГГГ)","type":"string"},"tuOrg66":{"title":"Организация по ТУ","type":"string"},"tuPoint66":{"title":"Граница по ТУ","type":"string"},"tuUnit66":{"title":"Единица документа ТУ","type":"string"},"tuRegime66":{"title":"Режим по ТУ","type":"string"}},"required":[],"additionalProperties":true},"heat":{"title":"Теплоснабжение","type":"object","properties":{"mode":{"title":"Режим расчёта","enum":["","auto","linked","manual","na","vk","mix56",null]},"tu":{"title":"Лимит ТУ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кВт","min":0,"max":9007199254740991,"integer":false}},"requested34":{"title":"Запрашиваемая нагрузка","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кВт","min":0,"max":9007199254740991,"integer":false}},"heating":{"title":"Отопление","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кВт","min":0,"max":9007199254740991,"integer":false}},"heated":{"title":"Фактическая отапливаемая площадь","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"heatingRate":{"title":"Удельная мощность отопления","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"Вт/м²","min":0,"max":9007199254740991,"integer":false}},"vent":{"title":"Вентиляция и кондиционирование (тепло)","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кВт","min":0,"max":9007199254740991,"integer":false}},"dhw":{"title":"Тепло ГВС","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кВт","min":0,"max":9007199254740991,"integer":false}},"heatOther":{"title":"Прочее тепло","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кВт","min":0,"max":9007199254740991,"integer":false}},"heatVolume56":{"title":"Отапливаемый объём","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³","min":0,"max":9007199254740991,"integer":false}},"heatFloors56":{"title":"Этажность однородного МКД","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"эт.","min":1,"max":1000,"integer":true}},"heatGsop56":{"title":"ГСОП","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"°C·сут","min":0,"max":9007199254740991,"integer":false}},"heatRate56":{"title":"Удельная характеристика ОВ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"Вт/(м³·°C)","min":0,"max":9007199254740991,"integer":false}},"heatTi56":{"title":"Температура внутри","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"°C","min":-80,"max":80,"integer":false}},"heatTe56":{"title":"Температура снаружи","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"°C","min":-100,"max":80,"integer":false}},"heatDhw56":{"title":"Нагрузка ГВС без потерь","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кВт","min":0,"max":9007199254740991,"integer":false}},"heatLoss56":{"title":"Потери ГВС","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кВт","min":0,"max":9007199254740991,"integer":false}},"org":{"title":"Организация","type":["string","null"]},"point":{"title":"Точка подключения","type":["string","null"]},"basis":{"title":"Основание расчёта","type":["string","null"]},"tuRef":{"title":"Реквизиты ТУ","type":["string","null"]},"basis34":{"title":"Обоснование запрашиваемой нагрузки","type":["string","null"]},"heatCarrierQ60":{"title":"Отдельная тепловая мощность","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кВт","min":0,"max":9007199254740991,"integer":false}},"heatCarrierSupply60":{"title":"Температура подачи","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"°C","min":-100,"max":300,"integer":false}},"heatCarrierReturn60":{"title":"Температура обратной воды","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"°C","min":-100,"max":300,"integer":false}},"heatCarrierCp60":{"title":"Теплоёмкость","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кДж/(кг·°C)","min":0,"max":9007199254740991,"integer":false}},"heatCarrierDensity60":{"title":"Плотность теплоносителя","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кг/м³","min":0,"max":9007199254740991,"integer":false}},"ventPeople60":{"title":"Жители данной однородной группы","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"чел.","min":0,"max":9007199254740991,"integer":true}},"ventFlatArea60":{"title":"Общая площадь квартир группы","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"ventLivingArea60":{"title":"Жилая площадь комнат группы","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"ventVolume60":{"title":"Объём квартир группы","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³","min":0,"max":9007199254740991,"integer":false}},"ventOfficePeople60":{"title":"Люди в офисах","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"чел.","min":0,"max":9007199254740991,"integer":true}},"ventKitchenE60":{"title":"Кухни с электроплитами","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"шт.","min":0,"max":9007199254740991,"integer":true}},"ventKitchenG60":{"title":"Кухни с газовыми плитами","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"шт.","min":0,"max":9007199254740991,"integer":true}},"ventBath60":{"title":"Ванные, душевые, совмещённые","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"шт.","min":0,"max":9007199254740991,"integer":true}},"ventWc60":{"title":"Отдельные санузлы","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"шт.","min":0,"max":9007199254740991,"integer":true}},"ventOtherQty60":{"title":"Количество базы другого профиля","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"по профилю","min":0,"max":9007199254740991,"integer":false}},"ventOtherRate60":{"title":"Удельный расход другого профиля","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"по основанию","min":0,"max":9007199254740991,"integer":false}},"ventDesignFlow60":{"title":"Согласованный расход наружного воздуха","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³/ч","min":0,"max":9007199254740991,"integer":false}},"ventDensity60":{"title":"Плотность наружного воздуха","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кг/м³","min":0,"max":9007199254740991,"integer":false}},"ventInside60":{"title":"Температура нагрева воздуха","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"°C","min":-100,"max":100,"integer":false}},"ventOutside60":{"title":"Наружная температура","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"°C","min":-100,"max":100,"integer":false}},"tuIssued66":{"title":"Дата выдачи ТУ (ДД.ММ.ГГГГ)","type":"string"},"tuUntil66":{"title":"ТУ действуют по (ДД.ММ.ГГГГ)","type":"string"},"tuOrg66":{"title":"Организация по ТУ","type":"string"},"tuPoint66":{"title":"Граница по ТУ","type":"string"},"tuUnit66":{"title":"Единица документа ТУ","type":"string"},"tuRegime66":{"title":"Режим по ТУ","type":"string"}},"required":[],"additionalProperties":true},"rain":{"title":"Дождевые стоки","type":"object","properties":{"mode":{"title":"Режим расчёта","enum":["","auto","linked","manual","na","vk","mix56",null]},"tu":{"title":"Лимит ТУ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/с","min":0,"max":9007199254740991,"integer":false}},"requested34":{"title":"Запрашиваемая нагрузка","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/с","min":0,"max":9007199254740991,"integer":false}},"rf":{"title":"Площадь водосбора","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"hard":{"title":"Доля твёрдых покрытий","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"%","min":0,"max":100,"integer":false}},"psiH":{"title":"Коэффициент стока твердых покрытий","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"д. ед.","min":0,"max":1,"integer":false}},"psiS":{"title":"Коэффициент стока прочих покрытий","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"д. ед.","min":0,"max":1,"integer":false}},"rq":{"title":"Интенсивность","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/(с·га)","min":0,"max":9007199254740991,"integer":false}},"rdesign":{"title":"Расход на выпуске","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/с","min":0,"max":9007199254740991,"integer":false}},"roofArea56":{"title":"Площадь кровельного водосбора","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"roofWall56":{"title":"Площадь возвышающихся стен","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м²","min":0,"max":9007199254740991,"integer":false}},"roofQ2056":{"title":"q20","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/(с·га)","min":0,"max":9007199254740991,"integer":false}},"roofN56":{"title":"Параметр n","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"д. ед.","min":0,"max":9007199254740991,"integer":false}},"org":{"title":"Организация","type":["string","null"]},"point":{"title":"Точка подключения","type":["string","null"]},"basis":{"title":"Основание расчёта","type":["string","null"]},"tuRef":{"title":"Реквизиты ТУ","type":["string","null"]},"basis34":{"title":"Обоснование запрашиваемой нагрузки","type":["string","null"]},"tuIssued66":{"title":"Дата выдачи ТУ (ДД.ММ.ГГГГ)","type":"string"},"tuUntil66":{"title":"ТУ действуют по (ДД.ММ.ГГГГ)","type":"string"},"tuOrg66":{"title":"Организация по ТУ","type":"string"},"tuPoint66":{"title":"Граница по ТУ","type":"string"},"tuUnit66":{"title":"Единица документа ТУ","type":"string"},"tuRegime66":{"title":"Режим по ТУ","type":"string"}},"required":[],"additionalProperties":true},"fire":{"title":"Пожарная вода","type":"object","properties":{"mode":{"title":"Режим расчёта","enum":["","auto","linked","manual","na","vk","mix56",null]},"tu":{"title":"Лимит ТУ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/с","min":0,"max":9007199254740991,"integer":false}},"requested34":{"title":"Запрашиваемая нагрузка","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/с","min":0,"max":9007199254740991,"integer":false}},"out":{"title":"Наружное ПТ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/с","min":0,"max":9007199254740991,"integer":false}},"duration":{"title":"Длительность","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"ч","min":0,"max":9007199254740991,"integer":false}},"int":{"title":"Внутреннее ПТ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/с","min":0,"max":9007199254740991,"integer":false}},"aup":{"title":"АУПТ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"л/с","min":0,"max":9007199254740991,"integer":false}},"fireFloors56":{"title":"Этажность","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"эт.","min":1,"max":1000,"integer":true}},"fireVol56":{"title":"Строительный объём","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³","min":0,"max":9007199254740991,"integer":false}},"org":{"title":"Организация","type":["string","null"]},"point":{"title":"Точка подключения","type":["string","null"]},"basis":{"title":"Основание расчёта","type":["string","null"]},"tuRef":{"title":"Реквизиты ТУ","type":["string","null"]},"basis34":{"title":"Обоснование запрашиваемой нагрузки","type":["string","null"]},"tuIssued66":{"title":"Дата выдачи ТУ (ДД.ММ.ГГГГ)","type":"string"},"tuUntil66":{"title":"ТУ действуют по (ДД.ММ.ГГГГ)","type":"string"},"tuOrg66":{"title":"Организация по ТУ","type":"string"},"tuPoint66":{"title":"Граница по ТУ","type":"string"},"tuUnit66":{"title":"Единица документа ТУ","type":"string"},"tuRegime66":{"title":"Режим по ТУ","type":"string"}},"required":[],"additionalProperties":true},"gas":{"title":"Газоснабжение","type":"object","properties":{"mode":{"title":"Режим расчёта","enum":["","auto","linked","manual","na","vk","mix56",null]},"tu":{"title":"Лимит ТУ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³/ч","min":0,"max":9007199254740991,"integer":false}},"requested34":{"title":"Запрашиваемая нагрузка","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³/ч","min":0,"max":9007199254740991,"integer":false}},"gdesign":{"title":"Максимальный расход","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³/ч","min":0,"max":9007199254740991,"integer":false}},"boiler":{"title":"Полезная нагрузка котельной","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кВт","min":0,"max":9007199254740991,"integer":false}},"eta":{"title":"КПД","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"%","min":0,"max":100,"integer":false}},"hv":{"title":"Низшая теплота сгорания","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кВт·ч/м³","min":0,"max":9007199254740991,"integer":false}},"gasOther":{"title":"Расход прочего оборудования","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"м³/ч","min":0,"max":9007199254740991,"integer":false}},"org":{"title":"Организация","type":["string","null"]},"point":{"title":"Точка подключения","type":["string","null"]},"basis":{"title":"Основание расчёта","type":["string","null"]},"tuRef":{"title":"Реквизиты ТУ","type":["string","null"]},"basis34":{"title":"Обоснование запрашиваемой нагрузки","type":["string","null"]},"tuIssued66":{"title":"Дата выдачи ТУ (ДД.ММ.ГГГГ)","type":"string"},"tuUntil66":{"title":"ТУ действуют по (ДД.ММ.ГГГГ)","type":"string"},"tuOrg66":{"title":"Организация по ТУ","type":"string"},"tuPoint66":{"title":"Граница по ТУ","type":"string"},"tuUnit66":{"title":"Единица документа ТУ","type":"string"},"tuRegime66":{"title":"Режим по ТУ","type":"string"}},"required":[],"additionalProperties":true},"tel":{"title":"Связь","type":"object","properties":{"mode":{"title":"Режим расчёта","enum":["","auto","linked","manual","na","vk","mix56",null]},"tu":{"title":"Лимит ТУ","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"шт.","min":0,"max":9007199254740991,"integer":false}},"requested34":{"title":"Запрашиваемая нагрузка","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"шт.","min":0,"max":9007199254740991,"integer":false}},"telPer":{"title":"Подключений на квартиру","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"шт.","min":0,"max":9007199254740991,"integer":true}},"telOther":{"title":"Точки прочих потребителей","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"шт.","min":0,"max":9007199254740991,"integer":true}},"telReserve":{"title":"Резерв оператора","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"%","min":0,"max":9007199254740991,"integer":false}},"optBase56":{"title":"Квартиры/абоненты либо коробки","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"шт.","min":0,"max":9007199254740991,"integer":true}},"optOther56":{"title":"Прочие абоненты","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"шт.","min":0,"max":9007199254740991,"integer":true}},"org":{"title":"Организация","type":["string","null"]},"point":{"title":"Точка подключения","type":["string","null"]},"basis":{"title":"Основание расчёта","type":["string","null"]},"tuRef":{"title":"Реквизиты ТУ","type":["string","null"]},"basis34":{"title":"Обоснование запрашиваемой нагрузки","type":["string","null"]},"telApt60":{"title":"Количество квартир","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кв.","min":0,"max":9007199254740991,"integer":true}},"telVideo60":{"title":"Точки видеонаблюдения","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"шт.","min":0,"max":9007199254740991,"integer":true}},"telMeter60":{"title":"Точки учёта ресурсов","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"шт.","min":0,"max":9007199254740991,"integer":true}},"telOther60":{"title":"Прочие точки обмена данными","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"шт.","min":0,"max":9007199254740991,"integer":true}},"telBuildings60":{"title":"Число одинаковых зданий","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"шт.","min":0,"max":9007199254740991,"integer":true}},"telFloors60":{"title":"Учитываемые этажи","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"эт.","min":0,"max":1000,"integer":true}},"telRooms60":{"title":"Технологические помещения связи","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"шт.","min":0,"max":9007199254740991,"integer":true}},"telCabinets60":{"title":"Шкафы на одно помещение","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"шт.","min":0,"max":9007199254740991,"integer":true}},"tuIssued66":{"title":"Дата выдачи ТУ (ДД.ММ.ГГГГ)","type":"string"},"tuUntil66":{"title":"ТУ действуют по (ДД.ММ.ГГГГ)","type":"string"},"tuOrg66":{"title":"Организация по ТУ","type":"string"},"tuPoint66":{"title":"Граница по ТУ","type":"string"},"tuUnit66":{"title":"Единица документа ТУ","type":"string"},"tuRegime66":{"title":"Режим по ТУ","type":"string"}},"required":[],"additionalProperties":true}},"required":[],"additionalProperties":true}},"required":["scope","systems"],"additionalProperties":true},"minItems":1,"maxItems":30},"active":{"title":"Выбранный контур","type":"integer","minimum":0,"maximum":29}},"required":["profiles","active"],"additionalProperties":true},"power60":{"title":"Ведомость ЭОМ / РСО 0.60","type":["object","null"],"properties":{"inputs":{"title":"Входные границы ЭОМ","type":"array","items":{"title":"Ввод","type":"object","properties":{"normalPF":{"title":"cos φ нормального режима","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"д. ед.","min":0,"max":1,"integer":false}},"firePF":{"title":"cos φ пожарного режима","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"д. ед.","min":0,"max":1,"integer":false}},"emergencyPF":{"title":"cos φ аварийного режима","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"д. ед.","min":0,"max":1,"integer":false}},"voltage":{"title":"Напряжение","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"В","min":0,"max":9007199254740991,"integer":false}}},"required":[],"additionalProperties":true},"minItems":0,"maxItems":30},"rows":{"title":"Группы ЭОМ","type":"array","items":{"title":"Группа","type":"object","properties":{"qty":{"title":"Количество","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"по единице строки","min":0,"max":9007199254740991,"integer":false}},"power":{"title":"Мощность","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"кВт","min":0,"max":9007199254740991,"integer":false}},"floors":{"title":"Этажность","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"эт.","min":0,"max":1000,"integer":true}},"normal":{"title":"Режим ЭОМ","type":"object","properties":{"state":{"title":"Участие группы","enum":["","on","off"]},"kc":{"title":"Коэффициент спроса","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"д. ед.","min":0,"max":1,"integer":false}},"kz":{"title":"Коэффициент загрузки","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"д. ед.","min":0,"max":1,"integer":false}},"part":{"title":"Доля участия","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"д. ед.","min":0,"max":1,"integer":false}}},"required":[],"additionalProperties":true},"fire":{"title":"Режим ЭОМ","type":"object","properties":{"state":{"title":"Участие группы","enum":["","on","off"]},"kc":{"title":"Коэффициент спроса","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"д. ед.","min":0,"max":1,"integer":false}},"kz":{"title":"Коэффициент загрузки","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"д. ед.","min":0,"max":1,"integer":false}},"part":{"title":"Доля участия","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"д. ед.","min":0,"max":1,"integer":false}}},"required":[],"additionalProperties":true},"emergency":{"title":"Режим ЭОМ","type":"object","properties":{"state":{"title":"Участие группы","enum":["","on","off"]},"kc":{"title":"Коэффициент спроса","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"д. ед.","min":0,"max":1,"integer":false}},"kz":{"title":"Коэффициент загрузки","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"д. ед.","min":0,"max":1,"integer":false}},"part":{"title":"Доля участия","description":"Пустая строка и null — неизвестное значение; 0 — действительное значение только при допустимых пределах.","type":["number","string","null"],"x-ng":{"unit":"д. ед.","min":0,"max":1,"integer":false}}},"required":[],"additionalProperties":true}},"required":[],"additionalProperties":true},"minItems":0,"maxItems":240},"allocations":{"title":"Распределение потребителей","type":"array","items":{"title":"Строка распределения","type":"object","properties":{},"required":[],"additionalProperties":true},"minItems":0,"maxItems":500},"emergency":{"title":"Аварийный режим","type":"boolean"},"version":{"title":"Версия ведомости","type":"integer"}},"required":[],"additionalProperties":true},"input60":{"title":"Единый инженерный паспорт 0.60","type":["object","null"],"properties":{"heating":{"title":"Источник теплоснабжения","enum":["","central","localGas","localOther","mixed"]},"basis":{"title":"Основание схемы теплоснабжения","type":["string","null"]},"stoveDeclared":{"title":"Тип плит","enum":["","electric","gas","lpg"]}},"required":[],"additionalProperties":true}},"required":["opt","shared","houses"],"additionalProperties":true,"$schema":"http://json-schema.org/draft-07/schema#","$id":"urn:ng-tep:input:0.60","description":"Контракт обратной совместимости снимков: обязательная структура; числовые поля принимают существующие форматы; x-ng задаёт единицы, числовые границы и тип, проверяемые Schema60.inspect(). Дополнительные поля не отбрасываются; проверки профильных движков сохраняются."};

function validate10(data, {instancePath="", parentData, parentDataProperty, rootData=data}={}){
/*# sourceURL="urn:ng-tep:input:0.60" */;
let vErrors = null;
let errors = 0;
if(data && typeof data == "object" && !Array.isArray(data)){
if(data.opt === undefined){
const err0 = {instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: "opt"},message:"must have required property '"+"opt"+"'"};
if(vErrors === null){
vErrors = [err0];
}
else {
vErrors.push(err0);
}
errors++;
}
if(data.shared === undefined){
const err1 = {instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: "shared"},message:"must have required property '"+"shared"+"'"};
if(vErrors === null){
vErrors = [err1];
}
else {
vErrors.push(err1);
}
errors++;
}
if(data.houses === undefined){
const err2 = {instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: "houses"},message:"must have required property '"+"houses"+"'"};
if(vErrors === null){
vErrors = [err2];
}
else {
vErrors.push(err2);
}
errors++;
}
if(data.opt !== undefined){
let data0 = data.opt;
if(data0 && typeof data0 == "object" && !Array.isArray(data0)){
if(data0.name === undefined){
const err3 = {instancePath:instancePath+"/opt",schemaPath:"#/properties/opt/required",keyword:"required",params:{missingProperty: "name"},message:"must have required property '"+"name"+"'"};
if(vErrors === null){
vErrors = [err3];
}
else {
vErrors.push(err3);
}
errors++;
}
if(data0.region === undefined){
const err4 = {instancePath:instancePath+"/opt",schemaPath:"#/properties/opt/required",keyword:"required",params:{missingProperty: "region"},message:"must have required property '"+"region"+"'"};
if(vErrors === null){
vErrors = [err4];
}
else {
vErrors.push(err4);
}
errors++;
}
if(data0.stage === undefined){
const err5 = {instancePath:instancePath+"/opt",schemaPath:"#/properties/opt/required",keyword:"required",params:{missingProperty: "stage"},message:"must have required property '"+"stage"+"'"};
if(vErrors === null){
vErrors = [err5];
}
else {
vErrors.push(err5);
}
errors++;
}
if(data0.scope === undefined){
const err6 = {instancePath:instancePath+"/opt",schemaPath:"#/properties/opt/required",keyword:"required",params:{missingProperty: "scope"},message:"must have required property '"+"scope"+"'"};
if(vErrors === null){
vErrors = [err6];
}
else {
vErrors.push(err6);
}
errors++;
}
if(data0.name !== undefined){
if(typeof data0.name !== "string"){
const err7 = {instancePath:instancePath+"/opt/name",schemaPath:"#/properties/opt/properties/name/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err7];
}
else {
vErrors.push(err7);
}
errors++;
}
}
if(data0.region !== undefined){
let data2 = data0.region;
if(!((((((((data2 === "tver") || (data2 === "batino")) || (data2 === "vladimir")) || (data2 === "cherepovets")) || (data2 === "saratov")) || (data2 === "nn")) || (data2 === "yaroslavl")) || (data2 === "samara"))){
const err8 = {instancePath:instancePath+"/opt/region",schemaPath:"#/properties/opt/properties/region/enum",keyword:"enum",params:{allowedValues: schema11.properties.opt.properties.region.enum},message:"must be equal to one of the allowed values"};
if(vErrors === null){
vErrors = [err8];
}
else {
vErrors.push(err8);
}
errors++;
}
}
if(data0.stage !== undefined){
let data3 = data0.stage;
if(!((data3 === "pd") || (data3 === "dpt"))){
const err9 = {instancePath:instancePath+"/opt/stage",schemaPath:"#/properties/opt/properties/stage/enum",keyword:"enum",params:{allowedValues: schema11.properties.opt.properties.stage.enum},message:"must be equal to one of the allowed values"};
if(vErrors === null){
vErrors = [err9];
}
else {
vErrors.push(err9);
}
errors++;
}
}
if(data0.scope !== undefined){
let data4 = data0.scope;
if(!((data4 === "shared") || (data4 === "separate"))){
const err10 = {instancePath:instancePath+"/opt/scope",schemaPath:"#/properties/opt/properties/scope/enum",keyword:"enum",params:{allowedValues: schema11.properties.opt.properties.scope.enum},message:"must be equal to one of the allowed values"};
if(vErrors === null){
vErrors = [err10];
}
else {
vErrors.push(err10);
}
errors++;
}
}
if(data0.contour !== undefined){
let data5 = data0.contour;
if((typeof data5 !== "string") && (data5 !== null)){
const err11 = {instancePath:instancePath+"/opt/contour",schemaPath:"#/properties/opt/properties/contour/type",keyword:"type",params:{type: schema11.properties.opt.properties.contour.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err11];
}
else {
vErrors.push(err11);
}
errors++;
}
if(!((((data5 === "lot") || (data5 === "quarter")) || (data5 === "micro")) || (data5 === null))){
const err12 = {instancePath:instancePath+"/opt/contour",schemaPath:"#/properties/opt/properties/contour/enum",keyword:"enum",params:{allowedValues: schema11.properties.opt.properties.contour.enum},message:"must be equal to one of the allowed values"};
if(vErrors === null){
vErrors = [err12];
}
else {
vErrors.push(err12);
}
errors++;
}
}
}
else {
const err13 = {instancePath:instancePath+"/opt",schemaPath:"#/properties/opt/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err13];
}
else {
vErrors.push(err13);
}
errors++;
}
}
if(data.shared !== undefined){
let data6 = data.shared;
if(data6 && typeof data6 == "object" && !Array.isArray(data6)){
if(data6.area !== undefined){
let data7 = data6.area;
if(((!((typeof data7 == "number") && (isFinite(data7)))) && (typeof data7 !== "string")) && (data7 !== null)){
const err14 = {instancePath:instancePath+"/shared/area",schemaPath:"#/properties/shared/properties/area/type",keyword:"type",params:{type: schema11.properties.shared.properties.area.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err14];
}
else {
vErrors.push(err14);
}
errors++;
}
}
if(data6.sales !== undefined){
let data8 = data6.sales;
if(((!((typeof data8 == "number") && (isFinite(data8)))) && (typeof data8 !== "string")) && (data8 !== null)){
const err15 = {instancePath:instancePath+"/shared/sales",schemaPath:"#/properties/shared/properties/sales/type",keyword:"type",params:{type: schema11.properties.shared.properties.sales.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err15];
}
else {
vErrors.push(err15);
}
errors++;
}
}
if(data6.commercial !== undefined){
let data9 = data6.commercial;
if(((!((typeof data9 == "number") && (isFinite(data9)))) && (typeof data9 !== "string")) && (data9 !== null)){
const err16 = {instancePath:instancePath+"/shared/commercial",schemaPath:"#/properties/shared/properties/commercial/type",keyword:"type",params:{type: schema11.properties.shared.properties.commercial.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err16];
}
else {
vErrors.push(err16);
}
errors++;
}
}
if(data6.gfa !== undefined){
let data10 = data6.gfa;
if(((!((typeof data10 == "number") && (isFinite(data10)))) && (typeof data10 !== "string")) && (data10 !== null)){
const err17 = {instancePath:instancePath+"/shared/gfa",schemaPath:"#/properties/shared/properties/gfa/type",keyword:"type",params:{type: schema11.properties.shared.properties.gfa.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err17];
}
else {
vErrors.push(err17);
}
errors++;
}
}
if(data6.footprint !== undefined){
let data11 = data6.footprint;
if(((!((typeof data11 == "number") && (isFinite(data11)))) && (typeof data11 !== "string")) && (data11 !== null)){
const err18 = {instancePath:instancePath+"/shared/footprint",schemaPath:"#/properties/shared/properties/footprint/type",keyword:"type",params:{type: schema11.properties.shared.properties.footprint.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err18];
}
else {
vErrors.push(err18);
}
errors++;
}
}
if(data6.land !== undefined){
let data12 = data6.land;
if(((!((typeof data12 == "number") && (isFinite(data12)))) && (typeof data12 !== "string")) && (data12 !== null)){
const err19 = {instancePath:instancePath+"/shared/land",schemaPath:"#/properties/shared/properties/land/type",keyword:"type",params:{type: schema11.properties.shared.properties.land.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err19];
}
else {
vErrors.push(err19);
}
errors++;
}
}
if(data6.green !== undefined){
let data13 = data6.green;
if(((!((typeof data13 == "number") && (isFinite(data13)))) && (typeof data13 !== "string")) && (data13 !== null)){
const err20 = {instancePath:instancePath+"/shared/green",schemaPath:"#/properties/shared/properties/green/type",keyword:"type",params:{type: schema11.properties.shared.properties.green.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err20];
}
else {
vErrors.push(err20);
}
errors++;
}
}
if(data6.kids !== undefined){
let data14 = data6.kids;
if(((!((typeof data14 == "number") && (isFinite(data14)))) && (typeof data14 !== "string")) && (data14 !== null)){
const err21 = {instancePath:instancePath+"/shared/kids",schemaPath:"#/properties/shared/properties/kids/type",keyword:"type",params:{type: schema11.properties.shared.properties.kids.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err21];
}
else {
vErrors.push(err21);
}
errors++;
}
}
if(data6.sport !== undefined){
let data15 = data6.sport;
if(((!((typeof data15 == "number") && (isFinite(data15)))) && (typeof data15 !== "string")) && (data15 !== null)){
const err22 = {instancePath:instancePath+"/shared/sport",schemaPath:"#/properties/shared/properties/sport/type",keyword:"type",params:{type: schema11.properties.shared.properties.sport.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err22];
}
else {
vErrors.push(err22);
}
errors++;
}
}
if(data6.rest !== undefined){
let data16 = data6.rest;
if(((!((typeof data16 == "number") && (isFinite(data16)))) && (typeof data16 !== "string")) && (data16 !== null)){
const err23 = {instancePath:instancePath+"/shared/rest",schemaPath:"#/properties/shared/properties/rest/type",keyword:"type",params:{type: schema11.properties.shared.properties.rest.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err23];
}
else {
vErrors.push(err23);
}
errors++;
}
}
if(data6.utility !== undefined){
let data17 = data6.utility;
if(((!((typeof data17 == "number") && (isFinite(data17)))) && (typeof data17 !== "string")) && (data17 !== null)){
const err24 = {instancePath:instancePath+"/shared/utility",schemaPath:"#/properties/shared/properties/utility/type",keyword:"type",params:{type: schema11.properties.shared.properties.utility.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err24];
}
else {
vErrors.push(err24);
}
errors++;
}
}
if(data6.apartments !== undefined){
let data18 = data6.apartments;
if(((!((typeof data18 == "number") && (isFinite(data18)))) && (typeof data18 !== "string")) && (data18 !== null)){
const err25 = {instancePath:instancePath+"/shared/apartments",schemaPath:"#/properties/shared/properties/apartments/type",keyword:"type",params:{type: schema11.properties.shared.properties.apartments.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err25];
}
else {
vErrors.push(err25);
}
errors++;
}
}
if(data6.population !== undefined){
let data19 = data6.population;
if(((!((typeof data19 == "number") && (isFinite(data19)))) && (typeof data19 !== "string")) && (data19 !== null)){
const err26 = {instancePath:instancePath+"/shared/population",schemaPath:"#/properties/shared/properties/population/type",keyword:"type",params:{type: schema11.properties.shared.properties.population.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err26];
}
else {
vErrors.push(err26);
}
errors++;
}
}
if(data6.long !== undefined){
let data20 = data6.long;
if(((!((typeof data20 == "number") && (isFinite(data20)))) && (typeof data20 !== "string")) && (data20 !== null)){
const err27 = {instancePath:instancePath+"/shared/long",schemaPath:"#/properties/shared/properties/long/type",keyword:"type",params:{type: schema11.properties.shared.properties.long.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err27];
}
else {
vErrors.push(err27);
}
errors++;
}
}
if(data6.short !== undefined){
let data21 = data6.short;
if(((!((typeof data21 == "number") && (isFinite(data21)))) && (typeof data21 !== "string")) && (data21 !== null)){
const err28 = {instancePath:instancePath+"/shared/short",schemaPath:"#/properties/shared/properties/short/type",keyword:"type",params:{type: schema11.properties.shared.properties.short.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err28];
}
else {
vErrors.push(err28);
}
errors++;
}
}
if(data6.longIn !== undefined){
let data22 = data6.longIn;
if(((!((typeof data22 == "number") && (isFinite(data22)))) && (typeof data22 !== "string")) && (data22 !== null)){
const err29 = {instancePath:instancePath+"/shared/longIn",schemaPath:"#/properties/shared/properties/longIn/type",keyword:"type",params:{type: schema11.properties.shared.properties.longIn.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err29];
}
else {
vErrors.push(err29);
}
errors++;
}
}
if(data6.shortIn !== undefined){
let data23 = data6.shortIn;
if(((!((typeof data23 == "number") && (isFinite(data23)))) && (typeof data23 !== "string")) && (data23 !== null)){
const err30 = {instancePath:instancePath+"/shared/shortIn",schemaPath:"#/properties/shared/properties/shortIn/type",keyword:"type",params:{type: schema11.properties.shared.properties.shortIn.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err30];
}
else {
vErrors.push(err30);
}
errors++;
}
}
if(data6.publicNeed !== undefined){
let data24 = data6.publicNeed;
if(((!((typeof data24 == "number") && (isFinite(data24)))) && (typeof data24 !== "string")) && (data24 !== null)){
const err31 = {instancePath:instancePath+"/shared/publicNeed",schemaPath:"#/properties/shared/properties/publicNeed/type",keyword:"type",params:{type: schema11.properties.shared.properties.publicNeed.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err31];
}
else {
vErrors.push(err31);
}
errors++;
}
}
if(data6.publicActual !== undefined){
let data25 = data6.publicActual;
if(((!((typeof data25 == "number") && (isFinite(data25)))) && (typeof data25 !== "string")) && (data25 !== null)){
const err32 = {instancePath:instancePath+"/shared/publicActual",schemaPath:"#/properties/shared/properties/publicActual/type",keyword:"type",params:{type: schema11.properties.shared.properties.publicActual.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err32];
}
else {
vErrors.push(err32);
}
errors++;
}
}
if(data6.publicIn !== undefined){
let data26 = data6.publicIn;
if(((!((typeof data26 == "number") && (isFinite(data26)))) && (typeof data26 !== "string")) && (data26 !== null)){
const err33 = {instancePath:instancePath+"/shared/publicIn",schemaPath:"#/properties/shared/properties/publicIn/type",keyword:"type",params:{type: schema11.properties.shared.properties.publicIn.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err33];
}
else {
vErrors.push(err33);
}
errors++;
}
}
if(data6.ev !== undefined){
let data27 = data6.ev;
if(((!((typeof data27 == "number") && (isFinite(data27)))) && (typeof data27 !== "string")) && (data27 !== null)){
const err34 = {instancePath:instancePath+"/shared/ev",schemaPath:"#/properties/shared/properties/ev/type",keyword:"type",params:{type: schema11.properties.shared.properties.ev.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err34];
}
else {
vErrors.push(err34);
}
errors++;
}
}
if(data6.doo !== undefined){
let data28 = data6.doo;
if(((!((typeof data28 == "number") && (isFinite(data28)))) && (typeof data28 !== "string")) && (data28 !== null)){
const err35 = {instancePath:instancePath+"/shared/doo",schemaPath:"#/properties/shared/properties/doo/type",keyword:"type",params:{type: schema11.properties.shared.properties.doo.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err35];
}
else {
vErrors.push(err35);
}
errors++;
}
}
if(data6.school !== undefined){
let data29 = data6.school;
if(((!((typeof data29 == "number") && (isFinite(data29)))) && (typeof data29 !== "string")) && (data29 !== null)){
const err36 = {instancePath:instancePath+"/shared/school",schemaPath:"#/properties/shared/properties/school/type",keyword:"type",params:{type: schema11.properties.shared.properties.school.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err36];
}
else {
vErrors.push(err36);
}
errors++;
}
}
if(data6.historicNeed !== undefined){
let data30 = data6.historicNeed;
if(((!((typeof data30 == "number") && (isFinite(data30)))) && (typeof data30 !== "string")) && (data30 !== null)){
const err37 = {instancePath:instancePath+"/shared/historicNeed",schemaPath:"#/properties/shared/properties/historicNeed/type",keyword:"type",params:{type: schema11.properties.shared.properties.historicNeed.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err37];
}
else {
vErrors.push(err37);
}
errors++;
}
}
if(data6.historicActual !== undefined){
let data31 = data6.historicActual;
if(((!((typeof data31 == "number") && (isFinite(data31)))) && (typeof data31 !== "string")) && (data31 !== null)){
const err38 = {instancePath:instancePath+"/shared/historicActual",schemaPath:"#/properties/shared/properties/historicActual/type",keyword:"type",params:{type: schema11.properties.shared.properties.historicActual.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err38];
}
else {
vErrors.push(err38);
}
errors++;
}
}
if(data6.unclassified !== undefined){
let data32 = data6.unclassified;
if(((!((typeof data32 == "number") && (isFinite(data32)))) && (typeof data32 !== "string")) && (data32 !== null)){
const err39 = {instancePath:instancePath+"/shared/unclassified",schemaPath:"#/properties/shared/properties/unclassified/type",keyword:"type",params:{type: schema11.properties.shared.properties.unclassified.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err39];
}
else {
vErrors.push(err39);
}
errors++;
}
}
if(data6.ageDoo !== undefined){
let data33 = data6.ageDoo;
if(((!((typeof data33 == "number") && (isFinite(data33)))) && (typeof data33 !== "string")) && (data33 !== null)){
const err40 = {instancePath:instancePath+"/shared/ageDoo",schemaPath:"#/properties/shared/properties/ageDoo/type",keyword:"type",params:{type: schema11.properties.shared.properties.ageDoo.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err40];
}
else {
vErrors.push(err40);
}
errors++;
}
}
if(data6.ageSchool !== undefined){
let data34 = data6.ageSchool;
if(((!((typeof data34 == "number") && (isFinite(data34)))) && (typeof data34 !== "string")) && (data34 !== null)){
const err41 = {instancePath:instancePath+"/shared/ageSchool",schemaPath:"#/properties/shared/properties/ageSchool/type",keyword:"type",params:{type: schema11.properties.shared.properties.ageSchool.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err41];
}
else {
vErrors.push(err41);
}
errors++;
}
}
if(data6.ageSenior !== undefined){
let data35 = data6.ageSenior;
if(((!((typeof data35 == "number") && (isFinite(data35)))) && (typeof data35 !== "string")) && (data35 !== null)){
const err42 = {instancePath:instancePath+"/shared/ageSenior",schemaPath:"#/properties/shared/properties/ageSenior/type",keyword:"type",params:{type: schema11.properties.shared.properties.ageSenior.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err42];
}
else {
vErrors.push(err42);
}
errors++;
}
}
if(data6.electric !== undefined){
let data36 = data6.electric;
if(((!((typeof data36 == "number") && (isFinite(data36)))) && (typeof data36 !== "string")) && (data36 !== null)){
const err43 = {instancePath:instancePath+"/shared/electric",schemaPath:"#/properties/shared/properties/electric/type",keyword:"type",params:{type: schema11.properties.shared.properties.electric.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err43];
}
else {
vErrors.push(err43);
}
errors++;
}
}
if(data6.floors !== undefined){
let data37 = data6.floors;
if(((!((typeof data37 == "number") && (isFinite(data37)))) && (typeof data37 !== "string")) && (data37 !== null)){
const err44 = {instancePath:instancePath+"/shared/floors",schemaPath:"#/properties/shared/properties/floors/type",keyword:"type",params:{type: schema11.properties.shared.properties.floors.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err44];
}
else {
vErrors.push(err44);
}
errors++;
}
}
if(data6.height !== undefined){
let data38 = data6.height;
if(((!((typeof data38 == "number") && (isFinite(data38)))) && (typeof data38 !== "string")) && (data38 !== null)){
const err45 = {instancePath:instancePath+"/shared/height",schemaPath:"#/properties/shared/properties/height/type",keyword:"type",params:{type: schema11.properties.shared.properties.height.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err45];
}
else {
vErrors.push(err45);
}
errors++;
}
}
}
else {
const err46 = {instancePath:instancePath+"/shared",schemaPath:"#/properties/shared/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err46];
}
else {
vErrors.push(err46);
}
errors++;
}
}
if(data.houses !== undefined){
let data39 = data.houses;
if(Array.isArray(data39)){
if(data39.length > 1000){
const err47 = {instancePath:instancePath+"/houses",schemaPath:"#/properties/houses/maxItems",keyword:"maxItems",params:{limit: 1000},message:"must NOT have more than 1000 items"};
if(vErrors === null){
vErrors = [err47];
}
else {
vErrors.push(err47);
}
errors++;
}
if(data39.length < 1){
const err48 = {instancePath:instancePath+"/houses",schemaPath:"#/properties/houses/minItems",keyword:"minItems",params:{limit: 1},message:"must NOT have fewer than 1 items"};
if(vErrors === null){
vErrors = [err48];
}
else {
vErrors.push(err48);
}
errors++;
}
const len0 = data39.length;
for(let i0=0; i0<len0; i0++){
let data40 = data39[i0];
if(data40 && typeof data40 == "object" && !Array.isArray(data40)){
if(data40.name === undefined){
const err49 = {instancePath:instancePath+"/houses/" + i0,schemaPath:"#/properties/houses/items/required",keyword:"required",params:{missingProperty: "name"},message:"must have required property '"+"name"+"'"};
if(vErrors === null){
vErrors = [err49];
}
else {
vErrors.push(err49);
}
errors++;
}
if(data40.name !== undefined){
if(typeof data40.name !== "string"){
const err50 = {instancePath:instancePath+"/houses/" + i0+"/name",schemaPath:"#/properties/houses/items/properties/name/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err50];
}
else {
vErrors.push(err50);
}
errors++;
}
}
if(data40.method !== undefined){
let data42 = data40.method;
if((typeof data42 !== "string") && (data42 !== null)){
const err51 = {instancePath:instancePath+"/houses/" + i0+"/method",schemaPath:"#/properties/houses/items/properties/method/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.method.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err51];
}
else {
vErrors.push(err51);
}
errors++;
}
if(!(((data42 === "direct") || (data42 === "mix")) || (data42 === null))){
const err52 = {instancePath:instancePath+"/houses/" + i0+"/method",schemaPath:"#/properties/houses/items/properties/method/enum",keyword:"enum",params:{allowedValues: schema11.properties.houses.items.properties.method.enum},message:"must be equal to one of the allowed values"};
if(vErrors === null){
vErrors = [err52];
}
else {
vErrors.push(err52);
}
errors++;
}
}
if(data40.area !== undefined){
let data43 = data40.area;
if(((!((typeof data43 == "number") && (isFinite(data43)))) && (typeof data43 !== "string")) && (data43 !== null)){
const err53 = {instancePath:instancePath+"/houses/" + i0+"/area",schemaPath:"#/properties/houses/items/properties/area/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.area.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err53];
}
else {
vErrors.push(err53);
}
errors++;
}
}
if(data40.sales !== undefined){
let data44 = data40.sales;
if(((!((typeof data44 == "number") && (isFinite(data44)))) && (typeof data44 !== "string")) && (data44 !== null)){
const err54 = {instancePath:instancePath+"/houses/" + i0+"/sales",schemaPath:"#/properties/houses/items/properties/sales/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.sales.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err54];
}
else {
vErrors.push(err54);
}
errors++;
}
}
if(data40.commercial !== undefined){
let data45 = data40.commercial;
if(((!((typeof data45 == "number") && (isFinite(data45)))) && (typeof data45 !== "string")) && (data45 !== null)){
const err55 = {instancePath:instancePath+"/houses/" + i0+"/commercial",schemaPath:"#/properties/houses/items/properties/commercial/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.commercial.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err55];
}
else {
vErrors.push(err55);
}
errors++;
}
}
if(data40.gfa !== undefined){
let data46 = data40.gfa;
if(((!((typeof data46 == "number") && (isFinite(data46)))) && (typeof data46 !== "string")) && (data46 !== null)){
const err56 = {instancePath:instancePath+"/houses/" + i0+"/gfa",schemaPath:"#/properties/houses/items/properties/gfa/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.gfa.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err56];
}
else {
vErrors.push(err56);
}
errors++;
}
}
if(data40.footprint !== undefined){
let data47 = data40.footprint;
if(((!((typeof data47 == "number") && (isFinite(data47)))) && (typeof data47 !== "string")) && (data47 !== null)){
const err57 = {instancePath:instancePath+"/houses/" + i0+"/footprint",schemaPath:"#/properties/houses/items/properties/footprint/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.footprint.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err57];
}
else {
vErrors.push(err57);
}
errors++;
}
}
if(data40.land !== undefined){
let data48 = data40.land;
if(((!((typeof data48 == "number") && (isFinite(data48)))) && (typeof data48 !== "string")) && (data48 !== null)){
const err58 = {instancePath:instancePath+"/houses/" + i0+"/land",schemaPath:"#/properties/houses/items/properties/land/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.land.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err58];
}
else {
vErrors.push(err58);
}
errors++;
}
}
if(data40.green !== undefined){
let data49 = data40.green;
if(((!((typeof data49 == "number") && (isFinite(data49)))) && (typeof data49 !== "string")) && (data49 !== null)){
const err59 = {instancePath:instancePath+"/houses/" + i0+"/green",schemaPath:"#/properties/houses/items/properties/green/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.green.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err59];
}
else {
vErrors.push(err59);
}
errors++;
}
}
if(data40.kids !== undefined){
let data50 = data40.kids;
if(((!((typeof data50 == "number") && (isFinite(data50)))) && (typeof data50 !== "string")) && (data50 !== null)){
const err60 = {instancePath:instancePath+"/houses/" + i0+"/kids",schemaPath:"#/properties/houses/items/properties/kids/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.kids.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err60];
}
else {
vErrors.push(err60);
}
errors++;
}
}
if(data40.sport !== undefined){
let data51 = data40.sport;
if(((!((typeof data51 == "number") && (isFinite(data51)))) && (typeof data51 !== "string")) && (data51 !== null)){
const err61 = {instancePath:instancePath+"/houses/" + i0+"/sport",schemaPath:"#/properties/houses/items/properties/sport/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.sport.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err61];
}
else {
vErrors.push(err61);
}
errors++;
}
}
if(data40.rest !== undefined){
let data52 = data40.rest;
if(((!((typeof data52 == "number") && (isFinite(data52)))) && (typeof data52 !== "string")) && (data52 !== null)){
const err62 = {instancePath:instancePath+"/houses/" + i0+"/rest",schemaPath:"#/properties/houses/items/properties/rest/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.rest.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err62];
}
else {
vErrors.push(err62);
}
errors++;
}
}
if(data40.utility !== undefined){
let data53 = data40.utility;
if(((!((typeof data53 == "number") && (isFinite(data53)))) && (typeof data53 !== "string")) && (data53 !== null)){
const err63 = {instancePath:instancePath+"/houses/" + i0+"/utility",schemaPath:"#/properties/houses/items/properties/utility/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.utility.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err63];
}
else {
vErrors.push(err63);
}
errors++;
}
}
if(data40.apartments !== undefined){
let data54 = data40.apartments;
if(((!((typeof data54 == "number") && (isFinite(data54)))) && (typeof data54 !== "string")) && (data54 !== null)){
const err64 = {instancePath:instancePath+"/houses/" + i0+"/apartments",schemaPath:"#/properties/houses/items/properties/apartments/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.apartments.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err64];
}
else {
vErrors.push(err64);
}
errors++;
}
}
if(data40.population !== undefined){
let data55 = data40.population;
if(((!((typeof data55 == "number") && (isFinite(data55)))) && (typeof data55 !== "string")) && (data55 !== null)){
const err65 = {instancePath:instancePath+"/houses/" + i0+"/population",schemaPath:"#/properties/houses/items/properties/population/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.population.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err65];
}
else {
vErrors.push(err65);
}
errors++;
}
}
if(data40.long !== undefined){
let data56 = data40.long;
if(((!((typeof data56 == "number") && (isFinite(data56)))) && (typeof data56 !== "string")) && (data56 !== null)){
const err66 = {instancePath:instancePath+"/houses/" + i0+"/long",schemaPath:"#/properties/houses/items/properties/long/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.long.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err66];
}
else {
vErrors.push(err66);
}
errors++;
}
}
if(data40.short !== undefined){
let data57 = data40.short;
if(((!((typeof data57 == "number") && (isFinite(data57)))) && (typeof data57 !== "string")) && (data57 !== null)){
const err67 = {instancePath:instancePath+"/houses/" + i0+"/short",schemaPath:"#/properties/houses/items/properties/short/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.short.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err67];
}
else {
vErrors.push(err67);
}
errors++;
}
}
if(data40.longIn !== undefined){
let data58 = data40.longIn;
if(((!((typeof data58 == "number") && (isFinite(data58)))) && (typeof data58 !== "string")) && (data58 !== null)){
const err68 = {instancePath:instancePath+"/houses/" + i0+"/longIn",schemaPath:"#/properties/houses/items/properties/longIn/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.longIn.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err68];
}
else {
vErrors.push(err68);
}
errors++;
}
}
if(data40.shortIn !== undefined){
let data59 = data40.shortIn;
if(((!((typeof data59 == "number") && (isFinite(data59)))) && (typeof data59 !== "string")) && (data59 !== null)){
const err69 = {instancePath:instancePath+"/houses/" + i0+"/shortIn",schemaPath:"#/properties/houses/items/properties/shortIn/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.shortIn.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err69];
}
else {
vErrors.push(err69);
}
errors++;
}
}
if(data40.publicNeed !== undefined){
let data60 = data40.publicNeed;
if(((!((typeof data60 == "number") && (isFinite(data60)))) && (typeof data60 !== "string")) && (data60 !== null)){
const err70 = {instancePath:instancePath+"/houses/" + i0+"/publicNeed",schemaPath:"#/properties/houses/items/properties/publicNeed/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.publicNeed.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err70];
}
else {
vErrors.push(err70);
}
errors++;
}
}
if(data40.publicActual !== undefined){
let data61 = data40.publicActual;
if(((!((typeof data61 == "number") && (isFinite(data61)))) && (typeof data61 !== "string")) && (data61 !== null)){
const err71 = {instancePath:instancePath+"/houses/" + i0+"/publicActual",schemaPath:"#/properties/houses/items/properties/publicActual/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.publicActual.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err71];
}
else {
vErrors.push(err71);
}
errors++;
}
}
if(data40.publicIn !== undefined){
let data62 = data40.publicIn;
if(((!((typeof data62 == "number") && (isFinite(data62)))) && (typeof data62 !== "string")) && (data62 !== null)){
const err72 = {instancePath:instancePath+"/houses/" + i0+"/publicIn",schemaPath:"#/properties/houses/items/properties/publicIn/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.publicIn.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err72];
}
else {
vErrors.push(err72);
}
errors++;
}
}
if(data40.ev !== undefined){
let data63 = data40.ev;
if(((!((typeof data63 == "number") && (isFinite(data63)))) && (typeof data63 !== "string")) && (data63 !== null)){
const err73 = {instancePath:instancePath+"/houses/" + i0+"/ev",schemaPath:"#/properties/houses/items/properties/ev/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.ev.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err73];
}
else {
vErrors.push(err73);
}
errors++;
}
}
if(data40.doo !== undefined){
let data64 = data40.doo;
if(((!((typeof data64 == "number") && (isFinite(data64)))) && (typeof data64 !== "string")) && (data64 !== null)){
const err74 = {instancePath:instancePath+"/houses/" + i0+"/doo",schemaPath:"#/properties/houses/items/properties/doo/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.doo.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err74];
}
else {
vErrors.push(err74);
}
errors++;
}
}
if(data40.school !== undefined){
let data65 = data40.school;
if(((!((typeof data65 == "number") && (isFinite(data65)))) && (typeof data65 !== "string")) && (data65 !== null)){
const err75 = {instancePath:instancePath+"/houses/" + i0+"/school",schemaPath:"#/properties/houses/items/properties/school/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.school.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err75];
}
else {
vErrors.push(err75);
}
errors++;
}
}
if(data40.historicNeed !== undefined){
let data66 = data40.historicNeed;
if(((!((typeof data66 == "number") && (isFinite(data66)))) && (typeof data66 !== "string")) && (data66 !== null)){
const err76 = {instancePath:instancePath+"/houses/" + i0+"/historicNeed",schemaPath:"#/properties/houses/items/properties/historicNeed/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.historicNeed.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err76];
}
else {
vErrors.push(err76);
}
errors++;
}
}
if(data40.historicActual !== undefined){
let data67 = data40.historicActual;
if(((!((typeof data67 == "number") && (isFinite(data67)))) && (typeof data67 !== "string")) && (data67 !== null)){
const err77 = {instancePath:instancePath+"/houses/" + i0+"/historicActual",schemaPath:"#/properties/houses/items/properties/historicActual/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.historicActual.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err77];
}
else {
vErrors.push(err77);
}
errors++;
}
}
if(data40.unclassified !== undefined){
let data68 = data40.unclassified;
if(((!((typeof data68 == "number") && (isFinite(data68)))) && (typeof data68 !== "string")) && (data68 !== null)){
const err78 = {instancePath:instancePath+"/houses/" + i0+"/unclassified",schemaPath:"#/properties/houses/items/properties/unclassified/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.unclassified.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err78];
}
else {
vErrors.push(err78);
}
errors++;
}
}
if(data40.ageDoo !== undefined){
let data69 = data40.ageDoo;
if(((!((typeof data69 == "number") && (isFinite(data69)))) && (typeof data69 !== "string")) && (data69 !== null)){
const err79 = {instancePath:instancePath+"/houses/" + i0+"/ageDoo",schemaPath:"#/properties/houses/items/properties/ageDoo/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.ageDoo.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err79];
}
else {
vErrors.push(err79);
}
errors++;
}
}
if(data40.ageSchool !== undefined){
let data70 = data40.ageSchool;
if(((!((typeof data70 == "number") && (isFinite(data70)))) && (typeof data70 !== "string")) && (data70 !== null)){
const err80 = {instancePath:instancePath+"/houses/" + i0+"/ageSchool",schemaPath:"#/properties/houses/items/properties/ageSchool/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.ageSchool.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err80];
}
else {
vErrors.push(err80);
}
errors++;
}
}
if(data40.ageSenior !== undefined){
let data71 = data40.ageSenior;
if(((!((typeof data71 == "number") && (isFinite(data71)))) && (typeof data71 !== "string")) && (data71 !== null)){
const err81 = {instancePath:instancePath+"/houses/" + i0+"/ageSenior",schemaPath:"#/properties/houses/items/properties/ageSenior/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.ageSenior.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err81];
}
else {
vErrors.push(err81);
}
errors++;
}
}
if(data40.electric !== undefined){
let data72 = data40.electric;
if(((!((typeof data72 == "number") && (isFinite(data72)))) && (typeof data72 !== "string")) && (data72 !== null)){
const err82 = {instancePath:instancePath+"/houses/" + i0+"/electric",schemaPath:"#/properties/houses/items/properties/electric/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.electric.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err82];
}
else {
vErrors.push(err82);
}
errors++;
}
}
if(data40.floors !== undefined){
let data73 = data40.floors;
if(((!((typeof data73 == "number") && (isFinite(data73)))) && (typeof data73 !== "string")) && (data73 !== null)){
const err83 = {instancePath:instancePath+"/houses/" + i0+"/floors",schemaPath:"#/properties/houses/items/properties/floors/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.floors.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err83];
}
else {
vErrors.push(err83);
}
errors++;
}
}
if(data40.height !== undefined){
let data74 = data40.height;
if(((!((typeof data74 == "number") && (isFinite(data74)))) && (typeof data74 !== "string")) && (data74 !== null)){
const err84 = {instancePath:instancePath+"/houses/" + i0+"/height",schemaPath:"#/properties/houses/items/properties/height/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.height.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err84];
}
else {
vErrors.push(err84);
}
errors++;
}
}
if(data40.mix !== undefined){
let data75 = data40.mix;
if((!(Array.isArray(data75))) && (data75 !== null)){
const err85 = {instancePath:instancePath+"/houses/" + i0+"/mix",schemaPath:"#/properties/houses/items/properties/mix/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.mix.type},message:"must be array,null"};
if(vErrors === null){
vErrors = [err85];
}
else {
vErrors.push(err85);
}
errors++;
}
if(Array.isArray(data75)){
if(data75.length > 1000){
const err86 = {instancePath:instancePath+"/houses/" + i0+"/mix",schemaPath:"#/properties/houses/items/properties/mix/maxItems",keyword:"maxItems",params:{limit: 1000},message:"must NOT have more than 1000 items"};
if(vErrors === null){
vErrors = [err86];
}
else {
vErrors.push(err86);
}
errors++;
}
if(data75.length < 0){
const err87 = {instancePath:instancePath+"/houses/" + i0+"/mix",schemaPath:"#/properties/houses/items/properties/mix/minItems",keyword:"minItems",params:{limit: 0},message:"must NOT have fewer than 0 items"};
if(vErrors === null){
vErrors = [err87];
}
else {
vErrors.push(err87);
}
errors++;
}
const len1 = data75.length;
for(let i1=0; i1<len1; i1++){
let data76 = data75[i1];
if(data76 && typeof data76 == "object" && !Array.isArray(data76)){
if(data76.name !== undefined){
let data77 = data76.name;
if((typeof data77 !== "string") && (data77 !== null)){
const err88 = {instancePath:instancePath+"/houses/" + i0+"/mix/" + i1+"/name",schemaPath:"#/properties/houses/items/properties/mix/items/properties/name/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.mix.items.properties.name.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err88];
}
else {
vErrors.push(err88);
}
errors++;
}
}
if(data76.count !== undefined){
let data78 = data76.count;
if(((!((typeof data78 == "number") && (isFinite(data78)))) && (typeof data78 !== "string")) && (data78 !== null)){
const err89 = {instancePath:instancePath+"/houses/" + i0+"/mix/" + i1+"/count",schemaPath:"#/properties/houses/items/properties/mix/items/properties/count/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.mix.items.properties.count.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err89];
}
else {
vErrors.push(err89);
}
errors++;
}
}
if(data76.avg !== undefined){
let data79 = data76.avg;
if(((!((typeof data79 == "number") && (isFinite(data79)))) && (typeof data79 !== "string")) && (data79 !== null)){
const err90 = {instancePath:instancePath+"/houses/" + i0+"/mix/" + i1+"/avg",schemaPath:"#/properties/houses/items/properties/mix/items/properties/avg/type",keyword:"type",params:{type: schema11.properties.houses.items.properties.mix.items.properties.avg.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err90];
}
else {
vErrors.push(err90);
}
errors++;
}
}
}
else {
const err91 = {instancePath:instancePath+"/houses/" + i0+"/mix/" + i1,schemaPath:"#/properties/houses/items/properties/mix/items/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err91];
}
else {
vErrors.push(err91);
}
errors++;
}
}
}
}
}
else {
const err92 = {instancePath:instancePath+"/houses/" + i0,schemaPath:"#/properties/houses/items/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err92];
}
else {
vErrors.push(err92);
}
errors++;
}
}
}
else {
const err93 = {instancePath:instancePath+"/houses",schemaPath:"#/properties/houses/type",keyword:"type",params:{type: "array"},message:"must be array"};
if(vErrors === null){
vErrors = [err93];
}
else {
vErrors.push(err93);
}
errors++;
}
}
if(data.planning !== undefined){
let data80 = data.planning;
if((!(data80 && typeof data80 == "object" && !Array.isArray(data80))) && (data80 !== null)){
const err94 = {instancePath:instancePath+"/planning",schemaPath:"#/properties/planning/type",keyword:"type",params:{type: schema11.properties.planning.type},message:"must be object,null"};
if(vErrors === null){
vErrors = [err94];
}
else {
vErrors.push(err94);
}
errors++;
}
if(data80 && typeof data80 == "object" && !Array.isArray(data80)){
if(data80.site !== undefined){
let data81 = data80.site;
if((!(data81 && typeof data81 == "object" && !Array.isArray(data81))) && (data81 !== null)){
const err95 = {instancePath:instancePath+"/planning/site",schemaPath:"#/properties/planning/properties/site/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.type},message:"must be object,null"};
if(vErrors === null){
vErrors = [err95];
}
else {
vErrors.push(err95);
}
errors++;
}
if(data81 && typeof data81 == "object" && !Array.isArray(data81)){
if(data81.cad !== undefined){
let data82 = data81.cad;
if((typeof data82 !== "string") && (data82 !== null)){
const err96 = {instancePath:instancePath+"/planning/site/cad",schemaPath:"#/properties/planning/properties/site/properties/cad/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.cad.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err96];
}
else {
vErrors.push(err96);
}
errors++;
}
}
if(data81.gpzu !== undefined){
let data83 = data81.gpzu;
if((typeof data83 !== "string") && (data83 !== null)){
const err97 = {instancePath:instancePath+"/planning/site/gpzu",schemaPath:"#/properties/planning/properties/site/properties/gpzu/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.gpzu.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err97];
}
else {
vErrors.push(err97);
}
errors++;
}
}
if(data81.pzz !== undefined){
let data84 = data81.pzz;
if((typeof data84 !== "string") && (data84 !== null)){
const err98 = {instancePath:instancePath+"/planning/site/pzz",schemaPath:"#/properties/planning/properties/site/properties/pzz/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.pzz.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err98];
}
else {
vErrors.push(err98);
}
errors++;
}
}
if(data81.regStatus !== undefined){
let data85 = data81.regStatus;
if((typeof data85 !== "string") && (data85 !== null)){
const err99 = {instancePath:instancePath+"/planning/site/regStatus",schemaPath:"#/properties/planning/properties/site/properties/regStatus/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.regStatus.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err99];
}
else {
vErrors.push(err99);
}
errors++;
}
}
if(data81.land !== undefined){
let data86 = data81.land;
if(((!((typeof data86 == "number") && (isFinite(data86)))) && (typeof data86 !== "string")) && (data86 !== null)){
const err100 = {instancePath:instancePath+"/planning/site/land",schemaPath:"#/properties/planning/properties/site/properties/land/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.land.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err100];
}
else {
vErrors.push(err100);
}
errors++;
}
}
if(data81.excluded !== undefined){
let data87 = data81.excluded;
if(((!((typeof data87 == "number") && (isFinite(data87)))) && (typeof data87 !== "string")) && (data87 !== null)){
const err101 = {instancePath:instancePath+"/planning/site/excluded",schemaPath:"#/properties/planning/properties/site/properties/excluded/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.excluded.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err101];
}
else {
vErrors.push(err101);
}
errors++;
}
}
if(data81.roads !== undefined){
let data88 = data81.roads;
if(((!((typeof data88 == "number") && (isFinite(data88)))) && (typeof data88 !== "string")) && (data88 !== null)){
const err102 = {instancePath:instancePath+"/planning/site/roads",schemaPath:"#/properties/planning/properties/site/properties/roads/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.roads.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err102];
}
else {
vErrors.push(err102);
}
errors++;
}
}
if(data81.green !== undefined){
let data89 = data81.green;
if(((!((typeof data89 == "number") && (isFinite(data89)))) && (typeof data89 !== "string")) && (data89 !== null)){
const err103 = {instancePath:instancePath+"/planning/site/green",schemaPath:"#/properties/planning/properties/site/properties/green/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.green.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err103];
}
else {
vErrors.push(err103);
}
errors++;
}
}
if(data81.reserve !== undefined){
let data90 = data81.reserve;
if(((!((typeof data90 == "number") && (isFinite(data90)))) && (typeof data90 !== "string")) && (data90 !== null)){
const err104 = {instancePath:instancePath+"/planning/site/reserve",schemaPath:"#/properties/planning/properties/site/properties/reserve/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.reserve.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err104];
}
else {
vErrors.push(err104);
}
errors++;
}
}
if(data81.perPlace !== undefined){
let data91 = data81.perPlace;
if(((!((typeof data91 == "number") && (isFinite(data91)))) && (typeof data91 !== "string")) && (data91 !== null)){
const err105 = {instancePath:instancePath+"/planning/site/perPlace",schemaPath:"#/properties/planning/properties/site/properties/perPlace/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.perPlace.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err105];
}
else {
vErrors.push(err105);
}
errors++;
}
}
if(data81.kpd !== undefined){
let data92 = data81.kpd;
if(((!((typeof data92 == "number") && (isFinite(data92)))) && (typeof data92 !== "string")) && (data92 !== null)){
const err106 = {instancePath:instancePath+"/planning/site/kpd",schemaPath:"#/properties/planning/properties/site/properties/kpd/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.kpd.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err106];
}
else {
vErrors.push(err106);
}
errors++;
}
}
if(data81.kz !== undefined){
let data93 = data81.kz;
if(((!((typeof data93 == "number") && (isFinite(data93)))) && (typeof data93 !== "string")) && (data93 !== null)){
const err107 = {instancePath:instancePath+"/planning/site/kz",schemaPath:"#/properties/planning/properties/site/properties/kz/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.kz.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err107];
}
else {
vErrors.push(err107);
}
errors++;
}
}
if(data81.floors !== undefined){
let data94 = data81.floors;
if(((!((typeof data94 == "number") && (isFinite(data94)))) && (typeof data94 !== "string")) && (data94 !== null)){
const err108 = {instancePath:instancePath+"/planning/site/floors",schemaPath:"#/properties/planning/properties/site/properties/floors/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.floors.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err108];
}
else {
vErrors.push(err108);
}
errors++;
}
}
if(data81.density !== undefined){
let data95 = data81.density;
if(((!((typeof data95 == "number") && (isFinite(data95)))) && (typeof data95 !== "string")) && (data95 !== null)){
const err109 = {instancePath:instancePath+"/planning/site/density",schemaPath:"#/properties/planning/properties/site/properties/density/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.density.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err109];
}
else {
vErrors.push(err109);
}
errors++;
}
}
if(data81.parkPerFlat !== undefined){
let data96 = data81.parkPerFlat;
if(((!((typeof data96 == "number") && (isFinite(data96)))) && (typeof data96 !== "string")) && (data96 !== null)){
const err110 = {instancePath:instancePath+"/planning/site/parkPerFlat",schemaPath:"#/properties/planning/properties/site/properties/parkPerFlat/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.parkPerFlat.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err110];
}
else {
vErrors.push(err110);
}
errors++;
}
}
if(data81.publicPark !== undefined){
let data97 = data81.publicPark;
if(((!((typeof data97 == "number") && (isFinite(data97)))) && (typeof data97 !== "string")) && (data97 !== null)){
const err111 = {instancePath:instancePath+"/planning/site/publicPark",schemaPath:"#/properties/planning/properties/site/properties/publicPark/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.publicPark.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err111];
}
else {
vErrors.push(err111);
}
errors++;
}
}
if(data81.parkCap !== undefined){
let data98 = data81.parkCap;
if(((!((typeof data98 == "number") && (isFinite(data98)))) && (typeof data98 !== "string")) && (data98 !== null)){
const err112 = {instancePath:instancePath+"/planning/site/parkCap",schemaPath:"#/properties/planning/properties/site/properties/parkCap/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.parkCap.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err112];
}
else {
vErrors.push(err112);
}
errors++;
}
}
if(data81.commPer24 !== undefined){
let data99 = data81.commPer24;
if(((!((typeof data99 == "number") && (isFinite(data99)))) && (typeof data99 !== "string")) && (data99 !== null)){
const err113 = {instancePath:instancePath+"/planning/site/commPer24",schemaPath:"#/properties/planning/properties/site/properties/commPer24/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.commPer24.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err113];
}
else {
vErrors.push(err113);
}
errors++;
}
}
if(data81.dooRate55 !== undefined){
let data100 = data81.dooRate55;
if(((!((typeof data100 == "number") && (isFinite(data100)))) && (typeof data100 !== "string")) && (data100 !== null)){
const err114 = {instancePath:instancePath+"/planning/site/dooRate55",schemaPath:"#/properties/planning/properties/site/properties/dooRate55/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.dooRate55.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err114];
}
else {
vErrors.push(err114);
}
errors++;
}
}
if(data81.schoolRate55 !== undefined){
let data101 = data81.schoolRate55;
if(((!((typeof data101 == "number") && (isFinite(data101)))) && (typeof data101 !== "string")) && (data101 !== null)){
const err115 = {instancePath:instancePath+"/planning/site/schoolRate55",schemaPath:"#/properties/planning/properties/site/properties/schoolRate55/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.schoolRate55.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err115];
}
else {
vErrors.push(err115);
}
errors++;
}
}
if(data81.maxFootprint !== undefined){
let data102 = data81.maxFootprint;
if(((!((typeof data102 == "number") && (isFinite(data102)))) && (typeof data102 !== "string")) && (data102 !== null)){
const err116 = {instancePath:instancePath+"/planning/site/maxFootprint",schemaPath:"#/properties/planning/properties/site/properties/maxFootprint/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.maxFootprint.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err116];
}
else {
vErrors.push(err116);
}
errors++;
}
}
if(data81.cases !== undefined){
let data103 = data81.cases;
if((!(Array.isArray(data103))) && (data103 !== null)){
const err117 = {instancePath:instancePath+"/planning/site/cases",schemaPath:"#/properties/planning/properties/site/properties/cases/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.cases.type},message:"must be array,null"};
if(vErrors === null){
vErrors = [err117];
}
else {
vErrors.push(err117);
}
errors++;
}
if(Array.isArray(data103)){
if(data103.length > 100){
const err118 = {instancePath:instancePath+"/planning/site/cases",schemaPath:"#/properties/planning/properties/site/properties/cases/maxItems",keyword:"maxItems",params:{limit: 100},message:"must NOT have more than 100 items"};
if(vErrors === null){
vErrors = [err118];
}
else {
vErrors.push(err118);
}
errors++;
}
if(data103.length < 0){
const err119 = {instancePath:instancePath+"/planning/site/cases",schemaPath:"#/properties/planning/properties/site/properties/cases/minItems",keyword:"minItems",params:{limit: 0},message:"must NOT have fewer than 0 items"};
if(vErrors === null){
vErrors = [err119];
}
else {
vErrors.push(err119);
}
errors++;
}
const len2 = data103.length;
for(let i2=0; i2<len2; i2++){
let data104 = data103[i2];
if(data104 && typeof data104 == "object" && !Array.isArray(data104)){
if(data104.kz !== undefined){
let data105 = data104.kz;
if(((!((typeof data105 == "number") && (isFinite(data105)))) && (typeof data105 !== "string")) && (data105 !== null)){
const err120 = {instancePath:instancePath+"/planning/site/cases/" + i2+"/kz",schemaPath:"#/properties/planning/properties/site/properties/cases/items/properties/kz/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.cases.items.properties.kz.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err120];
}
else {
vErrors.push(err120);
}
errors++;
}
}
if(data104.floors !== undefined){
let data106 = data104.floors;
if(((!((typeof data106 == "number") && (isFinite(data106)))) && (typeof data106 !== "string")) && (data106 !== null)){
const err121 = {instancePath:instancePath+"/planning/site/cases/" + i2+"/floors",schemaPath:"#/properties/planning/properties/site/properties/cases/items/properties/floors/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.cases.items.properties.floors.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err121];
}
else {
vErrors.push(err121);
}
errors++;
}
}
if(data104.eff !== undefined){
let data107 = data104.eff;
if(((!((typeof data107 == "number") && (isFinite(data107)))) && (typeof data107 !== "string")) && (data107 !== null)){
const err122 = {instancePath:instancePath+"/planning/site/cases/" + i2+"/eff",schemaPath:"#/properties/planning/properties/site/properties/cases/items/properties/eff/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.cases.items.properties.eff.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err122];
}
else {
vErrors.push(err122);
}
errors++;
}
}
if(data104.avg !== undefined){
let data108 = data104.avg;
if(((!((typeof data108 == "number") && (isFinite(data108)))) && (typeof data108 !== "string")) && (data108 !== null)){
const err123 = {instancePath:instancePath+"/planning/site/cases/" + i2+"/avg",schemaPath:"#/properties/planning/properties/site/properties/cases/items/properties/avg/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.cases.items.properties.avg.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err123];
}
else {
vErrors.push(err123);
}
errors++;
}
}
if(data104.comm !== undefined){
let data109 = data104.comm;
if(((!((typeof data109 == "number") && (isFinite(data109)))) && (typeof data109 !== "string")) && (data109 !== null)){
const err124 = {instancePath:instancePath+"/planning/site/cases/" + i2+"/comm",schemaPath:"#/properties/planning/properties/site/properties/cases/items/properties/comm/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.cases.items.properties.comm.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err124];
}
else {
vErrors.push(err124);
}
errors++;
}
}
if(data104.people !== undefined){
let data110 = data104.people;
if(((!((typeof data110 == "number") && (isFinite(data110)))) && (typeof data110 !== "string")) && (data110 !== null)){
const err125 = {instancePath:instancePath+"/planning/site/cases/" + i2+"/people",schemaPath:"#/properties/planning/properties/site/properties/cases/items/properties/people/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.cases.items.properties.people.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err125];
}
else {
vErrors.push(err125);
}
errors++;
}
}
if(data104.under !== undefined){
let data111 = data104.under;
if(((!((typeof data111 == "number") && (isFinite(data111)))) && (typeof data111 !== "string")) && (data111 !== null)){
const err126 = {instancePath:instancePath+"/planning/site/cases/" + i2+"/under",schemaPath:"#/properties/planning/properties/site/properties/cases/items/properties/under/type",keyword:"type",params:{type: schema11.properties.planning.properties.site.properties.cases.items.properties.under.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err126];
}
else {
vErrors.push(err126);
}
errors++;
}
}
}
else {
const err127 = {instancePath:instancePath+"/planning/site/cases/" + i2,schemaPath:"#/properties/planning/properties/site/properties/cases/items/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err127];
}
else {
vErrors.push(err127);
}
errors++;
}
}
}
}
}
}
}
}
if(data.gip !== undefined){
let data112 = data.gip;
if((!(data112 && typeof data112 == "object" && !Array.isArray(data112))) && (data112 !== null)){
const err128 = {instancePath:instancePath+"/gip",schemaPath:"#/properties/gip/type",keyword:"type",params:{type: schema11.properties.gip.type},message:"must be object,null"};
if(vErrors === null){
vErrors = [err128];
}
else {
vErrors.push(err128);
}
errors++;
}
if(data112 && typeof data112 == "object" && !Array.isArray(data112)){
if(data112.land !== undefined){
let data113 = data112.land;
if((!(data113 && typeof data113 == "object" && !Array.isArray(data113))) && (data113 !== null)){
const err129 = {instancePath:instancePath+"/gip/land",schemaPath:"#/properties/gip/properties/land/type",keyword:"type",params:{type: schema11.properties.gip.properties.land.type},message:"must be object,null"};
if(vErrors === null){
vErrors = [err129];
}
else {
vErrors.push(err129);
}
errors++;
}
if(data113 && typeof data113 == "object" && !Array.isArray(data113)){
if(data113.cad !== undefined){
let data114 = data113.cad;
if((typeof data114 !== "string") && (data114 !== null)){
const err130 = {instancePath:instancePath+"/gip/land/cad",schemaPath:"#/properties/gip/properties/land/properties/cad/type",keyword:"type",params:{type: schema11.properties.gip.properties.land.properties.cad.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err130];
}
else {
vErrors.push(err130);
}
errors++;
}
}
if(data113.gpzu !== undefined){
let data115 = data113.gpzu;
if((typeof data115 !== "string") && (data115 !== null)){
const err131 = {instancePath:instancePath+"/gip/land/gpzu",schemaPath:"#/properties/gip/properties/land/properties/gpzu/type",keyword:"type",params:{type: schema11.properties.gip.properties.land.properties.gpzu.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err131];
}
else {
vErrors.push(err131);
}
errors++;
}
}
if(data113.pzz !== undefined){
let data116 = data113.pzz;
if((typeof data116 !== "string") && (data116 !== null)){
const err132 = {instancePath:instancePath+"/gip/land/pzz",schemaPath:"#/properties/gip/properties/land/properties/pzz/type",keyword:"type",params:{type: schema11.properties.gip.properties.land.properties.pzz.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err132];
}
else {
vErrors.push(err132);
}
errors++;
}
}
if(data113.regStatus !== undefined){
let data117 = data113.regStatus;
if((typeof data117 !== "string") && (data117 !== null)){
const err133 = {instancePath:instancePath+"/gip/land/regStatus",schemaPath:"#/properties/gip/properties/land/properties/regStatus/type",keyword:"type",params:{type: schema11.properties.gip.properties.land.properties.regStatus.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err133];
}
else {
vErrors.push(err133);
}
errors++;
}
}
if(data113.land !== undefined){
let data118 = data113.land;
if(((!((typeof data118 == "number") && (isFinite(data118)))) && (typeof data118 !== "string")) && (data118 !== null)){
const err134 = {instancePath:instancePath+"/gip/land/land",schemaPath:"#/properties/gip/properties/land/properties/land/type",keyword:"type",params:{type: schema11.properties.gip.properties.land.properties.land.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err134];
}
else {
vErrors.push(err134);
}
errors++;
}
}
if(data113.maxKz !== undefined){
let data119 = data113.maxKz;
if(((!((typeof data119 == "number") && (isFinite(data119)))) && (typeof data119 !== "string")) && (data119 !== null)){
const err135 = {instancePath:instancePath+"/gip/land/maxKz",schemaPath:"#/properties/gip/properties/land/properties/maxKz/type",keyword:"type",params:{type: schema11.properties.gip.properties.land.properties.maxKz.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err135];
}
else {
vErrors.push(err135);
}
errors++;
}
}
if(data113.maxKpd !== undefined){
let data120 = data113.maxKpd;
if(((!((typeof data120 == "number") && (isFinite(data120)))) && (typeof data120 !== "string")) && (data120 !== null)){
const err136 = {instancePath:instancePath+"/gip/land/maxKpd",schemaPath:"#/properties/gip/properties/land/properties/maxKpd/type",keyword:"type",params:{type: schema11.properties.gip.properties.land.properties.maxKpd.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err136];
}
else {
vErrors.push(err136);
}
errors++;
}
}
if(data113.maxFloors !== undefined){
let data121 = data113.maxFloors;
if(((!((typeof data121 == "number") && (isFinite(data121)))) && (typeof data121 !== "string")) && (data121 !== null)){
const err137 = {instancePath:instancePath+"/gip/land/maxFloors",schemaPath:"#/properties/gip/properties/land/properties/maxFloors/type",keyword:"type",params:{type: schema11.properties.gip.properties.land.properties.maxFloors.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err137];
}
else {
vErrors.push(err137);
}
errors++;
}
}
if(data113.maxHeight !== undefined){
let data122 = data113.maxHeight;
if(((!((typeof data122 == "number") && (isFinite(data122)))) && (typeof data122 !== "string")) && (data122 !== null)){
const err138 = {instancePath:instancePath+"/gip/land/maxHeight",schemaPath:"#/properties/gip/properties/land/properties/maxHeight/type",keyword:"type",params:{type: schema11.properties.gip.properties.land.properties.maxHeight.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err138];
}
else {
vErrors.push(err138);
}
errors++;
}
}
if(data113.minArea !== undefined){
let data123 = data113.minArea;
if(((!((typeof data123 == "number") && (isFinite(data123)))) && (typeof data123 !== "string")) && (data123 !== null)){
const err139 = {instancePath:instancePath+"/gip/land/minArea",schemaPath:"#/properties/gip/properties/land/properties/minArea/type",keyword:"type",params:{type: schema11.properties.gip.properties.land.properties.minArea.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err139];
}
else {
vErrors.push(err139);
}
errors++;
}
}
if(data113.maxArea !== undefined){
let data124 = data113.maxArea;
if(((!((typeof data124 == "number") && (isFinite(data124)))) && (typeof data124 !== "string")) && (data124 !== null)){
const err140 = {instancePath:instancePath+"/gip/land/maxArea",schemaPath:"#/properties/gip/properties/land/properties/maxArea/type",keyword:"type",params:{type: schema11.properties.gip.properties.land.properties.maxArea.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err140];
}
else {
vErrors.push(err140);
}
errors++;
}
}
}
}
}
}
if(data.rso32 !== undefined){
let data125 = data.rso32;
if((!(data125 && typeof data125 == "object" && !Array.isArray(data125))) && (data125 !== null)){
const err141 = {instancePath:instancePath+"/rso32",schemaPath:"#/properties/rso32/type",keyword:"type",params:{type: schema11.properties.rso32.type},message:"must be object,null"};
if(vErrors === null){
vErrors = [err141];
}
else {
vErrors.push(err141);
}
errors++;
}
if(data125 && typeof data125 == "object" && !Array.isArray(data125)){
if(data125.profiles === undefined){
const err142 = {instancePath:instancePath+"/rso32",schemaPath:"#/properties/rso32/required",keyword:"required",params:{missingProperty: "profiles"},message:"must have required property '"+"profiles"+"'"};
if(vErrors === null){
vErrors = [err142];
}
else {
vErrors.push(err142);
}
errors++;
}
if(data125.active === undefined){
const err143 = {instancePath:instancePath+"/rso32",schemaPath:"#/properties/rso32/required",keyword:"required",params:{missingProperty: "active"},message:"must have required property '"+"active"+"'"};
if(vErrors === null){
vErrors = [err143];
}
else {
vErrors.push(err143);
}
errors++;
}
if(data125.profiles !== undefined){
let data126 = data125.profiles;
if(Array.isArray(data126)){
if(data126.length > 30){
const err144 = {instancePath:instancePath+"/rso32/profiles",schemaPath:"#/properties/rso32/properties/profiles/maxItems",keyword:"maxItems",params:{limit: 30},message:"must NOT have more than 30 items"};
if(vErrors === null){
vErrors = [err144];
}
else {
vErrors.push(err144);
}
errors++;
}
if(data126.length < 1){
const err145 = {instancePath:instancePath+"/rso32/profiles",schemaPath:"#/properties/rso32/properties/profiles/minItems",keyword:"minItems",params:{limit: 1},message:"must NOT have fewer than 1 items"};
if(vErrors === null){
vErrors = [err145];
}
else {
vErrors.push(err145);
}
errors++;
}
const len3 = data126.length;
for(let i3=0; i3<len3; i3++){
let data127 = data126[i3];
if(data127 && typeof data127 == "object" && !Array.isArray(data127)){
if(data127.scope === undefined){
const err146 = {instancePath:instancePath+"/rso32/profiles/" + i3,schemaPath:"#/properties/rso32/properties/profiles/items/required",keyword:"required",params:{missingProperty: "scope"},message:"must have required property '"+"scope"+"'"};
if(vErrors === null){
vErrors = [err146];
}
else {
vErrors.push(err146);
}
errors++;
}
if(data127.systems === undefined){
const err147 = {instancePath:instancePath+"/rso32/profiles/" + i3,schemaPath:"#/properties/rso32/properties/profiles/items/required",keyword:"required",params:{missingProperty: "systems"},message:"must have required property '"+"systems"+"'"};
if(vErrors === null){
vErrors = [err147];
}
else {
vErrors.push(err147);
}
errors++;
}
if(data127.label !== undefined){
let data128 = data127.label;
if((typeof data128 !== "string") && (data128 !== null)){
const err148 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/label",schemaPath:"#/properties/rso32/properties/profiles/items/properties/label/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.label.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err148];
}
else {
vErrors.push(err148);
}
errors++;
}
}
if(data127.scope !== undefined){
let data129 = data127.scope;
if(!((data129 === "project") || (data129 === "detail"))){
const err149 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/scope",schemaPath:"#/properties/rso32/properties/profiles/items/properties/scope/enum",keyword:"enum",params:{allowedValues: schema11.properties.rso32.properties.profiles.items.properties.scope.enum},message:"must be equal to one of the allowed values"};
if(vErrors === null){
vErrors = [err149];
}
else {
vErrors.push(err149);
}
errors++;
}
}
if(data127.detail !== undefined){
let data130 = data127.detail;
if((typeof data130 !== "string") && (data130 !== null)){
const err150 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/detail",schemaPath:"#/properties/rso32/properties/profiles/items/properties/detail/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.detail.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err150];
}
else {
vErrors.push(err150);
}
errors++;
}
}
if(data127.systems !== undefined){
let data131 = data127.systems;
if(data131 && typeof data131 == "object" && !Array.isArray(data131)){
if(data131.power !== undefined){
let data132 = data131.power;
if(data132 && typeof data132 == "object" && !Array.isArray(data132)){
if(data132.mode !== undefined){
let data133 = data132.mode;
if(!((((((((data133 === "") || (data133 === "auto")) || (data133 === "linked")) || (data133 === "manual")) || (data133 === "na")) || (data133 === "vk")) || (data133 === "mix56")) || (data133 === null))){
const err151 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/power/mode",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/power/properties/mode/enum",keyword:"enum",params:{allowedValues: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.power.properties.mode.enum},message:"must be equal to one of the allowed values"};
if(vErrors === null){
vErrors = [err151];
}
else {
vErrors.push(err151);
}
errors++;
}
}
if(data132.tu !== undefined){
let data134 = data132.tu;
if(((!((typeof data134 == "number") && (isFinite(data134)))) && (typeof data134 !== "string")) && (data134 !== null)){
const err152 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/power/tu",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/power/properties/tu/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.power.properties.tu.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err152];
}
else {
vErrors.push(err152);
}
errors++;
}
}
if(data132.requested34 !== undefined){
let data135 = data132.requested34;
if(((!((typeof data135 == "number") && (isFinite(data135)))) && (typeof data135 !== "string")) && (data135 !== null)){
const err153 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/power/requested34",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/power/properties/requested34/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.power.properties.requested34.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err153];
}
else {
vErrors.push(err153);
}
errors++;
}
}
if(data132.p !== undefined){
let data136 = data132.p;
if(((!((typeof data136 == "number") && (isFinite(data136)))) && (typeof data136 !== "string")) && (data136 !== null)){
const err154 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/power/p",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/power/properties/p/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.power.properties.p.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err154];
}
else {
vErrors.push(err154);
}
errors++;
}
}
if(data132.pExtra !== undefined){
let data137 = data132.pExtra;
if(((!((typeof data137 == "number") && (isFinite(data137)))) && (typeof data137 !== "string")) && (data137 !== null)){
const err155 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/power/pExtra",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/power/properties/pExtra/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.power.properties.pExtra.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err155];
}
else {
vErrors.push(err155);
}
errors++;
}
}
if(data132.pFire !== undefined){
let data138 = data132.pFire;
if(((!((typeof data138 == "number") && (isFinite(data138)))) && (typeof data138 !== "string")) && (data138 !== null)){
const err156 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/power/pFire",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/power/properties/pFire/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.power.properties.pFire.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err156];
}
else {
vErrors.push(err156);
}
errors++;
}
}
if(data132.pf !== undefined){
let data139 = data132.pf;
if(((!((typeof data139 == "number") && (isFinite(data139)))) && (typeof data139 !== "string")) && (data139 !== null)){
const err157 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/power/pf",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/power/properties/pf/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.power.properties.pf.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err157];
}
else {
vErrors.push(err157);
}
errors++;
}
}
if(data132.u !== undefined){
let data140 = data132.u;
if(((!((typeof data140 == "number") && (isFinite(data140)))) && (typeof data140 !== "string")) && (data140 !== null)){
const err158 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/power/u",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/power/properties/u/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.power.properties.u.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err158];
}
else {
vErrors.push(err158);
}
errors++;
}
}
if(data132.org !== undefined){
let data141 = data132.org;
if((typeof data141 !== "string") && (data141 !== null)){
const err159 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/power/org",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/power/properties/org/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.power.properties.org.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err159];
}
else {
vErrors.push(err159);
}
errors++;
}
}
if(data132.point !== undefined){
let data142 = data132.point;
if((typeof data142 !== "string") && (data142 !== null)){
const err160 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/power/point",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/power/properties/point/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.power.properties.point.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err160];
}
else {
vErrors.push(err160);
}
errors++;
}
}
if(data132.basis !== undefined){
let data143 = data132.basis;
if((typeof data143 !== "string") && (data143 !== null)){
const err161 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/power/basis",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/power/properties/basis/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.power.properties.basis.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err161];
}
else {
vErrors.push(err161);
}
errors++;
}
}
if(data132.tuRef !== undefined){
let data144 = data132.tuRef;
if((typeof data144 !== "string") && (data144 !== null)){
const err162 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/power/tuRef",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/power/properties/tuRef/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.power.properties.tuRef.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err162];
}
else {
vErrors.push(err162);
}
errors++;
}
}
if(data132.basis34 !== undefined){
let data145 = data132.basis34;
if((typeof data145 !== "string") && (data145 !== null)){
const err163 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/power/basis34",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/power/properties/basis34/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.power.properties.basis34.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err163];
}
else {
vErrors.push(err163);
}
errors++;
}
}
if(data132.tuIssued66 !== undefined){
if(typeof data132.tuIssued66 !== "string"){
const err164 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/power/tuIssued66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/power/properties/tuIssued66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err164];
}
else {
vErrors.push(err164);
}
errors++;
}
}
if(data132.tuUntil66 !== undefined){
if(typeof data132.tuUntil66 !== "string"){
const err165 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/power/tuUntil66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/power/properties/tuUntil66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err165];
}
else {
vErrors.push(err165);
}
errors++;
}
}
if(data132.tuOrg66 !== undefined){
if(typeof data132.tuOrg66 !== "string"){
const err166 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/power/tuOrg66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/power/properties/tuOrg66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err166];
}
else {
vErrors.push(err166);
}
errors++;
}
}
if(data132.tuPoint66 !== undefined){
if(typeof data132.tuPoint66 !== "string"){
const err167 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/power/tuPoint66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/power/properties/tuPoint66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err167];
}
else {
vErrors.push(err167);
}
errors++;
}
}
if(data132.tuUnit66 !== undefined){
if(typeof data132.tuUnit66 !== "string"){
const err168 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/power/tuUnit66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/power/properties/tuUnit66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err168];
}
else {
vErrors.push(err168);
}
errors++;
}
}
if(data132.tuRegime66 !== undefined){
if(typeof data132.tuRegime66 !== "string"){
const err169 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/power/tuRegime66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/power/properties/tuRegime66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err169];
}
else {
vErrors.push(err169);
}
errors++;
}
}
}
else {
const err170 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/power",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/power/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err170];
}
else {
vErrors.push(err170);
}
errors++;
}
}
if(data131.water !== undefined){
let data152 = data131.water;
if(data152 && typeof data152 == "object" && !Array.isArray(data152)){
if(data152.mode !== undefined){
let data153 = data152.mode;
if(!((((((((data153 === "") || (data153 === "auto")) || (data153 === "linked")) || (data153 === "manual")) || (data153 === "na")) || (data153 === "vk")) || (data153 === "mix56")) || (data153 === null))){
const err171 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/mode",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/mode/enum",keyword:"enum",params:{allowedValues: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.mode.enum},message:"must be equal to one of the allowed values"};
if(vErrors === null){
vErrors = [err171];
}
else {
vErrors.push(err171);
}
errors++;
}
}
if(data152.tu !== undefined){
let data154 = data152.tu;
if(((!((typeof data154 == "number") && (isFinite(data154)))) && (typeof data154 !== "string")) && (data154 !== null)){
const err172 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/tu",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/tu/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.tu.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err172];
}
else {
vErrors.push(err172);
}
errors++;
}
}
if(data152.requested34 !== undefined){
let data155 = data152.requested34;
if(((!((typeof data155 == "number") && (isFinite(data155)))) && (typeof data155 !== "string")) && (data155 !== null)){
const err173 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/requested34",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/requested34/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.requested34.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err173];
}
else {
vErrors.push(err173);
}
errors++;
}
}
if(data152.res !== undefined){
let data156 = data152.res;
if(((!((typeof data156 == "number") && (isFinite(data156)))) && (typeof data156 !== "string")) && (data156 !== null)){
const err174 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/res",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/res/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.res.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err174];
}
else {
vErrors.push(err174);
}
errors++;
}
}
if(data152.hot !== undefined){
let data157 = data152.hot;
if(((!((typeof data157 == "number") && (isFinite(data157)))) && (typeof data157 !== "string")) && (data157 !== null)){
const err175 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/hot",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/hot/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.hot.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err175];
}
else {
vErrors.push(err175);
}
errors++;
}
}
if(data152.other !== undefined){
let data158 = data152.other;
if(((!((typeof data158 == "number") && (isFinite(data158)))) && (typeof data158 !== "string")) && (data158 !== null)){
const err176 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/other",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/other/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.other.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err176];
}
else {
vErrors.push(err176);
}
errors++;
}
}
if(data152.otherHot !== undefined){
let data159 = data152.otherHot;
if(((!((typeof data159 == "number") && (isFinite(data159)))) && (typeof data159 !== "string")) && (data159 !== null)){
const err177 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/otherHot",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/otherHot/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.otherHot.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err177];
}
else {
vErrors.push(err177);
}
errors++;
}
}
if(data152.irr !== undefined){
let data160 = data152.irr;
if(((!((typeof data160 == "number") && (isFinite(data160)))) && (typeof data160 !== "string")) && (data160 !== null)){
const err178 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/irr",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/irr/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.irr.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err178];
}
else {
vErrors.push(err178);
}
errors++;
}
}
if(data152.nfix !== undefined){
let data161 = data152.nfix;
if(((!((typeof data161 == "number") && (isFinite(data161)))) && (typeof data161 !== "string")) && (data161 !== null)){
const err179 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/nfix",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/nfix/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.nfix.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err179];
}
else {
vErrors.push(err179);
}
errors++;
}
}
if(data152.nfixH !== undefined){
let data162 = data152.nfixH;
if(((!((typeof data162 == "number") && (isFinite(data162)))) && (typeof data162 !== "string")) && (data162 !== null)){
const err180 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/nfixH",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/nfixH/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.nfixH.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err180];
}
else {
vErrors.push(err180);
}
errors++;
}
}
if(data152.hHour !== undefined){
let data163 = data152.hHour;
if(((!((typeof data163 == "number") && (isFinite(data163)))) && (typeof data163 !== "string")) && (data163 !== null)){
const err181 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/hHour",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/hHour/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.hHour.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err181];
}
else {
vErrors.push(err181);
}
errors++;
}
}
if(data152.hSec !== undefined){
let data164 = data152.hSec;
if(((!((typeof data164 == "number") && (isFinite(data164)))) && (typeof data164 !== "string")) && (data164 !== null)){
const err182 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/hSec",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/hSec/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.hSec.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err182];
}
else {
vErrors.push(err182);
}
errors++;
}
}
if(data152.dayMax !== undefined){
let data165 = data152.dayMax;
if(((!((typeof data165 == "number") && (isFinite(data165)))) && (typeof data165 !== "string")) && (data165 !== null)){
const err183 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/dayMax",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/dayMax/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.dayMax.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err183];
}
else {
vErrors.push(err183);
}
errors++;
}
}
if(data152.wh !== undefined){
let data166 = data152.wh;
if(((!((typeof data166 == "number") && (isFinite(data166)))) && (typeof data166 !== "string")) && (data166 !== null)){
const err184 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/wh",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/wh/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.wh.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err184];
}
else {
vErrors.push(err184);
}
errors++;
}
}
if(data152.ws !== undefined){
let data167 = data152.ws;
if(((!((typeof data167 == "number") && (isFinite(data167)))) && (typeof data167 !== "string")) && (data167 !== null)){
const err185 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/ws",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/ws/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.ws.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err185];
}
else {
vErrors.push(err185);
}
errors++;
}
}
if(data152.org !== undefined){
let data168 = data152.org;
if((typeof data168 !== "string") && (data168 !== null)){
const err186 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/org",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/org/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.org.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err186];
}
else {
vErrors.push(err186);
}
errors++;
}
}
if(data152.point !== undefined){
let data169 = data152.point;
if((typeof data169 !== "string") && (data169 !== null)){
const err187 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/point",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/point/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.point.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err187];
}
else {
vErrors.push(err187);
}
errors++;
}
}
if(data152.basis !== undefined){
let data170 = data152.basis;
if((typeof data170 !== "string") && (data170 !== null)){
const err188 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/basis",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/basis/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.basis.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err188];
}
else {
vErrors.push(err188);
}
errors++;
}
}
if(data152.tuRef !== undefined){
let data171 = data152.tuRef;
if((typeof data171 !== "string") && (data171 !== null)){
const err189 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/tuRef",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/tuRef/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.tuRef.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err189];
}
else {
vErrors.push(err189);
}
errors++;
}
}
if(data152.basis34 !== undefined){
let data172 = data152.basis34;
if((typeof data172 !== "string") && (data172 !== null)){
const err190 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/basis34",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/basis34/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.basis34.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err190];
}
else {
vErrors.push(err190);
}
errors++;
}
}
if(data152.water56 !== undefined){
let data173 = data152.water56;
if(Array.isArray(data173)){
if(data173.length > 20){
const err191 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water56",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water56/maxItems",keyword:"maxItems",params:{limit: 20},message:"must NOT have more than 20 items"};
if(vErrors === null){
vErrors = [err191];
}
else {
vErrors.push(err191);
}
errors++;
}
if(data173.length < 0){
const err192 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water56",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water56/minItems",keyword:"minItems",params:{limit: 0},message:"must NOT have fewer than 0 items"};
if(vErrors === null){
vErrors = [err192];
}
else {
vErrors.push(err192);
}
errors++;
}
const len4 = data173.length;
for(let i4=0; i4<len4; i4++){
let data174 = data173[i4];
if(data174 && typeof data174 == "object" && !Array.isArray(data174)){
if(data174.U !== undefined){
let data175 = data174.U;
if(((!((typeof data175 == "number") && (isFinite(data175)))) && (typeof data175 !== "string")) && (data175 !== null)){
const err193 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water56/" + i4+"/U",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water56/items/properties/U/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.water56.items.properties.U.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err193];
}
else {
vErrors.push(err193);
}
errors++;
}
}
if(data174.Nt !== undefined){
let data176 = data174.Nt;
if(((!((typeof data176 == "number") && (isFinite(data176)))) && (typeof data176 !== "string")) && (data176 !== null)){
const err194 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water56/" + i4+"/Nt",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water56/items/properties/Nt/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.water56.items.properties.Nt.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err194];
}
else {
vErrors.push(err194);
}
errors++;
}
}
if(data174.Nc !== undefined){
let data177 = data174.Nc;
if(((!((typeof data177 == "number") && (isFinite(data177)))) && (typeof data177 !== "string")) && (data177 !== null)){
const err195 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water56/" + i4+"/Nc",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water56/items/properties/Nc/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.water56.items.properties.Nc.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err195];
}
else {
vErrors.push(err195);
}
errors++;
}
}
if(data174.Nh !== undefined){
let data178 = data174.Nh;
if(((!((typeof data178 == "number") && (isFinite(data178)))) && (typeof data178 !== "string")) && (data178 !== null)){
const err196 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water56/" + i4+"/Nh",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water56/items/properties/Nh/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.water56.items.properties.Nh.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err196];
}
else {
vErrors.push(err196);
}
errors++;
}
}
if(data174.dt !== undefined){
let data179 = data174.dt;
if(((!((typeof data179 == "number") && (isFinite(data179)))) && (typeof data179 !== "string")) && (data179 !== null)){
const err197 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water56/" + i4+"/dt",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water56/items/properties/dt/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.water56.items.properties.dt.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err197];
}
else {
vErrors.push(err197);
}
errors++;
}
}
if(data174.dc !== undefined){
let data180 = data174.dc;
if(((!((typeof data180 == "number") && (isFinite(data180)))) && (typeof data180 !== "string")) && (data180 !== null)){
const err198 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water56/" + i4+"/dc",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water56/items/properties/dc/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.water56.items.properties.dc.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err198];
}
else {
vErrors.push(err198);
}
errors++;
}
}
if(data174.dh !== undefined){
let data181 = data174.dh;
if(((!((typeof data181 == "number") && (isFinite(data181)))) && (typeof data181 !== "string")) && (data181 !== null)){
const err199 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water56/" + i4+"/dh",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water56/items/properties/dh/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.water56.items.properties.dh.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err199];
}
else {
vErrors.push(err199);
}
errors++;
}
}
if(data174.st !== undefined){
let data182 = data174.st;
if(((!((typeof data182 == "number") && (isFinite(data182)))) && (typeof data182 !== "string")) && (data182 !== null)){
const err200 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water56/" + i4+"/st",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water56/items/properties/st/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.water56.items.properties.st.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err200];
}
else {
vErrors.push(err200);
}
errors++;
}
}
if(data174.sc !== undefined){
let data183 = data174.sc;
if(((!((typeof data183 == "number") && (isFinite(data183)))) && (typeof data183 !== "string")) && (data183 !== null)){
const err201 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water56/" + i4+"/sc",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water56/items/properties/sc/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.water56.items.properties.sc.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err201];
}
else {
vErrors.push(err201);
}
errors++;
}
}
if(data174.sh !== undefined){
let data184 = data174.sh;
if(((!((typeof data184 == "number") && (isFinite(data184)))) && (typeof data184 !== "string")) && (data184 !== null)){
const err202 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water56/" + i4+"/sh",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water56/items/properties/sh/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.water56.items.properties.sh.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err202];
}
else {
vErrors.push(err202);
}
errors++;
}
}
if(data174.ht !== undefined){
let data185 = data174.ht;
if(((!((typeof data185 == "number") && (isFinite(data185)))) && (typeof data185 !== "string")) && (data185 !== null)){
const err203 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water56/" + i4+"/ht",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water56/items/properties/ht/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.water56.items.properties.ht.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err203];
}
else {
vErrors.push(err203);
}
errors++;
}
}
if(data174.hc !== undefined){
let data186 = data174.hc;
if(((!((typeof data186 == "number") && (isFinite(data186)))) && (typeof data186 !== "string")) && (data186 !== null)){
const err204 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water56/" + i4+"/hc",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water56/items/properties/hc/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.water56.items.properties.hc.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err204];
}
else {
vErrors.push(err204);
}
errors++;
}
}
if(data174.hh !== undefined){
let data187 = data174.hh;
if(((!((typeof data187 == "number") && (isFinite(data187)))) && (typeof data187 !== "string")) && (data187 !== null)){
const err205 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water56/" + i4+"/hh",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water56/items/properties/hh/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.water56.items.properties.hh.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err205];
}
else {
vErrors.push(err205);
}
errors++;
}
}
if(data174.qt !== undefined){
let data188 = data174.qt;
if(((!((typeof data188 == "number") && (isFinite(data188)))) && (typeof data188 !== "string")) && (data188 !== null)){
const err206 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water56/" + i4+"/qt",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water56/items/properties/qt/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.water56.items.properties.qt.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err206];
}
else {
vErrors.push(err206);
}
errors++;
}
}
if(data174.qc !== undefined){
let data189 = data174.qc;
if(((!((typeof data189 == "number") && (isFinite(data189)))) && (typeof data189 !== "string")) && (data189 !== null)){
const err207 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water56/" + i4+"/qc",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water56/items/properties/qc/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.water56.items.properties.qc.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err207];
}
else {
vErrors.push(err207);
}
errors++;
}
}
if(data174.qh !== undefined){
let data190 = data174.qh;
if(((!((typeof data190 == "number") && (isFinite(data190)))) && (typeof data190 !== "string")) && (data190 !== null)){
const err208 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water56/" + i4+"/qh",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water56/items/properties/qh/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.water56.items.properties.qh.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err208];
}
else {
vErrors.push(err208);
}
errors++;
}
}
}
else {
const err209 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water56/" + i4,schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water56/items/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err209];
}
else {
vErrors.push(err209);
}
errors++;
}
}
}
else {
const err210 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water56",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water56/type",keyword:"type",params:{type: "array"},message:"must be array"};
if(vErrors === null){
vErrors = [err210];
}
else {
vErrors.push(err210);
}
errors++;
}
}
if(data152.water34 !== undefined){
let data191 = data152.water34;
if(Array.isArray(data191)){
if(data191.length > 20){
const err211 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water34",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water34/maxItems",keyword:"maxItems",params:{limit: 20},message:"must NOT have more than 20 items"};
if(vErrors === null){
vErrors = [err211];
}
else {
vErrors.push(err211);
}
errors++;
}
if(data191.length < 0){
const err212 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water34",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water34/minItems",keyword:"minItems",params:{limit: 0},message:"must NOT have fewer than 0 items"};
if(vErrors === null){
vErrors = [err212];
}
else {
vErrors.push(err212);
}
errors++;
}
const len5 = data191.length;
for(let i5=0; i5<len5; i5++){
let data192 = data191[i5];
if(data192 && typeof data192 == "object" && !Array.isArray(data192)){
if(data192.w !== undefined){
let data193 = data192.w;
if(((!((typeof data193 == "number") && (isFinite(data193)))) && (typeof data193 !== "string")) && (data193 !== null)){
const err213 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water34/" + i5+"/w",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water34/items/properties/w/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.water34.items.properties.w.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err213];
}
else {
vErrors.push(err213);
}
errors++;
}
}
if(data192.h !== undefined){
let data194 = data192.h;
if(((!((typeof data194 == "number") && (isFinite(data194)))) && (typeof data194 !== "string")) && (data194 !== null)){
const err214 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water34/" + i5+"/h",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water34/items/properties/h/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.water.properties.water34.items.properties.h.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err214];
}
else {
vErrors.push(err214);
}
errors++;
}
}
}
else {
const err215 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water34/" + i5,schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water34/items/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err215];
}
else {
vErrors.push(err215);
}
errors++;
}
}
}
else {
const err216 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/water34",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/water34/type",keyword:"type",params:{type: "array"},message:"must be array"};
if(vErrors === null){
vErrors = [err216];
}
else {
vErrors.push(err216);
}
errors++;
}
}
if(data152.tuIssued66 !== undefined){
if(typeof data152.tuIssued66 !== "string"){
const err217 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/tuIssued66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/tuIssued66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err217];
}
else {
vErrors.push(err217);
}
errors++;
}
}
if(data152.tuUntil66 !== undefined){
if(typeof data152.tuUntil66 !== "string"){
const err218 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/tuUntil66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/tuUntil66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err218];
}
else {
vErrors.push(err218);
}
errors++;
}
}
if(data152.tuOrg66 !== undefined){
if(typeof data152.tuOrg66 !== "string"){
const err219 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/tuOrg66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/tuOrg66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err219];
}
else {
vErrors.push(err219);
}
errors++;
}
}
if(data152.tuPoint66 !== undefined){
if(typeof data152.tuPoint66 !== "string"){
const err220 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/tuPoint66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/tuPoint66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err220];
}
else {
vErrors.push(err220);
}
errors++;
}
}
if(data152.tuUnit66 !== undefined){
if(typeof data152.tuUnit66 !== "string"){
const err221 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/tuUnit66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/tuUnit66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err221];
}
else {
vErrors.push(err221);
}
errors++;
}
}
if(data152.tuRegime66 !== undefined){
if(typeof data152.tuRegime66 !== "string"){
const err222 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water/tuRegime66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/properties/tuRegime66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err222];
}
else {
vErrors.push(err222);
}
errors++;
}
}
}
else {
const err223 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/water",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/water/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err223];
}
else {
vErrors.push(err223);
}
errors++;
}
}
if(data131.sewer !== undefined){
let data201 = data131.sewer;
if(data201 && typeof data201 == "object" && !Array.isArray(data201)){
if(data201.mode !== undefined){
let data202 = data201.mode;
if(!((((((((data202 === "") || (data202 === "auto")) || (data202 === "linked")) || (data202 === "manual")) || (data202 === "na")) || (data202 === "vk")) || (data202 === "mix56")) || (data202 === null))){
const err224 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/sewer/mode",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/sewer/properties/mode/enum",keyword:"enum",params:{allowedValues: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.sewer.properties.mode.enum},message:"must be equal to one of the allowed values"};
if(vErrors === null){
vErrors = [err224];
}
else {
vErrors.push(err224);
}
errors++;
}
}
if(data201.tu !== undefined){
let data203 = data201.tu;
if(((!((typeof data203 == "number") && (isFinite(data203)))) && (typeof data203 !== "string")) && (data203 !== null)){
const err225 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/sewer/tu",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/sewer/properties/tu/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.sewer.properties.tu.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err225];
}
else {
vErrors.push(err225);
}
errors++;
}
}
if(data201.requested34 !== undefined){
let data204 = data201.requested34;
if(((!((typeof data204 == "number") && (isFinite(data204)))) && (typeof data204 !== "string")) && (data204 !== null)){
const err226 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/sewer/requested34",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/sewer/properties/requested34/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.sewer.properties.requested34.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err226];
}
else {
vErrors.push(err226);
}
errors++;
}
}
if(data201.loss !== undefined){
let data205 = data201.loss;
if(((!((typeof data205 == "number") && (isFinite(data205)))) && (typeof data205 !== "string")) && (data205 !== null)){
const err227 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/sewer/loss",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/sewer/properties/loss/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.sewer.properties.loss.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err227];
}
else {
vErrors.push(err227);
}
errors++;
}
}
if(data201.import !== undefined){
let data206 = data201.import;
if(((!((typeof data206 == "number") && (isFinite(data206)))) && (typeof data206 !== "string")) && (data206 !== null)){
const err228 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/sewer/import",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/sewer/properties/import/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.sewer.properties.import.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err228];
}
else {
vErrors.push(err228);
}
errors++;
}
}
if(data201.sd !== undefined){
let data207 = data201.sd;
if(((!((typeof data207 == "number") && (isFinite(data207)))) && (typeof data207 !== "string")) && (data207 !== null)){
const err229 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/sewer/sd",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/sewer/properties/sd/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.sewer.properties.sd.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err229];
}
else {
vErrors.push(err229);
}
errors++;
}
}
if(data201.ss !== undefined){
let data208 = data201.ss;
if(((!((typeof data208 == "number") && (isFinite(data208)))) && (typeof data208 !== "string")) && (data208 !== null)){
const err230 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/sewer/ss",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/sewer/properties/ss/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.sewer.properties.ss.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err230];
}
else {
vErrors.push(err230);
}
errors++;
}
}
if(data201.org !== undefined){
let data209 = data201.org;
if((typeof data209 !== "string") && (data209 !== null)){
const err231 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/sewer/org",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/sewer/properties/org/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.sewer.properties.org.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err231];
}
else {
vErrors.push(err231);
}
errors++;
}
}
if(data201.point !== undefined){
let data210 = data201.point;
if((typeof data210 !== "string") && (data210 !== null)){
const err232 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/sewer/point",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/sewer/properties/point/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.sewer.properties.point.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err232];
}
else {
vErrors.push(err232);
}
errors++;
}
}
if(data201.basis !== undefined){
let data211 = data201.basis;
if((typeof data211 !== "string") && (data211 !== null)){
const err233 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/sewer/basis",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/sewer/properties/basis/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.sewer.properties.basis.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err233];
}
else {
vErrors.push(err233);
}
errors++;
}
}
if(data201.tuRef !== undefined){
let data212 = data201.tuRef;
if((typeof data212 !== "string") && (data212 !== null)){
const err234 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/sewer/tuRef",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/sewer/properties/tuRef/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.sewer.properties.tuRef.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err234];
}
else {
vErrors.push(err234);
}
errors++;
}
}
if(data201.basis34 !== undefined){
let data213 = data201.basis34;
if((typeof data213 !== "string") && (data213 !== null)){
const err235 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/sewer/basis34",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/sewer/properties/basis34/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.sewer.properties.basis34.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err235];
}
else {
vErrors.push(err235);
}
errors++;
}
}
if(data201.tuIssued66 !== undefined){
if(typeof data201.tuIssued66 !== "string"){
const err236 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/sewer/tuIssued66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/sewer/properties/tuIssued66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err236];
}
else {
vErrors.push(err236);
}
errors++;
}
}
if(data201.tuUntil66 !== undefined){
if(typeof data201.tuUntil66 !== "string"){
const err237 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/sewer/tuUntil66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/sewer/properties/tuUntil66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err237];
}
else {
vErrors.push(err237);
}
errors++;
}
}
if(data201.tuOrg66 !== undefined){
if(typeof data201.tuOrg66 !== "string"){
const err238 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/sewer/tuOrg66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/sewer/properties/tuOrg66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err238];
}
else {
vErrors.push(err238);
}
errors++;
}
}
if(data201.tuPoint66 !== undefined){
if(typeof data201.tuPoint66 !== "string"){
const err239 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/sewer/tuPoint66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/sewer/properties/tuPoint66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err239];
}
else {
vErrors.push(err239);
}
errors++;
}
}
if(data201.tuUnit66 !== undefined){
if(typeof data201.tuUnit66 !== "string"){
const err240 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/sewer/tuUnit66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/sewer/properties/tuUnit66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err240];
}
else {
vErrors.push(err240);
}
errors++;
}
}
if(data201.tuRegime66 !== undefined){
if(typeof data201.tuRegime66 !== "string"){
const err241 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/sewer/tuRegime66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/sewer/properties/tuRegime66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err241];
}
else {
vErrors.push(err241);
}
errors++;
}
}
}
else {
const err242 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/sewer",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/sewer/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err242];
}
else {
vErrors.push(err242);
}
errors++;
}
}
if(data131.heat !== undefined){
let data220 = data131.heat;
if(data220 && typeof data220 == "object" && !Array.isArray(data220)){
if(data220.mode !== undefined){
let data221 = data220.mode;
if(!((((((((data221 === "") || (data221 === "auto")) || (data221 === "linked")) || (data221 === "manual")) || (data221 === "na")) || (data221 === "vk")) || (data221 === "mix56")) || (data221 === null))){
const err243 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/mode",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/mode/enum",keyword:"enum",params:{allowedValues: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.mode.enum},message:"must be equal to one of the allowed values"};
if(vErrors === null){
vErrors = [err243];
}
else {
vErrors.push(err243);
}
errors++;
}
}
if(data220.tu !== undefined){
let data222 = data220.tu;
if(((!((typeof data222 == "number") && (isFinite(data222)))) && (typeof data222 !== "string")) && (data222 !== null)){
const err244 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/tu",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/tu/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.tu.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err244];
}
else {
vErrors.push(err244);
}
errors++;
}
}
if(data220.requested34 !== undefined){
let data223 = data220.requested34;
if(((!((typeof data223 == "number") && (isFinite(data223)))) && (typeof data223 !== "string")) && (data223 !== null)){
const err245 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/requested34",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/requested34/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.requested34.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err245];
}
else {
vErrors.push(err245);
}
errors++;
}
}
if(data220.heating !== undefined){
let data224 = data220.heating;
if(((!((typeof data224 == "number") && (isFinite(data224)))) && (typeof data224 !== "string")) && (data224 !== null)){
const err246 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/heating",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/heating/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.heating.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err246];
}
else {
vErrors.push(err246);
}
errors++;
}
}
if(data220.heated !== undefined){
let data225 = data220.heated;
if(((!((typeof data225 == "number") && (isFinite(data225)))) && (typeof data225 !== "string")) && (data225 !== null)){
const err247 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/heated",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/heated/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.heated.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err247];
}
else {
vErrors.push(err247);
}
errors++;
}
}
if(data220.heatingRate !== undefined){
let data226 = data220.heatingRate;
if(((!((typeof data226 == "number") && (isFinite(data226)))) && (typeof data226 !== "string")) && (data226 !== null)){
const err248 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/heatingRate",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/heatingRate/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.heatingRate.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err248];
}
else {
vErrors.push(err248);
}
errors++;
}
}
if(data220.vent !== undefined){
let data227 = data220.vent;
if(((!((typeof data227 == "number") && (isFinite(data227)))) && (typeof data227 !== "string")) && (data227 !== null)){
const err249 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/vent",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/vent/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.vent.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err249];
}
else {
vErrors.push(err249);
}
errors++;
}
}
if(data220.dhw !== undefined){
let data228 = data220.dhw;
if(((!((typeof data228 == "number") && (isFinite(data228)))) && (typeof data228 !== "string")) && (data228 !== null)){
const err250 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/dhw",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/dhw/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.dhw.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err250];
}
else {
vErrors.push(err250);
}
errors++;
}
}
if(data220.heatOther !== undefined){
let data229 = data220.heatOther;
if(((!((typeof data229 == "number") && (isFinite(data229)))) && (typeof data229 !== "string")) && (data229 !== null)){
const err251 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/heatOther",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/heatOther/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.heatOther.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err251];
}
else {
vErrors.push(err251);
}
errors++;
}
}
if(data220.heatVolume56 !== undefined){
let data230 = data220.heatVolume56;
if(((!((typeof data230 == "number") && (isFinite(data230)))) && (typeof data230 !== "string")) && (data230 !== null)){
const err252 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/heatVolume56",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/heatVolume56/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.heatVolume56.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err252];
}
else {
vErrors.push(err252);
}
errors++;
}
}
if(data220.heatFloors56 !== undefined){
let data231 = data220.heatFloors56;
if(((!((typeof data231 == "number") && (isFinite(data231)))) && (typeof data231 !== "string")) && (data231 !== null)){
const err253 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/heatFloors56",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/heatFloors56/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.heatFloors56.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err253];
}
else {
vErrors.push(err253);
}
errors++;
}
}
if(data220.heatGsop56 !== undefined){
let data232 = data220.heatGsop56;
if(((!((typeof data232 == "number") && (isFinite(data232)))) && (typeof data232 !== "string")) && (data232 !== null)){
const err254 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/heatGsop56",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/heatGsop56/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.heatGsop56.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err254];
}
else {
vErrors.push(err254);
}
errors++;
}
}
if(data220.heatRate56 !== undefined){
let data233 = data220.heatRate56;
if(((!((typeof data233 == "number") && (isFinite(data233)))) && (typeof data233 !== "string")) && (data233 !== null)){
const err255 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/heatRate56",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/heatRate56/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.heatRate56.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err255];
}
else {
vErrors.push(err255);
}
errors++;
}
}
if(data220.heatTi56 !== undefined){
let data234 = data220.heatTi56;
if(((!((typeof data234 == "number") && (isFinite(data234)))) && (typeof data234 !== "string")) && (data234 !== null)){
const err256 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/heatTi56",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/heatTi56/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.heatTi56.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err256];
}
else {
vErrors.push(err256);
}
errors++;
}
}
if(data220.heatTe56 !== undefined){
let data235 = data220.heatTe56;
if(((!((typeof data235 == "number") && (isFinite(data235)))) && (typeof data235 !== "string")) && (data235 !== null)){
const err257 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/heatTe56",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/heatTe56/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.heatTe56.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err257];
}
else {
vErrors.push(err257);
}
errors++;
}
}
if(data220.heatDhw56 !== undefined){
let data236 = data220.heatDhw56;
if(((!((typeof data236 == "number") && (isFinite(data236)))) && (typeof data236 !== "string")) && (data236 !== null)){
const err258 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/heatDhw56",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/heatDhw56/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.heatDhw56.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err258];
}
else {
vErrors.push(err258);
}
errors++;
}
}
if(data220.heatLoss56 !== undefined){
let data237 = data220.heatLoss56;
if(((!((typeof data237 == "number") && (isFinite(data237)))) && (typeof data237 !== "string")) && (data237 !== null)){
const err259 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/heatLoss56",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/heatLoss56/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.heatLoss56.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err259];
}
else {
vErrors.push(err259);
}
errors++;
}
}
if(data220.org !== undefined){
let data238 = data220.org;
if((typeof data238 !== "string") && (data238 !== null)){
const err260 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/org",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/org/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.org.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err260];
}
else {
vErrors.push(err260);
}
errors++;
}
}
if(data220.point !== undefined){
let data239 = data220.point;
if((typeof data239 !== "string") && (data239 !== null)){
const err261 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/point",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/point/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.point.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err261];
}
else {
vErrors.push(err261);
}
errors++;
}
}
if(data220.basis !== undefined){
let data240 = data220.basis;
if((typeof data240 !== "string") && (data240 !== null)){
const err262 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/basis",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/basis/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.basis.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err262];
}
else {
vErrors.push(err262);
}
errors++;
}
}
if(data220.tuRef !== undefined){
let data241 = data220.tuRef;
if((typeof data241 !== "string") && (data241 !== null)){
const err263 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/tuRef",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/tuRef/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.tuRef.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err263];
}
else {
vErrors.push(err263);
}
errors++;
}
}
if(data220.basis34 !== undefined){
let data242 = data220.basis34;
if((typeof data242 !== "string") && (data242 !== null)){
const err264 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/basis34",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/basis34/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.basis34.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err264];
}
else {
vErrors.push(err264);
}
errors++;
}
}
if(data220.heatCarrierQ60 !== undefined){
let data243 = data220.heatCarrierQ60;
if(((!((typeof data243 == "number") && (isFinite(data243)))) && (typeof data243 !== "string")) && (data243 !== null)){
const err265 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/heatCarrierQ60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/heatCarrierQ60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.heatCarrierQ60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err265];
}
else {
vErrors.push(err265);
}
errors++;
}
}
if(data220.heatCarrierSupply60 !== undefined){
let data244 = data220.heatCarrierSupply60;
if(((!((typeof data244 == "number") && (isFinite(data244)))) && (typeof data244 !== "string")) && (data244 !== null)){
const err266 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/heatCarrierSupply60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/heatCarrierSupply60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.heatCarrierSupply60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err266];
}
else {
vErrors.push(err266);
}
errors++;
}
}
if(data220.heatCarrierReturn60 !== undefined){
let data245 = data220.heatCarrierReturn60;
if(((!((typeof data245 == "number") && (isFinite(data245)))) && (typeof data245 !== "string")) && (data245 !== null)){
const err267 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/heatCarrierReturn60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/heatCarrierReturn60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.heatCarrierReturn60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err267];
}
else {
vErrors.push(err267);
}
errors++;
}
}
if(data220.heatCarrierCp60 !== undefined){
let data246 = data220.heatCarrierCp60;
if(((!((typeof data246 == "number") && (isFinite(data246)))) && (typeof data246 !== "string")) && (data246 !== null)){
const err268 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/heatCarrierCp60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/heatCarrierCp60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.heatCarrierCp60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err268];
}
else {
vErrors.push(err268);
}
errors++;
}
}
if(data220.heatCarrierDensity60 !== undefined){
let data247 = data220.heatCarrierDensity60;
if(((!((typeof data247 == "number") && (isFinite(data247)))) && (typeof data247 !== "string")) && (data247 !== null)){
const err269 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/heatCarrierDensity60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/heatCarrierDensity60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.heatCarrierDensity60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err269];
}
else {
vErrors.push(err269);
}
errors++;
}
}
if(data220.ventPeople60 !== undefined){
let data248 = data220.ventPeople60;
if(((!((typeof data248 == "number") && (isFinite(data248)))) && (typeof data248 !== "string")) && (data248 !== null)){
const err270 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/ventPeople60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/ventPeople60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.ventPeople60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err270];
}
else {
vErrors.push(err270);
}
errors++;
}
}
if(data220.ventFlatArea60 !== undefined){
let data249 = data220.ventFlatArea60;
if(((!((typeof data249 == "number") && (isFinite(data249)))) && (typeof data249 !== "string")) && (data249 !== null)){
const err271 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/ventFlatArea60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/ventFlatArea60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.ventFlatArea60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err271];
}
else {
vErrors.push(err271);
}
errors++;
}
}
if(data220.ventLivingArea60 !== undefined){
let data250 = data220.ventLivingArea60;
if(((!((typeof data250 == "number") && (isFinite(data250)))) && (typeof data250 !== "string")) && (data250 !== null)){
const err272 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/ventLivingArea60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/ventLivingArea60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.ventLivingArea60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err272];
}
else {
vErrors.push(err272);
}
errors++;
}
}
if(data220.ventVolume60 !== undefined){
let data251 = data220.ventVolume60;
if(((!((typeof data251 == "number") && (isFinite(data251)))) && (typeof data251 !== "string")) && (data251 !== null)){
const err273 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/ventVolume60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/ventVolume60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.ventVolume60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err273];
}
else {
vErrors.push(err273);
}
errors++;
}
}
if(data220.ventOfficePeople60 !== undefined){
let data252 = data220.ventOfficePeople60;
if(((!((typeof data252 == "number") && (isFinite(data252)))) && (typeof data252 !== "string")) && (data252 !== null)){
const err274 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/ventOfficePeople60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/ventOfficePeople60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.ventOfficePeople60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err274];
}
else {
vErrors.push(err274);
}
errors++;
}
}
if(data220.ventKitchenE60 !== undefined){
let data253 = data220.ventKitchenE60;
if(((!((typeof data253 == "number") && (isFinite(data253)))) && (typeof data253 !== "string")) && (data253 !== null)){
const err275 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/ventKitchenE60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/ventKitchenE60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.ventKitchenE60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err275];
}
else {
vErrors.push(err275);
}
errors++;
}
}
if(data220.ventKitchenG60 !== undefined){
let data254 = data220.ventKitchenG60;
if(((!((typeof data254 == "number") && (isFinite(data254)))) && (typeof data254 !== "string")) && (data254 !== null)){
const err276 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/ventKitchenG60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/ventKitchenG60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.ventKitchenG60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err276];
}
else {
vErrors.push(err276);
}
errors++;
}
}
if(data220.ventBath60 !== undefined){
let data255 = data220.ventBath60;
if(((!((typeof data255 == "number") && (isFinite(data255)))) && (typeof data255 !== "string")) && (data255 !== null)){
const err277 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/ventBath60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/ventBath60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.ventBath60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err277];
}
else {
vErrors.push(err277);
}
errors++;
}
}
if(data220.ventWc60 !== undefined){
let data256 = data220.ventWc60;
if(((!((typeof data256 == "number") && (isFinite(data256)))) && (typeof data256 !== "string")) && (data256 !== null)){
const err278 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/ventWc60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/ventWc60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.ventWc60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err278];
}
else {
vErrors.push(err278);
}
errors++;
}
}
if(data220.ventOtherQty60 !== undefined){
let data257 = data220.ventOtherQty60;
if(((!((typeof data257 == "number") && (isFinite(data257)))) && (typeof data257 !== "string")) && (data257 !== null)){
const err279 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/ventOtherQty60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/ventOtherQty60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.ventOtherQty60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err279];
}
else {
vErrors.push(err279);
}
errors++;
}
}
if(data220.ventOtherRate60 !== undefined){
let data258 = data220.ventOtherRate60;
if(((!((typeof data258 == "number") && (isFinite(data258)))) && (typeof data258 !== "string")) && (data258 !== null)){
const err280 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/ventOtherRate60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/ventOtherRate60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.ventOtherRate60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err280];
}
else {
vErrors.push(err280);
}
errors++;
}
}
if(data220.ventDesignFlow60 !== undefined){
let data259 = data220.ventDesignFlow60;
if(((!((typeof data259 == "number") && (isFinite(data259)))) && (typeof data259 !== "string")) && (data259 !== null)){
const err281 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/ventDesignFlow60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/ventDesignFlow60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.ventDesignFlow60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err281];
}
else {
vErrors.push(err281);
}
errors++;
}
}
if(data220.ventDensity60 !== undefined){
let data260 = data220.ventDensity60;
if(((!((typeof data260 == "number") && (isFinite(data260)))) && (typeof data260 !== "string")) && (data260 !== null)){
const err282 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/ventDensity60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/ventDensity60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.ventDensity60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err282];
}
else {
vErrors.push(err282);
}
errors++;
}
}
if(data220.ventInside60 !== undefined){
let data261 = data220.ventInside60;
if(((!((typeof data261 == "number") && (isFinite(data261)))) && (typeof data261 !== "string")) && (data261 !== null)){
const err283 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/ventInside60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/ventInside60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.ventInside60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err283];
}
else {
vErrors.push(err283);
}
errors++;
}
}
if(data220.ventOutside60 !== undefined){
let data262 = data220.ventOutside60;
if(((!((typeof data262 == "number") && (isFinite(data262)))) && (typeof data262 !== "string")) && (data262 !== null)){
const err284 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/ventOutside60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/ventOutside60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.heat.properties.ventOutside60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err284];
}
else {
vErrors.push(err284);
}
errors++;
}
}
if(data220.tuIssued66 !== undefined){
if(typeof data220.tuIssued66 !== "string"){
const err285 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/tuIssued66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/tuIssued66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err285];
}
else {
vErrors.push(err285);
}
errors++;
}
}
if(data220.tuUntil66 !== undefined){
if(typeof data220.tuUntil66 !== "string"){
const err286 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/tuUntil66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/tuUntil66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err286];
}
else {
vErrors.push(err286);
}
errors++;
}
}
if(data220.tuOrg66 !== undefined){
if(typeof data220.tuOrg66 !== "string"){
const err287 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/tuOrg66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/tuOrg66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err287];
}
else {
vErrors.push(err287);
}
errors++;
}
}
if(data220.tuPoint66 !== undefined){
if(typeof data220.tuPoint66 !== "string"){
const err288 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/tuPoint66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/tuPoint66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err288];
}
else {
vErrors.push(err288);
}
errors++;
}
}
if(data220.tuUnit66 !== undefined){
if(typeof data220.tuUnit66 !== "string"){
const err289 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/tuUnit66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/tuUnit66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err289];
}
else {
vErrors.push(err289);
}
errors++;
}
}
if(data220.tuRegime66 !== undefined){
if(typeof data220.tuRegime66 !== "string"){
const err290 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat/tuRegime66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/properties/tuRegime66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err290];
}
else {
vErrors.push(err290);
}
errors++;
}
}
}
else {
const err291 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/heat",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/heat/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err291];
}
else {
vErrors.push(err291);
}
errors++;
}
}
if(data131.rain !== undefined){
let data269 = data131.rain;
if(data269 && typeof data269 == "object" && !Array.isArray(data269)){
if(data269.mode !== undefined){
let data270 = data269.mode;
if(!((((((((data270 === "") || (data270 === "auto")) || (data270 === "linked")) || (data270 === "manual")) || (data270 === "na")) || (data270 === "vk")) || (data270 === "mix56")) || (data270 === null))){
const err292 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/mode",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/mode/enum",keyword:"enum",params:{allowedValues: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.rain.properties.mode.enum},message:"must be equal to one of the allowed values"};
if(vErrors === null){
vErrors = [err292];
}
else {
vErrors.push(err292);
}
errors++;
}
}
if(data269.tu !== undefined){
let data271 = data269.tu;
if(((!((typeof data271 == "number") && (isFinite(data271)))) && (typeof data271 !== "string")) && (data271 !== null)){
const err293 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/tu",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/tu/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.rain.properties.tu.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err293];
}
else {
vErrors.push(err293);
}
errors++;
}
}
if(data269.requested34 !== undefined){
let data272 = data269.requested34;
if(((!((typeof data272 == "number") && (isFinite(data272)))) && (typeof data272 !== "string")) && (data272 !== null)){
const err294 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/requested34",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/requested34/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.rain.properties.requested34.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err294];
}
else {
vErrors.push(err294);
}
errors++;
}
}
if(data269.rf !== undefined){
let data273 = data269.rf;
if(((!((typeof data273 == "number") && (isFinite(data273)))) && (typeof data273 !== "string")) && (data273 !== null)){
const err295 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/rf",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/rf/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.rain.properties.rf.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err295];
}
else {
vErrors.push(err295);
}
errors++;
}
}
if(data269.hard !== undefined){
let data274 = data269.hard;
if(((!((typeof data274 == "number") && (isFinite(data274)))) && (typeof data274 !== "string")) && (data274 !== null)){
const err296 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/hard",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/hard/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.rain.properties.hard.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err296];
}
else {
vErrors.push(err296);
}
errors++;
}
}
if(data269.psiH !== undefined){
let data275 = data269.psiH;
if(((!((typeof data275 == "number") && (isFinite(data275)))) && (typeof data275 !== "string")) && (data275 !== null)){
const err297 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/psiH",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/psiH/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.rain.properties.psiH.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err297];
}
else {
vErrors.push(err297);
}
errors++;
}
}
if(data269.psiS !== undefined){
let data276 = data269.psiS;
if(((!((typeof data276 == "number") && (isFinite(data276)))) && (typeof data276 !== "string")) && (data276 !== null)){
const err298 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/psiS",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/psiS/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.rain.properties.psiS.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err298];
}
else {
vErrors.push(err298);
}
errors++;
}
}
if(data269.rq !== undefined){
let data277 = data269.rq;
if(((!((typeof data277 == "number") && (isFinite(data277)))) && (typeof data277 !== "string")) && (data277 !== null)){
const err299 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/rq",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/rq/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.rain.properties.rq.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err299];
}
else {
vErrors.push(err299);
}
errors++;
}
}
if(data269.rdesign !== undefined){
let data278 = data269.rdesign;
if(((!((typeof data278 == "number") && (isFinite(data278)))) && (typeof data278 !== "string")) && (data278 !== null)){
const err300 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/rdesign",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/rdesign/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.rain.properties.rdesign.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err300];
}
else {
vErrors.push(err300);
}
errors++;
}
}
if(data269.roofArea56 !== undefined){
let data279 = data269.roofArea56;
if(((!((typeof data279 == "number") && (isFinite(data279)))) && (typeof data279 !== "string")) && (data279 !== null)){
const err301 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/roofArea56",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/roofArea56/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.rain.properties.roofArea56.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err301];
}
else {
vErrors.push(err301);
}
errors++;
}
}
if(data269.roofWall56 !== undefined){
let data280 = data269.roofWall56;
if(((!((typeof data280 == "number") && (isFinite(data280)))) && (typeof data280 !== "string")) && (data280 !== null)){
const err302 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/roofWall56",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/roofWall56/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.rain.properties.roofWall56.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err302];
}
else {
vErrors.push(err302);
}
errors++;
}
}
if(data269.roofQ2056 !== undefined){
let data281 = data269.roofQ2056;
if(((!((typeof data281 == "number") && (isFinite(data281)))) && (typeof data281 !== "string")) && (data281 !== null)){
const err303 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/roofQ2056",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/roofQ2056/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.rain.properties.roofQ2056.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err303];
}
else {
vErrors.push(err303);
}
errors++;
}
}
if(data269.roofN56 !== undefined){
let data282 = data269.roofN56;
if(((!((typeof data282 == "number") && (isFinite(data282)))) && (typeof data282 !== "string")) && (data282 !== null)){
const err304 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/roofN56",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/roofN56/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.rain.properties.roofN56.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err304];
}
else {
vErrors.push(err304);
}
errors++;
}
}
if(data269.org !== undefined){
let data283 = data269.org;
if((typeof data283 !== "string") && (data283 !== null)){
const err305 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/org",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/org/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.rain.properties.org.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err305];
}
else {
vErrors.push(err305);
}
errors++;
}
}
if(data269.point !== undefined){
let data284 = data269.point;
if((typeof data284 !== "string") && (data284 !== null)){
const err306 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/point",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/point/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.rain.properties.point.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err306];
}
else {
vErrors.push(err306);
}
errors++;
}
}
if(data269.basis !== undefined){
let data285 = data269.basis;
if((typeof data285 !== "string") && (data285 !== null)){
const err307 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/basis",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/basis/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.rain.properties.basis.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err307];
}
else {
vErrors.push(err307);
}
errors++;
}
}
if(data269.tuRef !== undefined){
let data286 = data269.tuRef;
if((typeof data286 !== "string") && (data286 !== null)){
const err308 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/tuRef",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/tuRef/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.rain.properties.tuRef.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err308];
}
else {
vErrors.push(err308);
}
errors++;
}
}
if(data269.basis34 !== undefined){
let data287 = data269.basis34;
if((typeof data287 !== "string") && (data287 !== null)){
const err309 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/basis34",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/basis34/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.rain.properties.basis34.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err309];
}
else {
vErrors.push(err309);
}
errors++;
}
}
if(data269.tuIssued66 !== undefined){
if(typeof data269.tuIssued66 !== "string"){
const err310 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/tuIssued66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/tuIssued66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err310];
}
else {
vErrors.push(err310);
}
errors++;
}
}
if(data269.tuUntil66 !== undefined){
if(typeof data269.tuUntil66 !== "string"){
const err311 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/tuUntil66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/tuUntil66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err311];
}
else {
vErrors.push(err311);
}
errors++;
}
}
if(data269.tuOrg66 !== undefined){
if(typeof data269.tuOrg66 !== "string"){
const err312 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/tuOrg66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/tuOrg66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err312];
}
else {
vErrors.push(err312);
}
errors++;
}
}
if(data269.tuPoint66 !== undefined){
if(typeof data269.tuPoint66 !== "string"){
const err313 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/tuPoint66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/tuPoint66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err313];
}
else {
vErrors.push(err313);
}
errors++;
}
}
if(data269.tuUnit66 !== undefined){
if(typeof data269.tuUnit66 !== "string"){
const err314 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/tuUnit66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/tuUnit66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err314];
}
else {
vErrors.push(err314);
}
errors++;
}
}
if(data269.tuRegime66 !== undefined){
if(typeof data269.tuRegime66 !== "string"){
const err315 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain/tuRegime66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/properties/tuRegime66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err315];
}
else {
vErrors.push(err315);
}
errors++;
}
}
}
else {
const err316 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/rain",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/rain/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err316];
}
else {
vErrors.push(err316);
}
errors++;
}
}
if(data131.fire !== undefined){
let data294 = data131.fire;
if(data294 && typeof data294 == "object" && !Array.isArray(data294)){
if(data294.mode !== undefined){
let data295 = data294.mode;
if(!((((((((data295 === "") || (data295 === "auto")) || (data295 === "linked")) || (data295 === "manual")) || (data295 === "na")) || (data295 === "vk")) || (data295 === "mix56")) || (data295 === null))){
const err317 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/fire/mode",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/fire/properties/mode/enum",keyword:"enum",params:{allowedValues: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.fire.properties.mode.enum},message:"must be equal to one of the allowed values"};
if(vErrors === null){
vErrors = [err317];
}
else {
vErrors.push(err317);
}
errors++;
}
}
if(data294.tu !== undefined){
let data296 = data294.tu;
if(((!((typeof data296 == "number") && (isFinite(data296)))) && (typeof data296 !== "string")) && (data296 !== null)){
const err318 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/fire/tu",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/fire/properties/tu/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.fire.properties.tu.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err318];
}
else {
vErrors.push(err318);
}
errors++;
}
}
if(data294.requested34 !== undefined){
let data297 = data294.requested34;
if(((!((typeof data297 == "number") && (isFinite(data297)))) && (typeof data297 !== "string")) && (data297 !== null)){
const err319 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/fire/requested34",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/fire/properties/requested34/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.fire.properties.requested34.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err319];
}
else {
vErrors.push(err319);
}
errors++;
}
}
if(data294.out !== undefined){
let data298 = data294.out;
if(((!((typeof data298 == "number") && (isFinite(data298)))) && (typeof data298 !== "string")) && (data298 !== null)){
const err320 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/fire/out",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/fire/properties/out/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.fire.properties.out.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err320];
}
else {
vErrors.push(err320);
}
errors++;
}
}
if(data294.duration !== undefined){
let data299 = data294.duration;
if(((!((typeof data299 == "number") && (isFinite(data299)))) && (typeof data299 !== "string")) && (data299 !== null)){
const err321 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/fire/duration",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/fire/properties/duration/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.fire.properties.duration.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err321];
}
else {
vErrors.push(err321);
}
errors++;
}
}
if(data294.int !== undefined){
let data300 = data294.int;
if(((!((typeof data300 == "number") && (isFinite(data300)))) && (typeof data300 !== "string")) && (data300 !== null)){
const err322 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/fire/int",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/fire/properties/int/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.fire.properties.int.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err322];
}
else {
vErrors.push(err322);
}
errors++;
}
}
if(data294.aup !== undefined){
let data301 = data294.aup;
if(((!((typeof data301 == "number") && (isFinite(data301)))) && (typeof data301 !== "string")) && (data301 !== null)){
const err323 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/fire/aup",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/fire/properties/aup/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.fire.properties.aup.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err323];
}
else {
vErrors.push(err323);
}
errors++;
}
}
if(data294.fireFloors56 !== undefined){
let data302 = data294.fireFloors56;
if(((!((typeof data302 == "number") && (isFinite(data302)))) && (typeof data302 !== "string")) && (data302 !== null)){
const err324 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/fire/fireFloors56",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/fire/properties/fireFloors56/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.fire.properties.fireFloors56.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err324];
}
else {
vErrors.push(err324);
}
errors++;
}
}
if(data294.fireVol56 !== undefined){
let data303 = data294.fireVol56;
if(((!((typeof data303 == "number") && (isFinite(data303)))) && (typeof data303 !== "string")) && (data303 !== null)){
const err325 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/fire/fireVol56",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/fire/properties/fireVol56/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.fire.properties.fireVol56.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err325];
}
else {
vErrors.push(err325);
}
errors++;
}
}
if(data294.org !== undefined){
let data304 = data294.org;
if((typeof data304 !== "string") && (data304 !== null)){
const err326 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/fire/org",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/fire/properties/org/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.fire.properties.org.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err326];
}
else {
vErrors.push(err326);
}
errors++;
}
}
if(data294.point !== undefined){
let data305 = data294.point;
if((typeof data305 !== "string") && (data305 !== null)){
const err327 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/fire/point",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/fire/properties/point/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.fire.properties.point.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err327];
}
else {
vErrors.push(err327);
}
errors++;
}
}
if(data294.basis !== undefined){
let data306 = data294.basis;
if((typeof data306 !== "string") && (data306 !== null)){
const err328 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/fire/basis",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/fire/properties/basis/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.fire.properties.basis.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err328];
}
else {
vErrors.push(err328);
}
errors++;
}
}
if(data294.tuRef !== undefined){
let data307 = data294.tuRef;
if((typeof data307 !== "string") && (data307 !== null)){
const err329 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/fire/tuRef",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/fire/properties/tuRef/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.fire.properties.tuRef.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err329];
}
else {
vErrors.push(err329);
}
errors++;
}
}
if(data294.basis34 !== undefined){
let data308 = data294.basis34;
if((typeof data308 !== "string") && (data308 !== null)){
const err330 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/fire/basis34",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/fire/properties/basis34/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.fire.properties.basis34.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err330];
}
else {
vErrors.push(err330);
}
errors++;
}
}
if(data294.tuIssued66 !== undefined){
if(typeof data294.tuIssued66 !== "string"){
const err331 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/fire/tuIssued66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/fire/properties/tuIssued66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err331];
}
else {
vErrors.push(err331);
}
errors++;
}
}
if(data294.tuUntil66 !== undefined){
if(typeof data294.tuUntil66 !== "string"){
const err332 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/fire/tuUntil66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/fire/properties/tuUntil66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err332];
}
else {
vErrors.push(err332);
}
errors++;
}
}
if(data294.tuOrg66 !== undefined){
if(typeof data294.tuOrg66 !== "string"){
const err333 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/fire/tuOrg66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/fire/properties/tuOrg66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err333];
}
else {
vErrors.push(err333);
}
errors++;
}
}
if(data294.tuPoint66 !== undefined){
if(typeof data294.tuPoint66 !== "string"){
const err334 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/fire/tuPoint66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/fire/properties/tuPoint66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err334];
}
else {
vErrors.push(err334);
}
errors++;
}
}
if(data294.tuUnit66 !== undefined){
if(typeof data294.tuUnit66 !== "string"){
const err335 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/fire/tuUnit66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/fire/properties/tuUnit66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err335];
}
else {
vErrors.push(err335);
}
errors++;
}
}
if(data294.tuRegime66 !== undefined){
if(typeof data294.tuRegime66 !== "string"){
const err336 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/fire/tuRegime66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/fire/properties/tuRegime66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err336];
}
else {
vErrors.push(err336);
}
errors++;
}
}
}
else {
const err337 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/fire",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/fire/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err337];
}
else {
vErrors.push(err337);
}
errors++;
}
}
if(data131.gas !== undefined){
let data315 = data131.gas;
if(data315 && typeof data315 == "object" && !Array.isArray(data315)){
if(data315.mode !== undefined){
let data316 = data315.mode;
if(!((((((((data316 === "") || (data316 === "auto")) || (data316 === "linked")) || (data316 === "manual")) || (data316 === "na")) || (data316 === "vk")) || (data316 === "mix56")) || (data316 === null))){
const err338 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/gas/mode",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/gas/properties/mode/enum",keyword:"enum",params:{allowedValues: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.gas.properties.mode.enum},message:"must be equal to one of the allowed values"};
if(vErrors === null){
vErrors = [err338];
}
else {
vErrors.push(err338);
}
errors++;
}
}
if(data315.tu !== undefined){
let data317 = data315.tu;
if(((!((typeof data317 == "number") && (isFinite(data317)))) && (typeof data317 !== "string")) && (data317 !== null)){
const err339 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/gas/tu",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/gas/properties/tu/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.gas.properties.tu.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err339];
}
else {
vErrors.push(err339);
}
errors++;
}
}
if(data315.requested34 !== undefined){
let data318 = data315.requested34;
if(((!((typeof data318 == "number") && (isFinite(data318)))) && (typeof data318 !== "string")) && (data318 !== null)){
const err340 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/gas/requested34",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/gas/properties/requested34/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.gas.properties.requested34.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err340];
}
else {
vErrors.push(err340);
}
errors++;
}
}
if(data315.gdesign !== undefined){
let data319 = data315.gdesign;
if(((!((typeof data319 == "number") && (isFinite(data319)))) && (typeof data319 !== "string")) && (data319 !== null)){
const err341 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/gas/gdesign",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/gas/properties/gdesign/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.gas.properties.gdesign.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err341];
}
else {
vErrors.push(err341);
}
errors++;
}
}
if(data315.boiler !== undefined){
let data320 = data315.boiler;
if(((!((typeof data320 == "number") && (isFinite(data320)))) && (typeof data320 !== "string")) && (data320 !== null)){
const err342 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/gas/boiler",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/gas/properties/boiler/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.gas.properties.boiler.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err342];
}
else {
vErrors.push(err342);
}
errors++;
}
}
if(data315.eta !== undefined){
let data321 = data315.eta;
if(((!((typeof data321 == "number") && (isFinite(data321)))) && (typeof data321 !== "string")) && (data321 !== null)){
const err343 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/gas/eta",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/gas/properties/eta/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.gas.properties.eta.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err343];
}
else {
vErrors.push(err343);
}
errors++;
}
}
if(data315.hv !== undefined){
let data322 = data315.hv;
if(((!((typeof data322 == "number") && (isFinite(data322)))) && (typeof data322 !== "string")) && (data322 !== null)){
const err344 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/gas/hv",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/gas/properties/hv/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.gas.properties.hv.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err344];
}
else {
vErrors.push(err344);
}
errors++;
}
}
if(data315.gasOther !== undefined){
let data323 = data315.gasOther;
if(((!((typeof data323 == "number") && (isFinite(data323)))) && (typeof data323 !== "string")) && (data323 !== null)){
const err345 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/gas/gasOther",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/gas/properties/gasOther/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.gas.properties.gasOther.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err345];
}
else {
vErrors.push(err345);
}
errors++;
}
}
if(data315.org !== undefined){
let data324 = data315.org;
if((typeof data324 !== "string") && (data324 !== null)){
const err346 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/gas/org",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/gas/properties/org/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.gas.properties.org.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err346];
}
else {
vErrors.push(err346);
}
errors++;
}
}
if(data315.point !== undefined){
let data325 = data315.point;
if((typeof data325 !== "string") && (data325 !== null)){
const err347 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/gas/point",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/gas/properties/point/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.gas.properties.point.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err347];
}
else {
vErrors.push(err347);
}
errors++;
}
}
if(data315.basis !== undefined){
let data326 = data315.basis;
if((typeof data326 !== "string") && (data326 !== null)){
const err348 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/gas/basis",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/gas/properties/basis/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.gas.properties.basis.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err348];
}
else {
vErrors.push(err348);
}
errors++;
}
}
if(data315.tuRef !== undefined){
let data327 = data315.tuRef;
if((typeof data327 !== "string") && (data327 !== null)){
const err349 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/gas/tuRef",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/gas/properties/tuRef/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.gas.properties.tuRef.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err349];
}
else {
vErrors.push(err349);
}
errors++;
}
}
if(data315.basis34 !== undefined){
let data328 = data315.basis34;
if((typeof data328 !== "string") && (data328 !== null)){
const err350 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/gas/basis34",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/gas/properties/basis34/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.gas.properties.basis34.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err350];
}
else {
vErrors.push(err350);
}
errors++;
}
}
if(data315.tuIssued66 !== undefined){
if(typeof data315.tuIssued66 !== "string"){
const err351 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/gas/tuIssued66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/gas/properties/tuIssued66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err351];
}
else {
vErrors.push(err351);
}
errors++;
}
}
if(data315.tuUntil66 !== undefined){
if(typeof data315.tuUntil66 !== "string"){
const err352 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/gas/tuUntil66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/gas/properties/tuUntil66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err352];
}
else {
vErrors.push(err352);
}
errors++;
}
}
if(data315.tuOrg66 !== undefined){
if(typeof data315.tuOrg66 !== "string"){
const err353 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/gas/tuOrg66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/gas/properties/tuOrg66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err353];
}
else {
vErrors.push(err353);
}
errors++;
}
}
if(data315.tuPoint66 !== undefined){
if(typeof data315.tuPoint66 !== "string"){
const err354 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/gas/tuPoint66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/gas/properties/tuPoint66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err354];
}
else {
vErrors.push(err354);
}
errors++;
}
}
if(data315.tuUnit66 !== undefined){
if(typeof data315.tuUnit66 !== "string"){
const err355 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/gas/tuUnit66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/gas/properties/tuUnit66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err355];
}
else {
vErrors.push(err355);
}
errors++;
}
}
if(data315.tuRegime66 !== undefined){
if(typeof data315.tuRegime66 !== "string"){
const err356 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/gas/tuRegime66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/gas/properties/tuRegime66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err356];
}
else {
vErrors.push(err356);
}
errors++;
}
}
}
else {
const err357 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/gas",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/gas/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err357];
}
else {
vErrors.push(err357);
}
errors++;
}
}
if(data131.tel !== undefined){
let data335 = data131.tel;
if(data335 && typeof data335 == "object" && !Array.isArray(data335)){
if(data335.mode !== undefined){
let data336 = data335.mode;
if(!((((((((data336 === "") || (data336 === "auto")) || (data336 === "linked")) || (data336 === "manual")) || (data336 === "na")) || (data336 === "vk")) || (data336 === "mix56")) || (data336 === null))){
const err358 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/mode",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/mode/enum",keyword:"enum",params:{allowedValues: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.tel.properties.mode.enum},message:"must be equal to one of the allowed values"};
if(vErrors === null){
vErrors = [err358];
}
else {
vErrors.push(err358);
}
errors++;
}
}
if(data335.tu !== undefined){
let data337 = data335.tu;
if(((!((typeof data337 == "number") && (isFinite(data337)))) && (typeof data337 !== "string")) && (data337 !== null)){
const err359 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/tu",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/tu/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.tel.properties.tu.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err359];
}
else {
vErrors.push(err359);
}
errors++;
}
}
if(data335.requested34 !== undefined){
let data338 = data335.requested34;
if(((!((typeof data338 == "number") && (isFinite(data338)))) && (typeof data338 !== "string")) && (data338 !== null)){
const err360 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/requested34",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/requested34/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.tel.properties.requested34.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err360];
}
else {
vErrors.push(err360);
}
errors++;
}
}
if(data335.telPer !== undefined){
let data339 = data335.telPer;
if(((!((typeof data339 == "number") && (isFinite(data339)))) && (typeof data339 !== "string")) && (data339 !== null)){
const err361 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/telPer",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/telPer/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.tel.properties.telPer.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err361];
}
else {
vErrors.push(err361);
}
errors++;
}
}
if(data335.telOther !== undefined){
let data340 = data335.telOther;
if(((!((typeof data340 == "number") && (isFinite(data340)))) && (typeof data340 !== "string")) && (data340 !== null)){
const err362 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/telOther",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/telOther/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.tel.properties.telOther.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err362];
}
else {
vErrors.push(err362);
}
errors++;
}
}
if(data335.telReserve !== undefined){
let data341 = data335.telReserve;
if(((!((typeof data341 == "number") && (isFinite(data341)))) && (typeof data341 !== "string")) && (data341 !== null)){
const err363 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/telReserve",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/telReserve/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.tel.properties.telReserve.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err363];
}
else {
vErrors.push(err363);
}
errors++;
}
}
if(data335.optBase56 !== undefined){
let data342 = data335.optBase56;
if(((!((typeof data342 == "number") && (isFinite(data342)))) && (typeof data342 !== "string")) && (data342 !== null)){
const err364 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/optBase56",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/optBase56/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.tel.properties.optBase56.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err364];
}
else {
vErrors.push(err364);
}
errors++;
}
}
if(data335.optOther56 !== undefined){
let data343 = data335.optOther56;
if(((!((typeof data343 == "number") && (isFinite(data343)))) && (typeof data343 !== "string")) && (data343 !== null)){
const err365 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/optOther56",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/optOther56/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.tel.properties.optOther56.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err365];
}
else {
vErrors.push(err365);
}
errors++;
}
}
if(data335.org !== undefined){
let data344 = data335.org;
if((typeof data344 !== "string") && (data344 !== null)){
const err366 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/org",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/org/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.tel.properties.org.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err366];
}
else {
vErrors.push(err366);
}
errors++;
}
}
if(data335.point !== undefined){
let data345 = data335.point;
if((typeof data345 !== "string") && (data345 !== null)){
const err367 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/point",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/point/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.tel.properties.point.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err367];
}
else {
vErrors.push(err367);
}
errors++;
}
}
if(data335.basis !== undefined){
let data346 = data335.basis;
if((typeof data346 !== "string") && (data346 !== null)){
const err368 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/basis",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/basis/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.tel.properties.basis.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err368];
}
else {
vErrors.push(err368);
}
errors++;
}
}
if(data335.tuRef !== undefined){
let data347 = data335.tuRef;
if((typeof data347 !== "string") && (data347 !== null)){
const err369 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/tuRef",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/tuRef/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.tel.properties.tuRef.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err369];
}
else {
vErrors.push(err369);
}
errors++;
}
}
if(data335.basis34 !== undefined){
let data348 = data335.basis34;
if((typeof data348 !== "string") && (data348 !== null)){
const err370 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/basis34",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/basis34/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.tel.properties.basis34.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err370];
}
else {
vErrors.push(err370);
}
errors++;
}
}
if(data335.telApt60 !== undefined){
let data349 = data335.telApt60;
if(((!((typeof data349 == "number") && (isFinite(data349)))) && (typeof data349 !== "string")) && (data349 !== null)){
const err371 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/telApt60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/telApt60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.tel.properties.telApt60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err371];
}
else {
vErrors.push(err371);
}
errors++;
}
}
if(data335.telVideo60 !== undefined){
let data350 = data335.telVideo60;
if(((!((typeof data350 == "number") && (isFinite(data350)))) && (typeof data350 !== "string")) && (data350 !== null)){
const err372 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/telVideo60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/telVideo60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.tel.properties.telVideo60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err372];
}
else {
vErrors.push(err372);
}
errors++;
}
}
if(data335.telMeter60 !== undefined){
let data351 = data335.telMeter60;
if(((!((typeof data351 == "number") && (isFinite(data351)))) && (typeof data351 !== "string")) && (data351 !== null)){
const err373 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/telMeter60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/telMeter60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.tel.properties.telMeter60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err373];
}
else {
vErrors.push(err373);
}
errors++;
}
}
if(data335.telOther60 !== undefined){
let data352 = data335.telOther60;
if(((!((typeof data352 == "number") && (isFinite(data352)))) && (typeof data352 !== "string")) && (data352 !== null)){
const err374 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/telOther60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/telOther60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.tel.properties.telOther60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err374];
}
else {
vErrors.push(err374);
}
errors++;
}
}
if(data335.telBuildings60 !== undefined){
let data353 = data335.telBuildings60;
if(((!((typeof data353 == "number") && (isFinite(data353)))) && (typeof data353 !== "string")) && (data353 !== null)){
const err375 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/telBuildings60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/telBuildings60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.tel.properties.telBuildings60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err375];
}
else {
vErrors.push(err375);
}
errors++;
}
}
if(data335.telFloors60 !== undefined){
let data354 = data335.telFloors60;
if(((!((typeof data354 == "number") && (isFinite(data354)))) && (typeof data354 !== "string")) && (data354 !== null)){
const err376 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/telFloors60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/telFloors60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.tel.properties.telFloors60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err376];
}
else {
vErrors.push(err376);
}
errors++;
}
}
if(data335.telRooms60 !== undefined){
let data355 = data335.telRooms60;
if(((!((typeof data355 == "number") && (isFinite(data355)))) && (typeof data355 !== "string")) && (data355 !== null)){
const err377 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/telRooms60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/telRooms60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.tel.properties.telRooms60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err377];
}
else {
vErrors.push(err377);
}
errors++;
}
}
if(data335.telCabinets60 !== undefined){
let data356 = data335.telCabinets60;
if(((!((typeof data356 == "number") && (isFinite(data356)))) && (typeof data356 !== "string")) && (data356 !== null)){
const err378 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/telCabinets60",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/telCabinets60/type",keyword:"type",params:{type: schema11.properties.rso32.properties.profiles.items.properties.systems.properties.tel.properties.telCabinets60.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err378];
}
else {
vErrors.push(err378);
}
errors++;
}
}
if(data335.tuIssued66 !== undefined){
if(typeof data335.tuIssued66 !== "string"){
const err379 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/tuIssued66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/tuIssued66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err379];
}
else {
vErrors.push(err379);
}
errors++;
}
}
if(data335.tuUntil66 !== undefined){
if(typeof data335.tuUntil66 !== "string"){
const err380 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/tuUntil66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/tuUntil66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err380];
}
else {
vErrors.push(err380);
}
errors++;
}
}
if(data335.tuOrg66 !== undefined){
if(typeof data335.tuOrg66 !== "string"){
const err381 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/tuOrg66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/tuOrg66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err381];
}
else {
vErrors.push(err381);
}
errors++;
}
}
if(data335.tuPoint66 !== undefined){
if(typeof data335.tuPoint66 !== "string"){
const err382 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/tuPoint66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/tuPoint66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err382];
}
else {
vErrors.push(err382);
}
errors++;
}
}
if(data335.tuUnit66 !== undefined){
if(typeof data335.tuUnit66 !== "string"){
const err383 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/tuUnit66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/tuUnit66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err383];
}
else {
vErrors.push(err383);
}
errors++;
}
}
if(data335.tuRegime66 !== undefined){
if(typeof data335.tuRegime66 !== "string"){
const err384 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel/tuRegime66",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/properties/tuRegime66/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err384];
}
else {
vErrors.push(err384);
}
errors++;
}
}
}
else {
const err385 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems/tel",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/properties/tel/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err385];
}
else {
vErrors.push(err385);
}
errors++;
}
}
}
else {
const err386 = {instancePath:instancePath+"/rso32/profiles/" + i3+"/systems",schemaPath:"#/properties/rso32/properties/profiles/items/properties/systems/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err386];
}
else {
vErrors.push(err386);
}
errors++;
}
}
}
else {
const err387 = {instancePath:instancePath+"/rso32/profiles/" + i3,schemaPath:"#/properties/rso32/properties/profiles/items/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err387];
}
else {
vErrors.push(err387);
}
errors++;
}
}
}
else {
const err388 = {instancePath:instancePath+"/rso32/profiles",schemaPath:"#/properties/rso32/properties/profiles/type",keyword:"type",params:{type: "array"},message:"must be array"};
if(vErrors === null){
vErrors = [err388];
}
else {
vErrors.push(err388);
}
errors++;
}
}
if(data125.active !== undefined){
let data363 = data125.active;
if(!(((typeof data363 == "number") && (!(data363 % 1) && !isNaN(data363))) && (isFinite(data363)))){
const err389 = {instancePath:instancePath+"/rso32/active",schemaPath:"#/properties/rso32/properties/active/type",keyword:"type",params:{type: "integer"},message:"must be integer"};
if(vErrors === null){
vErrors = [err389];
}
else {
vErrors.push(err389);
}
errors++;
}
if((typeof data363 == "number") && (isFinite(data363))){
if(data363 > 29 || isNaN(data363)){
const err390 = {instancePath:instancePath+"/rso32/active",schemaPath:"#/properties/rso32/properties/active/maximum",keyword:"maximum",params:{comparison: "<=", limit: 29},message:"must be <= 29"};
if(vErrors === null){
vErrors = [err390];
}
else {
vErrors.push(err390);
}
errors++;
}
if(data363 < 0 || isNaN(data363)){
const err391 = {instancePath:instancePath+"/rso32/active",schemaPath:"#/properties/rso32/properties/active/minimum",keyword:"minimum",params:{comparison: ">=", limit: 0},message:"must be >= 0"};
if(vErrors === null){
vErrors = [err391];
}
else {
vErrors.push(err391);
}
errors++;
}
}
}
}
}
if(data.power60 !== undefined){
let data364 = data.power60;
if((!(data364 && typeof data364 == "object" && !Array.isArray(data364))) && (data364 !== null)){
const err392 = {instancePath:instancePath+"/power60",schemaPath:"#/properties/power60/type",keyword:"type",params:{type: schema11.properties.power60.type},message:"must be object,null"};
if(vErrors === null){
vErrors = [err392];
}
else {
vErrors.push(err392);
}
errors++;
}
if(data364 && typeof data364 == "object" && !Array.isArray(data364)){
if(data364.inputs !== undefined){
let data365 = data364.inputs;
if(Array.isArray(data365)){
if(data365.length > 30){
const err393 = {instancePath:instancePath+"/power60/inputs",schemaPath:"#/properties/power60/properties/inputs/maxItems",keyword:"maxItems",params:{limit: 30},message:"must NOT have more than 30 items"};
if(vErrors === null){
vErrors = [err393];
}
else {
vErrors.push(err393);
}
errors++;
}
if(data365.length < 0){
const err394 = {instancePath:instancePath+"/power60/inputs",schemaPath:"#/properties/power60/properties/inputs/minItems",keyword:"minItems",params:{limit: 0},message:"must NOT have fewer than 0 items"};
if(vErrors === null){
vErrors = [err394];
}
else {
vErrors.push(err394);
}
errors++;
}
const len6 = data365.length;
for(let i6=0; i6<len6; i6++){
let data366 = data365[i6];
if(data366 && typeof data366 == "object" && !Array.isArray(data366)){
if(data366.normalPF !== undefined){
let data367 = data366.normalPF;
if(((!((typeof data367 == "number") && (isFinite(data367)))) && (typeof data367 !== "string")) && (data367 !== null)){
const err395 = {instancePath:instancePath+"/power60/inputs/" + i6+"/normalPF",schemaPath:"#/properties/power60/properties/inputs/items/properties/normalPF/type",keyword:"type",params:{type: schema11.properties.power60.properties.inputs.items.properties.normalPF.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err395];
}
else {
vErrors.push(err395);
}
errors++;
}
}
if(data366.firePF !== undefined){
let data368 = data366.firePF;
if(((!((typeof data368 == "number") && (isFinite(data368)))) && (typeof data368 !== "string")) && (data368 !== null)){
const err396 = {instancePath:instancePath+"/power60/inputs/" + i6+"/firePF",schemaPath:"#/properties/power60/properties/inputs/items/properties/firePF/type",keyword:"type",params:{type: schema11.properties.power60.properties.inputs.items.properties.firePF.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err396];
}
else {
vErrors.push(err396);
}
errors++;
}
}
if(data366.emergencyPF !== undefined){
let data369 = data366.emergencyPF;
if(((!((typeof data369 == "number") && (isFinite(data369)))) && (typeof data369 !== "string")) && (data369 !== null)){
const err397 = {instancePath:instancePath+"/power60/inputs/" + i6+"/emergencyPF",schemaPath:"#/properties/power60/properties/inputs/items/properties/emergencyPF/type",keyword:"type",params:{type: schema11.properties.power60.properties.inputs.items.properties.emergencyPF.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err397];
}
else {
vErrors.push(err397);
}
errors++;
}
}
if(data366.voltage !== undefined){
let data370 = data366.voltage;
if(((!((typeof data370 == "number") && (isFinite(data370)))) && (typeof data370 !== "string")) && (data370 !== null)){
const err398 = {instancePath:instancePath+"/power60/inputs/" + i6+"/voltage",schemaPath:"#/properties/power60/properties/inputs/items/properties/voltage/type",keyword:"type",params:{type: schema11.properties.power60.properties.inputs.items.properties.voltage.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err398];
}
else {
vErrors.push(err398);
}
errors++;
}
}
}
else {
const err399 = {instancePath:instancePath+"/power60/inputs/" + i6,schemaPath:"#/properties/power60/properties/inputs/items/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err399];
}
else {
vErrors.push(err399);
}
errors++;
}
}
}
else {
const err400 = {instancePath:instancePath+"/power60/inputs",schemaPath:"#/properties/power60/properties/inputs/type",keyword:"type",params:{type: "array"},message:"must be array"};
if(vErrors === null){
vErrors = [err400];
}
else {
vErrors.push(err400);
}
errors++;
}
}
if(data364.rows !== undefined){
let data371 = data364.rows;
if(Array.isArray(data371)){
if(data371.length > 240){
const err401 = {instancePath:instancePath+"/power60/rows",schemaPath:"#/properties/power60/properties/rows/maxItems",keyword:"maxItems",params:{limit: 240},message:"must NOT have more than 240 items"};
if(vErrors === null){
vErrors = [err401];
}
else {
vErrors.push(err401);
}
errors++;
}
if(data371.length < 0){
const err402 = {instancePath:instancePath+"/power60/rows",schemaPath:"#/properties/power60/properties/rows/minItems",keyword:"minItems",params:{limit: 0},message:"must NOT have fewer than 0 items"};
if(vErrors === null){
vErrors = [err402];
}
else {
vErrors.push(err402);
}
errors++;
}
const len7 = data371.length;
for(let i7=0; i7<len7; i7++){
let data372 = data371[i7];
if(data372 && typeof data372 == "object" && !Array.isArray(data372)){
if(data372.qty !== undefined){
let data373 = data372.qty;
if(((!((typeof data373 == "number") && (isFinite(data373)))) && (typeof data373 !== "string")) && (data373 !== null)){
const err403 = {instancePath:instancePath+"/power60/rows/" + i7+"/qty",schemaPath:"#/properties/power60/properties/rows/items/properties/qty/type",keyword:"type",params:{type: schema11.properties.power60.properties.rows.items.properties.qty.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err403];
}
else {
vErrors.push(err403);
}
errors++;
}
}
if(data372.power !== undefined){
let data374 = data372.power;
if(((!((typeof data374 == "number") && (isFinite(data374)))) && (typeof data374 !== "string")) && (data374 !== null)){
const err404 = {instancePath:instancePath+"/power60/rows/" + i7+"/power",schemaPath:"#/properties/power60/properties/rows/items/properties/power/type",keyword:"type",params:{type: schema11.properties.power60.properties.rows.items.properties.power.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err404];
}
else {
vErrors.push(err404);
}
errors++;
}
}
if(data372.floors !== undefined){
let data375 = data372.floors;
if(((!((typeof data375 == "number") && (isFinite(data375)))) && (typeof data375 !== "string")) && (data375 !== null)){
const err405 = {instancePath:instancePath+"/power60/rows/" + i7+"/floors",schemaPath:"#/properties/power60/properties/rows/items/properties/floors/type",keyword:"type",params:{type: schema11.properties.power60.properties.rows.items.properties.floors.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err405];
}
else {
vErrors.push(err405);
}
errors++;
}
}
if(data372.normal !== undefined){
let data376 = data372.normal;
if(data376 && typeof data376 == "object" && !Array.isArray(data376)){
if(data376.state !== undefined){
let data377 = data376.state;
if(!(((data377 === "") || (data377 === "on")) || (data377 === "off"))){
const err406 = {instancePath:instancePath+"/power60/rows/" + i7+"/normal/state",schemaPath:"#/properties/power60/properties/rows/items/properties/normal/properties/state/enum",keyword:"enum",params:{allowedValues: schema11.properties.power60.properties.rows.items.properties.normal.properties.state.enum},message:"must be equal to one of the allowed values"};
if(vErrors === null){
vErrors = [err406];
}
else {
vErrors.push(err406);
}
errors++;
}
}
if(data376.kc !== undefined){
let data378 = data376.kc;
if(((!((typeof data378 == "number") && (isFinite(data378)))) && (typeof data378 !== "string")) && (data378 !== null)){
const err407 = {instancePath:instancePath+"/power60/rows/" + i7+"/normal/kc",schemaPath:"#/properties/power60/properties/rows/items/properties/normal/properties/kc/type",keyword:"type",params:{type: schema11.properties.power60.properties.rows.items.properties.normal.properties.kc.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err407];
}
else {
vErrors.push(err407);
}
errors++;
}
}
if(data376.kz !== undefined){
let data379 = data376.kz;
if(((!((typeof data379 == "number") && (isFinite(data379)))) && (typeof data379 !== "string")) && (data379 !== null)){
const err408 = {instancePath:instancePath+"/power60/rows/" + i7+"/normal/kz",schemaPath:"#/properties/power60/properties/rows/items/properties/normal/properties/kz/type",keyword:"type",params:{type: schema11.properties.power60.properties.rows.items.properties.normal.properties.kz.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err408];
}
else {
vErrors.push(err408);
}
errors++;
}
}
if(data376.part !== undefined){
let data380 = data376.part;
if(((!((typeof data380 == "number") && (isFinite(data380)))) && (typeof data380 !== "string")) && (data380 !== null)){
const err409 = {instancePath:instancePath+"/power60/rows/" + i7+"/normal/part",schemaPath:"#/properties/power60/properties/rows/items/properties/normal/properties/part/type",keyword:"type",params:{type: schema11.properties.power60.properties.rows.items.properties.normal.properties.part.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err409];
}
else {
vErrors.push(err409);
}
errors++;
}
}
}
else {
const err410 = {instancePath:instancePath+"/power60/rows/" + i7+"/normal",schemaPath:"#/properties/power60/properties/rows/items/properties/normal/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err410];
}
else {
vErrors.push(err410);
}
errors++;
}
}
if(data372.fire !== undefined){
let data381 = data372.fire;
if(data381 && typeof data381 == "object" && !Array.isArray(data381)){
if(data381.state !== undefined){
let data382 = data381.state;
if(!(((data382 === "") || (data382 === "on")) || (data382 === "off"))){
const err411 = {instancePath:instancePath+"/power60/rows/" + i7+"/fire/state",schemaPath:"#/properties/power60/properties/rows/items/properties/fire/properties/state/enum",keyword:"enum",params:{allowedValues: schema11.properties.power60.properties.rows.items.properties.fire.properties.state.enum},message:"must be equal to one of the allowed values"};
if(vErrors === null){
vErrors = [err411];
}
else {
vErrors.push(err411);
}
errors++;
}
}
if(data381.kc !== undefined){
let data383 = data381.kc;
if(((!((typeof data383 == "number") && (isFinite(data383)))) && (typeof data383 !== "string")) && (data383 !== null)){
const err412 = {instancePath:instancePath+"/power60/rows/" + i7+"/fire/kc",schemaPath:"#/properties/power60/properties/rows/items/properties/fire/properties/kc/type",keyword:"type",params:{type: schema11.properties.power60.properties.rows.items.properties.fire.properties.kc.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err412];
}
else {
vErrors.push(err412);
}
errors++;
}
}
if(data381.kz !== undefined){
let data384 = data381.kz;
if(((!((typeof data384 == "number") && (isFinite(data384)))) && (typeof data384 !== "string")) && (data384 !== null)){
const err413 = {instancePath:instancePath+"/power60/rows/" + i7+"/fire/kz",schemaPath:"#/properties/power60/properties/rows/items/properties/fire/properties/kz/type",keyword:"type",params:{type: schema11.properties.power60.properties.rows.items.properties.fire.properties.kz.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err413];
}
else {
vErrors.push(err413);
}
errors++;
}
}
if(data381.part !== undefined){
let data385 = data381.part;
if(((!((typeof data385 == "number") && (isFinite(data385)))) && (typeof data385 !== "string")) && (data385 !== null)){
const err414 = {instancePath:instancePath+"/power60/rows/" + i7+"/fire/part",schemaPath:"#/properties/power60/properties/rows/items/properties/fire/properties/part/type",keyword:"type",params:{type: schema11.properties.power60.properties.rows.items.properties.fire.properties.part.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err414];
}
else {
vErrors.push(err414);
}
errors++;
}
}
}
else {
const err415 = {instancePath:instancePath+"/power60/rows/" + i7+"/fire",schemaPath:"#/properties/power60/properties/rows/items/properties/fire/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err415];
}
else {
vErrors.push(err415);
}
errors++;
}
}
if(data372.emergency !== undefined){
let data386 = data372.emergency;
if(data386 && typeof data386 == "object" && !Array.isArray(data386)){
if(data386.state !== undefined){
let data387 = data386.state;
if(!(((data387 === "") || (data387 === "on")) || (data387 === "off"))){
const err416 = {instancePath:instancePath+"/power60/rows/" + i7+"/emergency/state",schemaPath:"#/properties/power60/properties/rows/items/properties/emergency/properties/state/enum",keyword:"enum",params:{allowedValues: schema11.properties.power60.properties.rows.items.properties.emergency.properties.state.enum},message:"must be equal to one of the allowed values"};
if(vErrors === null){
vErrors = [err416];
}
else {
vErrors.push(err416);
}
errors++;
}
}
if(data386.kc !== undefined){
let data388 = data386.kc;
if(((!((typeof data388 == "number") && (isFinite(data388)))) && (typeof data388 !== "string")) && (data388 !== null)){
const err417 = {instancePath:instancePath+"/power60/rows/" + i7+"/emergency/kc",schemaPath:"#/properties/power60/properties/rows/items/properties/emergency/properties/kc/type",keyword:"type",params:{type: schema11.properties.power60.properties.rows.items.properties.emergency.properties.kc.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err417];
}
else {
vErrors.push(err417);
}
errors++;
}
}
if(data386.kz !== undefined){
let data389 = data386.kz;
if(((!((typeof data389 == "number") && (isFinite(data389)))) && (typeof data389 !== "string")) && (data389 !== null)){
const err418 = {instancePath:instancePath+"/power60/rows/" + i7+"/emergency/kz",schemaPath:"#/properties/power60/properties/rows/items/properties/emergency/properties/kz/type",keyword:"type",params:{type: schema11.properties.power60.properties.rows.items.properties.emergency.properties.kz.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err418];
}
else {
vErrors.push(err418);
}
errors++;
}
}
if(data386.part !== undefined){
let data390 = data386.part;
if(((!((typeof data390 == "number") && (isFinite(data390)))) && (typeof data390 !== "string")) && (data390 !== null)){
const err419 = {instancePath:instancePath+"/power60/rows/" + i7+"/emergency/part",schemaPath:"#/properties/power60/properties/rows/items/properties/emergency/properties/part/type",keyword:"type",params:{type: schema11.properties.power60.properties.rows.items.properties.emergency.properties.part.type},message:"must be number,string,null"};
if(vErrors === null){
vErrors = [err419];
}
else {
vErrors.push(err419);
}
errors++;
}
}
}
else {
const err420 = {instancePath:instancePath+"/power60/rows/" + i7+"/emergency",schemaPath:"#/properties/power60/properties/rows/items/properties/emergency/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err420];
}
else {
vErrors.push(err420);
}
errors++;
}
}
}
else {
const err421 = {instancePath:instancePath+"/power60/rows/" + i7,schemaPath:"#/properties/power60/properties/rows/items/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err421];
}
else {
vErrors.push(err421);
}
errors++;
}
}
}
else {
const err422 = {instancePath:instancePath+"/power60/rows",schemaPath:"#/properties/power60/properties/rows/type",keyword:"type",params:{type: "array"},message:"must be array"};
if(vErrors === null){
vErrors = [err422];
}
else {
vErrors.push(err422);
}
errors++;
}
}
if(data364.allocations !== undefined){
let data391 = data364.allocations;
if(Array.isArray(data391)){
if(data391.length > 500){
const err423 = {instancePath:instancePath+"/power60/allocations",schemaPath:"#/properties/power60/properties/allocations/maxItems",keyword:"maxItems",params:{limit: 500},message:"must NOT have more than 500 items"};
if(vErrors === null){
vErrors = [err423];
}
else {
vErrors.push(err423);
}
errors++;
}
if(data391.length < 0){
const err424 = {instancePath:instancePath+"/power60/allocations",schemaPath:"#/properties/power60/properties/allocations/minItems",keyword:"minItems",params:{limit: 0},message:"must NOT have fewer than 0 items"};
if(vErrors === null){
vErrors = [err424];
}
else {
vErrors.push(err424);
}
errors++;
}
const len8 = data391.length;
for(let i8=0; i8<len8; i8++){
let data392 = data391[i8];
if(data392 && typeof data392 == "object" && !Array.isArray(data392)){
}
else {
const err425 = {instancePath:instancePath+"/power60/allocations/" + i8,schemaPath:"#/properties/power60/properties/allocations/items/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err425];
}
else {
vErrors.push(err425);
}
errors++;
}
}
}
else {
const err426 = {instancePath:instancePath+"/power60/allocations",schemaPath:"#/properties/power60/properties/allocations/type",keyword:"type",params:{type: "array"},message:"must be array"};
if(vErrors === null){
vErrors = [err426];
}
else {
vErrors.push(err426);
}
errors++;
}
}
if(data364.emergency !== undefined){
if(typeof data364.emergency !== "boolean"){
const err427 = {instancePath:instancePath+"/power60/emergency",schemaPath:"#/properties/power60/properties/emergency/type",keyword:"type",params:{type: "boolean"},message:"must be boolean"};
if(vErrors === null){
vErrors = [err427];
}
else {
vErrors.push(err427);
}
errors++;
}
}
if(data364.version !== undefined){
let data394 = data364.version;
if(!(((typeof data394 == "number") && (!(data394 % 1) && !isNaN(data394))) && (isFinite(data394)))){
const err428 = {instancePath:instancePath+"/power60/version",schemaPath:"#/properties/power60/properties/version/type",keyword:"type",params:{type: "integer"},message:"must be integer"};
if(vErrors === null){
vErrors = [err428];
}
else {
vErrors.push(err428);
}
errors++;
}
}
}
}
if(data.input60 !== undefined){
let data395 = data.input60;
if((!(data395 && typeof data395 == "object" && !Array.isArray(data395))) && (data395 !== null)){
const err429 = {instancePath:instancePath+"/input60",schemaPath:"#/properties/input60/type",keyword:"type",params:{type: schema11.properties.input60.type},message:"must be object,null"};
if(vErrors === null){
vErrors = [err429];
}
else {
vErrors.push(err429);
}
errors++;
}
if(data395 && typeof data395 == "object" && !Array.isArray(data395)){
if(data395.heating !== undefined){
let data396 = data395.heating;
if(!(((((data396 === "") || (data396 === "central")) || (data396 === "localGas")) || (data396 === "localOther")) || (data396 === "mixed"))){
const err430 = {instancePath:instancePath+"/input60/heating",schemaPath:"#/properties/input60/properties/heating/enum",keyword:"enum",params:{allowedValues: schema11.properties.input60.properties.heating.enum},message:"must be equal to one of the allowed values"};
if(vErrors === null){
vErrors = [err430];
}
else {
vErrors.push(err430);
}
errors++;
}
}
if(data395.basis !== undefined){
let data397 = data395.basis;
if((typeof data397 !== "string") && (data397 !== null)){
const err431 = {instancePath:instancePath+"/input60/basis",schemaPath:"#/properties/input60/properties/basis/type",keyword:"type",params:{type: schema11.properties.input60.properties.basis.type},message:"must be string,null"};
if(vErrors === null){
vErrors = [err431];
}
else {
vErrors.push(err431);
}
errors++;
}
}
if(data395.stoveDeclared !== undefined){
let data398 = data395.stoveDeclared;
if(!((((data398 === "") || (data398 === "electric")) || (data398 === "gas")) || (data398 === "lpg"))){
const err432 = {instancePath:instancePath+"/input60/stoveDeclared",schemaPath:"#/properties/input60/properties/stoveDeclared/enum",keyword:"enum",params:{allowedValues: schema11.properties.input60.properties.stoveDeclared.enum},message:"must be equal to one of the allowed values"};
if(vErrors === null){
vErrors = [err432];
}
else {
vErrors.push(err432);
}
errors++;
}
}
}
}
}
else {
const err433 = {instancePath,schemaPath:"#/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err433];
}
else {
vErrors.push(err433);
}
errors++;
}
validate10.errors = vErrors;
return errors === 0;
}

module.exports.schema=schema11;return module.exports;})();
if(typeof module==='object')module.exports=validate;else root.Schema60Standalone=validate;
})(typeof window==='undefined'?globalThis:window);
