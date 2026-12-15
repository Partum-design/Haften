#!/usr/bin/env python3
"""Genera las páginas de producto de Haften (humidificadores, deshumidificadores, calefactores).

Toma el encabezado, la barra de navegación, el pie y los scripts comunes de catalogos.html
para que las páginas nuevas sean idénticas al resto del sitio, y escribe:

  humidificadores.html            humidificadores/<modelo>.html
  deshumidificadores.html         deshumidificadores/<modelo>.html
  calefactores.html

Uso (desde la raíz del repositorio):  python3 tools/productos.py
El contenido viene del sitio anterior (haften.com.mx/WebSite/...).
"""
import html
import os
import re
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = 'assets/productos/img/'
DOC = 'assets/productos/docs/'
WA = '5215580070413'
YT = 'https://www.youtube.com/@Haftenoficial/videos'
SITE = 'https://haften.com.mx'

e = html.escape


# ─────────────────────────── CONTENIDO ───────────────────────────
# bloques: ('ul', [..]) lista · ('p', texto) · ('h', título) · ('img', archivo, pie) · ('imgs', [(archivo, pie), ..])
VIDEOS_STD = ['Panel de control', 'Perfil de control', 'Características y componentes',
              'Parámetros de configuración', 'Servicio y mantenimiento', 'Alarmas y solución de problemas']

HUMIDIFICADORES = [
    dict(slug='ske', code='SKE', title='SKE4', sub='Eléctrico',
         lead='Humidificador eléctrico de vapor con control preciso y conectividad BMS.',
         blocks=[
             ('h', 'Descripción general'),
             ('ul', ['Capacidades de 2,7 a 136 kg/h (6 a 300 lb/h)',
                     'Secciones de hidráulica, controles y alto voltaje independientes y aisladas',
                     'Retire la cámara de evaporación de acero inoxidable fácilmente, sin necesidad de herramientas',
                     'Sistema de detección de nivel de agua (patente en trámite) con dos tecnologías de sensores independientes',
                     'Agua de drenaje templada a menos de 60 °C (140 °F)',
                     'Sistema patentado de conservación de energía antiespumante (AFEC)',
                     'Disponible con interfaz de comunicación BACnet MS/TP o Modbus',
                     'Módulo Ethernet opcional para BACnet IP o Modbus IP y servicios web',
                     'Sistema de programación integrado para el funcionamiento de la unidad, puntos de ajuste y ciclos de drenaje']),
             ('imgs', [('ske-descripcion', 'Familia SKE4: cuatro tamaños de gabinete'),
                       ('ske-componentes', 'Componentes: detección de nivel, tuberías de silicón, tarjeta SD y módulos de comunicación')]),
         ],
         docs=[('Archivo1', 'Manual IOM'), ('Archivo2', 'Guía BACnet'), ('Archivo3', 'Guía Modbus'),
               ('Archivo4', 'Guía SDU (Steam Distribution Unit) remoto'), ('Archivo5', 'Checklist de arranque')],
         videos=VIDEOS_STD),
    dict(slug='sks', code='SKS', title='SKS4', sub='Vapor-Vapor',
         lead='Humidificador vapor a vapor: genera vapor limpio a partir del vapor de caldera.',
         blocks=[
             ('h', 'Descripción general'),
             ('ul', ['Capacidades de vapor de 8 a 570 kg/h (17 a 1250 lb/h)',
                     'Intercambiadores de calor de acero inoxidable (para vapor crudo)',
                     'Fácil mantenimiento: limpieza y reinstalación en minutos',
                     'Sistema de detección de nivel de agua (patente en trámite) con 2 tecnologías de sensores',
                     'Sistema integral de gestión de incrustaciones',
                     'Utiliza agua doméstica, de ósmosis inversa o desionizada',
                     'Para sistemas de distribución en ductos Multi-Steam y SAM',
                     'Disponible con comunicación BACnet MS/TP o Modbus',
                     'Módulo Ethernet opcional para BACnet IP o Modbus IP y servicios web',
                     'Sistema patentado de conservación de energía antiespumante (AFEC)',
                     'Agua de drenaje templada a menos de 60 °C (140 °F)',
                     'Se suministra con una válvula de globo accionada por Neptronic, que proporciona un control total de la modulación del vapor a baja presión']),
             ('img', 'sks-descripcion', 'Humidificador SKS4'),
             ('h', 'Válvula de globo con actuador lineal'),
             ('p', 'La válvula de globo eléctrica Neptronic de accionamiento lineal proporciona una salida moduladora.'),
             ('ul', ['La retroalimentación electrónica del actuador permite que el controlador SKS4 monitoree la posición exacta de la válvula.',
                     'La función de seguridad cierra la válvula en caso de un corte de energía.',
                     'Suministra una fuerza máxima de 450 Newton (100 libras) a la tensión nominal.',
                     'Sus dimensiones varían de 15 mm a 50 mm (1/2 pulgada a 2 pulgadas).',
                     'Para aplicaciones de vapor a baja presión, es necesario proteger el actuador del calor generado por la válvula.']),
             ('imgs', [('sks-valvula', 'Válvula de globo con actuador lineal'), ('sks-componentes', 'Componentes del SKS4')]),
         ],
         docs=[('Archivo6', 'Manual IOM'), ('Archivo7', 'Guía BACnet'), ('Archivo8', 'Guía Modbus'), ('Archivo9', 'Checklist de arranque')],
         videos=VIDEOS_STD),
    dict(slug='skg', code='SKG', title='SKG4', sub='Gas',
         lead='Humidificador de vapor a gas de alta eficiencia y el tamaño más compacto de la industria.',
         blocks=[
             ('h', 'Descripción general'),
             ('ul', ['Capacidades de 50 a 370 kg/h (110 a 810 lb/h)',
                     'Relación de reducción de 10:1 (mínima) hasta 40:1 (máxima)',
                     'Funciona con agua del grifo, de ósmosis inversa o desionizada',
                     'Eficiencia de combustión: del 83 % al 87 %',
                     'Fácil mantenimiento: limpieza y reinstalación en minutos',
                     'El tamaño más compacto de la industria',
                     'Sistema patentado de conservación de energía antiespumante (AFEC)',
                     'Controlador avanzado con múltiples opciones de conectividad',
                     'Drenaje de agua a temperaturas inferiores a 60 °C (140 °F)',
                     'Quemador autoajustable para compensación de altitud']),
             ('imgs', [('skg-descripcion', 'Humidificador SKG4'), ('skg-componentes', 'Componentes del SKG4')]),
         ],
         docs=[('Archivo10', 'Manual IOM'), ('Archivo11', 'Guía de ajuste de combustión en campo'), ('Archivo12', 'Guía BACnet'),
               ('Archivo13', 'Guía Modbus'), ('Archivo14', 'Checklist de arranque')]),
    dict(slug='skh', code='SKH', title='SKH4', sub='Alta presión',
         lead='Humidificación y enfriamiento adiabático por niebla de agua a alta presión.',
         blocks=[
             ('h', 'Descripción general'),
             ('ul', ['El SKH4 es un sistema de humidificación y enfriamiento adiabático que bombea agua a alta presión (70 bar / 1000 psi) a través de boquillas, generando una fina neblina que se evapora utilizando el calor del aire circundante. Ofrece una capacidad modulable de 100 a 1250 kg/h (210 a 2800 lb/h), con una relación de reducción de hasta 10 kg/h (20 lb/h).',
                     'Su consumo energético es muy bajo en comparación con tecnologías isotérmicas o adiabáticas basadas en aire comprimido. El motor tiene un rango de potencia de 0,4 kW a 3,7 kW (1/2 a 5 HP), lo que permite ahorros significativos tanto en humidificación como en refrigeración.',
                     'Incluye un controlador configurable para regular temperatura o humedad, y es adecuado para espacios industriales y comerciales donde se requiere control térmico. La neblina se distribuye mediante boquillas en el espacio o conductos, y puede complementarse con ventiladores para mejorar la eficiencia y uniformidad del aire húmedo.']),
             ('img', 'skh-descripcion', 'Estación de bombeo SKH4'),
             ('h', 'Características'),
             ('ul', ['Bomba de acero inoxidable lubricada por agua, higiénica y de bajo mantenimiento',
                     'Capacidad de la estación de bombeo: 100-1250 L/h (210-2800 lb/h)',
                     'Motor de encendido/apagado económico',
                     'Motor VFD de bajo consumo',
                     'Válvulas de hasta seis etapas',
                     'Válvulas dentro de la estación de bombeo o remotas',
                     'Hasta cuatro zonas por estación de bombeo',
                     'Controlador multiplataforma integrado',
                     'Boquilla antigoteo de acero inoxidable de 3-5 L/h (6-10 lb/h) para pulverizar agua en finas gotas de 7-35 μm',
                     'Nuevos distribuidores de niebla integrados con ventilador',
                     'Soporte de boquillas a medida para adaptarse a las dimensiones de su conducto o unidad de tratamiento de aire (UTA)']),
             ('imgs', [('skh-estacion', 'Interior de la estación de bombeo'), ('skh-componentes', 'Componentes y distribución de niebla')]),
         ],
         docs=[('Archivo15', 'Manual IOM'), ('Archivo16', 'Guía BACnet'), ('Archivo17', 'Guía Modbus'),
               ('Archivo18', 'Guía de distribución de neblina en ducto'), ('Archivo19', 'Guía de distribución de neblina al espacio')]),
    dict(slug='skvf', code='SKVF', title='SKVF', sub='Enfriador Evaporativo', card='ske',
         lead='Enfriador evaporativo para humidificar y refrescar grandes espacios con muy bajo consumo.',
         blocks=[
             ('h', 'Descripción general'),
             ('p', 'El enfriador evaporativo SKVF de Neptronic ofrece humidificación y refrigeración eficientes para aplicaciones a gran escala. Mejora la productividad, la calidad del producto y reduce el consumo energético en entornos de alta temperatura.'),
             ('p', 'Utiliza ventiladores moduladores de bajo consumo para mover aire fresco o recirculado, enfriándolo al pasar por un medio húmedo que evapora el agua y aumenta la humedad. El enfriamiento se produce por transferencia de energía durante la evaporación.'),
             ('p', 'Su controlador configurable permite operar en modo de control de temperatura o humedad, ideal para climatizar espacios industriales y comerciales donde el calor puede afectar personas, procesos y materiales.'),
             ('imgs', [('skvf-descripcion', 'Enfriador evaporativo SKVF'), ('skvf-componentes', 'Componentes del SKVF')]),
         ],
         docs=[('Archivo22', 'Manual IOM'), ('Archivo23', 'Guía BACnet'), ('Archivo24', 'Guía Modbus')]),
    dict(slug='skro', code='SKRO', title='SKRO', sub='Ósmosis Inversa',
         lead='Tratamiento de agua por ósmosis inversa para humidificadores Neptronic.',
         blocks=[
             ('h', 'Optimice la humidificación con filtración por ósmosis inversa'),
             ('p', 'El Neptronic SKRO es un sistema escalable de tratamiento de agua por ósmosis inversa, diseñado específicamente para humidificadores Neptronic adiabáticos e isotérmicos. Está diseñado para purificar agua para aplicaciones de atomización y eliminar el mantenimiento de humidificadores eléctricos, de gas y de vapor a vapor.'),
             ('p', 'El Neptronic SKRO purifica el agua mediante una membrana semipermeable para eliminar impurezas, sólidos disueltos, sales, bacterias y virus. Mediante presión, el agua pasa a través de una o varias membranas, lo que garantiza una pureza excepcional mediante una filtración avanzada.'),
             ('p', 'Diseñado para ser compatible con la gama de humidificadores de Neptronic, disponible en múltiples capacidades:'),
             ('pair', [('skro-grande', 'Modelo grande', 'Cubre un rango de 500 a 4510 lb/h; diseñado para humidificadores de alta capacidad y brinda purificación de agua para sistemas exigentes.'),
                       ('skro-chico', 'Modelo compacto', 'Cubre un rango de 265 a 480 lb/h; ideal para humidificadores de pequeña capacidad: se monta en la pared, es compacto y perfecto para aplicaciones de trabajo liviano.')]),
             ('h', '¿Por qué necesita nuestro SKRO?'),
             ('p', 'El sistema de ósmosis inversa Neptronic SKRO es su mejor defensa contra la acumulación de sarro y los altos costos de mantenimiento. Al eliminar casi todos los minerales disueltos, protege su humidificador, garantiza un vapor más limpio y aumenta la eficiencia energética. Diseñado para integrarse a la perfección con los humidificadores Neptronic, el SKRO mantiene su equipo funcionando sin problemas y el aire interior en óptimas condiciones. Menos limpieza, más rendimiento: simplemente control de humedad inteligente.'),
             ('img', 'skro-por-que', 'Características del gabinete SKRO'),
             ('h', 'Sistema completo'),
             ('p', 'El SKRO de Neptronic está diseñado para funcionar a la perfección con un declorador y un descalcificador de agua, maximizando así el rendimiento y la durabilidad de la membrana. Todos los componentes están disponibles directamente en Neptronic y, opcionalmente, pueden montarse sobre una plataforma para facilitar su instalación.'),
             ('img', 'skro-sistema', 'Sistema completo: declorador, descalcificador y SKRO'),
         ],
         docs=[('Archivo25', 'Manual IOM')]),
    dict(slug='skv', code='SKV', title='SKV', sub='Humidificador Evaporativo',
         lead='Humidificación evaporativa en ducto con enfriamiento adicional de hasta 12 °C.',
         blocks=[
             ('h', 'Descripción general'),
             ('p', 'En un humidificador evaporativo, el agua se suministra a la parte superior del módulo evaporativo y fluye por el medio húmedo (como una cascada). El aire caliente y seco pasa a través del medio húmedo, evapora el agua y, por lo tanto, aumenta el nivel de humedad. El SKV también ofrece hasta 12 °C (21,5 °F) de enfriamiento gracias a la transferencia de energía durante la evaporación del agua.'),
             ('imgs', [('skv-descripcion', 'Humidificador evaporativo SKV'), ('skv-componentes', 'Componentes del SKV')]),
         ],
         docs=[('Archivo20', 'Manual IOM'), ('Archivo21', 'Guía BACnet')]),
    dict(slug='skd', code='SKD', title='SKD', sub='Vapor directo',
         lead='Humidificador de inyección directa de vapor con distribución Multi-Steam™.',
         blocks=[
             ('h', 'Descripción general'),
             ('p', 'SKD: humidificador de inyección directa de vapor.'),
             ('ul', ['Distribución Multi-Steam™',
                     'SKD - vapor directo',
                     'Diseño personalizado para satisfacer sus necesidades',
                     'Controlador electrónico de vapor único (SKDESC)',
                     'Tecnología HD disponible (patente en trámite)',
                     'Sistema de retorno de condensado presurizado (PCR) disponible (patente en trámite)']),
             ('img', 'skd-sistemas', 'Sistemas Multi-Steam™ SD y Jacketed'),
         ],
         docs=[('Archivo26', 'Manual IOM Multi-Steam'), ('Archivo27', 'Manual IOM Jacketed')]),
    dict(slug='skr', code='SKR', title='SKR', sub='Residencial',
         lead='Humidificador para aplicaciones residenciales.',
         blocks=[('p', 'Información técnica próximamente. Escríbenos y un ingeniero te comparte la ficha y la selección adecuada para tu proyecto.')],
         docs=[]),
]

MINIPAC_HOW = [
    ('Aire de proceso', 'El aire húmedo del espacio entra por la rejilla, pasa por el filtro y cruza el rotor desecante. El gel de sílice del rotor adsorbe la humedad y el ventilador de proceso entrega aire seco.'),
    ('Rotor desecante', 'El rotor gira despacio: cada sector pasa primero por el flujo de proceso, donde se carga de humedad, y luego por el sector de reactivación, donde se regenera.'),
    ('Aire de reactivación', 'Un segundo flujo de aire se calienta con el calentador de reactivación, atraviesa el sector rojo del rotor, se lleva la humedad atrapada y sale al exterior.'),
]

DESHUMIDIFICADORES = [
    dict(slug='minipac', code='MiniPAC®', title='MiniPAC®', sub='Compacto MP', card='minipac-100',
         lead='El deshumidificador desecante compacto de Bry-Air para un control confiable de la humedad.',
         hero_img='minipac-100',
         blocks=[
             ('h', 'Deshumidificador compacto MP'),
             ('p', 'El deshumidificador Bry-Air MiniPAC® es la solución de deshumidificación ideal para instalaciones que requieren un control confiable de la humedad o resistencia al moho. MiniPAC puede instalarse como un dispositivo independiente o conectarse a cualquier sistema de aire acondicionado central para mejorar la capacidad de deshumidificación del sistema. Este es un dispositivo pequeño pero poderoso que puede soportar humedad hasta 10,000 pies cuadrados* y es ideal para una variedad de aplicaciones.'),
             ('how', MINIPAC_HOW),
             ('img', 'minipac-flujo-rotor', 'Diagrama de flujo de aire del rotor desecante MiniPAC®'),
             ('h', 'Modelos y datos técnicos'),
             ('img', 'minipac-modelos', 'Modelos MP-100 a MP-2700: caudales, presión estática, voltaje y peso'),
             ('img', 'minipac-175', 'MiniPAC® 175'),
         ],
         docs=[('Archivo35', 'Folleto técnico MP')], see3d=True),
    dict(slug='fli', code='FLI', title='FLI', sub='Manejo de aire', card='fli',
         lead='Para necesidades completas de manejo de aire y control ambiental (desde 2,500 CMH hasta 25,000 CMH).',
         blocks=[
             ('h', 'Deshumidificador FLI'),
             ('p', 'Para necesidades completas de manejo de aire y control ambiental (desde 2,500 CMH hasta 25,000 CMH).'),
             ('ul', ['Rango: 2500 CMH a 25000 CMH (estándar) y superior según las necesidades del proyecto/cliente.',
                     'Opción con preenfriamiento, postenfriamiento o calefacción.',
                     'Opción con reactivación de vapor/electricidad/gas natural.',
                     'Controles basados en PLC y compatibilidad con BMS (BACnet/Ethernet/Modbus/Profinet opcional).',
                     'Puede equiparse con filtros de alta eficiencia (EU4, EU7, EU9 y HEPA).',
                     'Construcción de armazón de acero inoxidable y chapa pre/recubierta en polvo.',
                     'Construcción de doble pared con aislamiento de lana de roca/fibra de vidrio.',
                     'Disponible en todos los voltajes (220, 460/trifásico/60 Hz).',
                     'Plazo de entrega compatible: 8-9 semanas, franco fábrica en India.']),
             ('img', 'fli-configuraciones', 'Configuraciones del FLI con preenfriamiento, postenfriamiento y bypass'),
         ],
         docs=[('Archivo36', 'Folleto técnico FLI'), ('Archivo37', 'Especificación técnica FLI')]),
]

CALEFACTORES = dict(
    slug='calefactores', code='Calefactores', title='Calefactores eléctricos', sub='Calefactores eléctricos para ducto',
    lead='Calefactores eléctricos Neptronic para ducto: bobina abierta y elemento tubular, con controlador HEC integrado.',
    blocks=[
        ('img', 'calefactores-linea', 'Línea de calefactores eléctricos Neptronic'),
        ('split', 'calefactor-bobina-abierta', 'Calefactor de bobina abierta', [
            ('ul', ['Compatible con la mayoría de los sistemas de climatización (HVAC) por conductos estándar',
                    'Capacidades de calefacción de 0,5 a 1000 kW (también disponibles para cargas mayores)',
                    'Hasta 40 kW por pie cuadrado',
                    'Controlador HEC integrado',
                    'Sensores electrónicos de flujo de aire (EAS) patentados']),
            ('h3', 'Opciones de elementos de bobina abierta'),
            ('ul', ['NiCr60 grado C (60 % níquel y 16 % cromo)', 'NiCr80 grado A (80 % níquel y 20 % cromo)']),
        ]),
        ('split', 'calefactor-tubular', 'Calefactor de elemento tubular', [
            ('ul', ['Hasta 13 kW por pie cuadrado (tubular)',
                    'Hasta 15 kW por pie cuadrado (tubular aleteado)',
                    'Elementos calefactores sin contacto directo con el aire',
                    'Elemento en forma de U o W',
                    'Controlador HEC integrado']),
            ('h3', 'Elementos tubulares'),
            ('ul', ['Incoloy 840 (aleación de níquel)', 'Acero inoxidable 316L (opcional)']),
            ('h3', 'Elementos tubulares aleteados'),
            ('ul', ['Tubos de acero con aletas de acero', 'Tubos de acero inoxidable 316L con aletas de acero inoxidable 304 (opcional)']),
        ]),
        ('h', 'Aplicaciones'),
        ('img', 'calefactores-aplicaciones', 'Calefactor para aire exterior/zona y aplicaciones OEM'),
    ],
    docs=[('Archivo28', 'Guía de ingeniería'), ('Archivo29', 'Opciones de nomenclatura'), ('Archivo30', 'Instrucciones de instalación'),
          ('Archivo31', 'Instrucciones de instalación para calefactores con protocolo de comunicación'),
          ('Archivo32', 'Guía BACnet'), ('Archivo33', 'Guía Modbus'), ('Archivo34', 'Controlador HEC')])

CATEGORIES = {
    'humidificadores': dict(name='Humidificadores', one='Humidificador', brand='Neptronic', logo='assets/productos/neptronic.svg',
                            catalog='assets/catalogos/neptronic.pdf', icon='fa-droplet', big='HUMIDIFICADORES',
                            eyebrow='Humidificación · Neptronic',
                            lead='Vapor eléctrico, a gas y vapor a vapor; sistemas adiabáticos de alta presión y evaporativos; y tratamiento de agua por ósmosis inversa.',
                            items=HUMIDIFICADORES),
    'deshumidificadores': dict(name='Deshumidificadores', one='Deshumidificador', brand='Bry-Air', logo='assets/logos/bry-air.png',
                               catalog='assets/catalogos/bry-air.pdf', icon='fa-wind', big='DESHUMIDIFICADORES',
                               eyebrow='Control de humedad · Bry-Air',
                               lead='Deshumidificadores desecantes por rueda: desde el compacto MiniPAC® hasta unidades FLI para manejo completo de aire.',
                               banner=('bry-air-linea', 'Deshumidificadores por rueda desecante Bry-Air'),
                               items=DESHUMIDIFICADORES),
    'calefactores': dict(name='Calefactores', one='Calefactor', brand='Neptronic', logo='assets/productos/neptronic.svg',
                         catalog='assets/catalogos/neptronic.pdf', icon='fa-fire-flame-curved', big='CALEFACTORES',
                         eyebrow='Calefacción eléctrica · Neptronic', items=[]),
}
NAV_CATS = [('humidificadores', 'Humidificadores', 'fa-droplet'), ('deshumidificadores', 'Deshumidificadores', 'fa-wind'),
            ('calefactores', 'Calefactores', 'fa-fire-flame-curved')]


# ─────────────────────────── PLANTILLA ───────────────────────────
def load_template():
    s = open(os.path.join(ROOT, 'catalogos.html'), encoding='utf-8').read()
    head = s[:s.index('</head>')]
    head = head.replace('<link rel="stylesheet" href="assets/css/catalogos.css">\n', '')
    head = head.replace('<link rel="stylesheet" href="assets/css/ajustes.css">',
                        '<link rel="stylesheet" href="assets/css/ajustes.css">\n  <link rel="stylesheet" href="assets/css/productos.css">')
    head = head.replace('<meta charset="UTF-8">', '<meta charset="UTF-8">\n  <base href="/">', 1)
    head = re.sub(r'<title>.*?</title>', '<title>{{TITLE}}</title>', head, flags=re.S)
    head = re.sub(r'<meta name="description"\s+content="[^"]*">', '<meta name="description" content="{{DESC}}">\n  {{META}}', head, flags=re.S)
    b0 = s.index('<body>')
    nav = s[b0:s.index('</nav>', b0) + len('</nav>')]
    nav = nav.replace('class="n-link active"', 'class="n-link"')
    foot = s[s.index('<!-- FOOTER -->'):s.index('</footer>') + len('</footer>')]
    foot = foot.replace('<li><a href="#"><i class="fa-solid fa-map-pin">', '<li><a href="/contacto#sucursales"><i class="fa-solid fa-map-pin">')
    foot = foot.replace('<li><a href="#">', '<li><a href="/contacto">')
    js0 = s.index('<script>\n    let fontScale')
    js = s[js0:s.index('// ── HERO PARTICLE CANVAS ──', js0)].rstrip() + '\n  </script>\n'
    tail = s[s.index('<script src="assets/js/site.js"></script>'):]
    return head, nav, foot, js, tail


def wa(msg):
    return 'https://wa.me/%s?text=%s' % (WA, urllib.parse.quote(msg))


def doc_path(cat, slug, archivo, label):
    name = re.sub(r'[^a-z0-9]+', '-', (slug + ' ' + label).lower().translate(str.maketrans('áéíóúñü', 'aeiounu'))).strip('-')
    return DOC + name + '.pdf'


def size_of(path):
    try:
        b = os.path.getsize(os.path.join(ROOT, path))
    except OSError:
        return ''
    return '%.1f MB' % (b / 1048576) if b >= 1048576 else '%d KB' % max(1, round(b / 1024))


def figure(img, cap, cls=''):
    path = IMG + img + '.webp'
    return ('<figure class="pd-fig %s"><a href="%s" class="pd-zoom" data-zoom aria-label="Ampliar imagen: %s">'
            '<img src="%s" alt="%s" loading="lazy" decoding="async"><span class="pd-zoom-ico" aria-hidden="true"><i class="fa-solid fa-up-right-and-down-left-from-center"></i></span></a>'
            '<figcaption>%s</figcaption></figure>') % (cls, path, e(cap), path, e(cap), e(cap))


def render_blocks(blocks):
    out = []
    for b in blocks:
        k = b[0]
        if k == 'h':
            out.append('<h2 class="pd-h">%s</h2>' % e(b[1]))
        elif k == 'h3':
            out.append('<h3 class="pd-h3">%s</h3>' % e(b[1]))
        elif k == 'p':
            out.append('<p class="pd-p">%s</p>' % e(b[1]))
        elif k == 'ul':
            out.append('<ul class="pd-list">%s</ul>' % ''.join('<li>%s</li>' % e(x) for x in b[1]))
        elif k == 'img':
            out.append(figure(b[1], b[2]))
        elif k == 'imgs':
            out.append('<div class="pd-gallery">%s</div>' % ''.join(figure(i, c) for i, c in b[1]))
        elif k == 'pair':
            out.append('<div class="pd-pair">%s</div>' % ''.join(
                '<article class="pd-pair-card">%s<h3>%s</h3><p>%s</p></article>' % (figure(i, t, 'is-tall'), e(t), e(d)) for i, t, d in b[1]))
        elif k == 'split':
            out.append('<section class="pd-split"><div class="pd-split-media">%s</div><div class="pd-split-body"><h2 class="pd-h">%s</h2>%s</div></section>'
                       % (figure(b[1], b[2]), e(b[2]), render_blocks(b[3])))
        elif k == 'how':
            out.append('<div class="pd-how">%s</div>' % ''.join(
                '<div class="pd-how-step"><b>%02d</b><h3>%s</h3><p>%s</p></div>' % (i + 1, e(t), e(d)) for i, (t, d) in enumerate(b[1])))
    return '\n'.join(out)


def cat_tabs(active):
    return '<nav class="pd-tabs" aria-label="Líneas de producto">%s</nav>' % ''.join(
        '<a href="/%s"%s><i class="fa-solid %s" aria-hidden="true"></i>%s</a>' % (
            k, ' aria-current="page" class="on"' if k == active else '', ic, n) for k, n, ic in NAV_CATS)


def hero(cat, title_html, sub, eyebrow, crumbs, buttons, big, height=420):
    crumb = '<ol class="pd-crumbs">%s</ol>' % ''.join(
        ('<li><a href="%s">%s</a></li>' % (u, e(t))) if u else ('<li aria-current="page">%s</li>' % e(t)) for t, u in crumbs)
    return '''  <section class="hx-hero pd-hero" aria-labelledby="hx-h">
    <div class="hx-stage" style="--hx-big:%s;--hx-h:%dpx">
      <div class="hx-bg" aria-hidden="true">
        <div class="hx-tone"></div><div class="hx-lines"></div>
        <div class="hx-big">%s</div>
      </div>
      <div class="hx-content">
        <nav aria-label="Ruta de navegación">%s</nav>
        <span class="hx-eyebrow"><i class="fa-solid %s" aria-hidden="true"></i>%s</span>
        <h1 id="hx-h" class="hx-h1">%s</h1>
        <p class="hx-sub">%s</p>
        <div class="hx-row">%s</div>
      </div>
    </div>
  </section>
''' % ('%.2fvw' % min(16.5, 150 / max(6, len(big))), height, e(big), crumb, cat['icon'], e(eyebrow), title_html, e(sub), buttons)


def page(tpl, title, desc, url, body, image=None):
    head, nav, foot, js, tail = tpl
    meta = ('<link rel="canonical" href="%s">\n  <meta property="og:type" content="website">\n  <meta property="og:title" content="%s">\n'
            '  <meta property="og:description" content="%s">\n  <meta property="og:url" content="%s">') % (SITE + url, e(title), e(desc), SITE + url)
    if image:
        meta += '\n  <meta property="og:image" content="%s/%s">' % (SITE, image)
    h = head.replace('{{TITLE}}', e(title)).replace('{{DESC}}', e(desc)).replace('{{META}}', meta)
    return (h + '</head>\n\n' + nav + '\n\n' + body + '\n\n  ' + foot + '\n  ' + js +
            '  <script src="assets/js/productos.js"></script>\n  ' + tail)


def docs_html(cat, it):
    if not it['docs']:
        return ''
    cards = []
    for archivo, label in it['docs']:
        p = doc_path(cat, it['slug'], archivo, label)
        cards.append('<a class="pd-doc" href="%s" target="_blank" rel="noopener"><span class="pd-doc-ico" aria-hidden="true"><i class="fa-solid fa-file-pdf"></i></span>'
                     '<span class="pd-doc-txt"><b>%s</b><small>PDF · %s</small></span><i class="fa-solid fa-arrow-down pd-doc-go" aria-hidden="true"></i></a>'
                     % (p, e(label), size_of(p)))
    return '<section class="pd-sec" aria-labelledby="docs-h"><h2 id="docs-h" class="pd-h"><i class="fa-solid fa-folder-open" aria-hidden="true"></i>Documentos</h2><div class="pd-docs">%s</div></section>' % ''.join(cards)


def videos_html(it):
    v = it.get('videos')
    if not v:
        return ''
    return ('<section class="pd-sec" aria-labelledby="vid-h"><h2 id="vid-h" class="pd-h"><i class="fa-brands fa-youtube" aria-hidden="true"></i>Videos</h2><div class="pd-videos">%s</div>'
            '<p class="pd-note">Los videos están en nuestro canal de YouTube <a href="%s" target="_blank" rel="noopener">@Haftenoficial</a>.</p></section>') % (''.join(
                '<a class="pd-video" href="%s" target="_blank" rel="noopener"><span class="pd-play" aria-hidden="true"><i class="fa-solid fa-play"></i></span><b>%s</b><small>%s %s</small></a>'
                % (YT, e(t), e(it['code']), '· Neptronic') for t in v), YT)


def cta(name):
    return '''<section class="pd-cta" aria-label="Asesoría">
        <div><h2>¿Necesitas ayuda para seleccionar tu %s?</h2><p>Un ingeniero de Haften revisa tu aplicación, calcula la capacidad y te envía la cotización.</p></div>
        <div class="pd-cta-row"><a class="pd-btn is-wa" href="%s" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i>Cotizar por WhatsApp</a><a class="pd-btn is-ghost" href="/contacto"><i class="fa-solid fa-envelope" aria-hidden="true"></i>Formulario de contacto</a></div>
      </section>''' % (e(name.lower()), wa('Hola Haften, necesito asesoría para seleccionar un %s.' % name.lower()))


def card(cat, it):
    img = IMG + it.get('card', it['slug']) + '.webp'
    return ('<a class="pd-card" href="/%s/%s"><span class="pd-card-img"><img src="%s" alt="%s %s" loading="lazy" decoding="async"></span>'
            '<span class="pd-card-txt"><b>%s</b><small>%s</small></span><span class="pd-card-go">Ver ficha <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span></a>') % (
        cat, it['slug'], img, e(it['code']), e(it['sub']), e(it['code']), e(it['sub']))


def build_category(tpl, key):
    c = CATEGORIES[key]
    btns = ('<a href="%s" class="hx-btn hx-btn-ac" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i>Cotizar</a>'
            '<a href="%s" class="hx-btn hx-btn-ghost" target="_blank" rel="noopener"><i class="fa-solid fa-file-pdf" aria-hidden="true"></i>Catálogo %s</a>') % (
        wa('Hola Haften, quiero cotizar %s.' % c['name'].lower()), c['catalog'], e(c['brand']))
    body = hero(c, e(c['name']), c['lead'], c['eyebrow'], [('Inicio', '/'), (c['name'], None)], btns, c['big'])
    banner = ''
    if c.get('banner'):
        banner = '<div class="pd-banner">%s</div>' % figure(*c['banner'])
    body += '''  <main class="pd-main" id="main">
    <div class="pd-wrap">
      %s
      <div class="pd-brandbar"><img src="%s" alt="%s"><span>Distribuidor autorizado en México · %d modelos</span></div>
      <div class="pd-grid">%s</div>
      %s
      %s
    </div>
  </main>''' % (cat_tabs(key), c['logo'], e(c['brand']), len(c['items']), ''.join(card(key, it) for it in c['items']), banner, cta(c['one']))
    desc = '%s %s en Haften: %s' % (c['name'], c['brand'], c['lead'])
    return page(tpl, '%s %s — Haften' % (c['name'], c['brand']), desc, '/' + key, body)


def build_product(tpl, key, it, standalone=False):
    c = CATEGORIES[key]
    url = '/' + key if standalone else '/%s/%s' % (key, it['slug'])
    crumbs = [('Inicio', '/'), (c['name'], None)] if standalone else [('Inicio', '/'), (c['name'], '/' + key), (it['code'], None)]
    first_doc = it['docs'][0] if it['docs'] else None
    btns = '<a href="%s" class="hx-btn hx-btn-ac" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i>Cotizar %s</a>' % (
        wa('Hola Haften, quiero cotizar el %s %s %s.' % (c['one'].lower(), c['brand'], it['code'])), e(it['code'] if not standalone else ''))
    if first_doc:
        btns += '<a href="%s" class="hx-btn hx-btn-ghost" target="_blank" rel="noopener"><i class="fa-solid fa-file-pdf" aria-hidden="true"></i>%s</a>' % (
            doc_path(key, it['slug'], *first_doc), e(first_doc[1]))
    if it.get('see3d'):
        btns += '<a href="/#por-dentro" class="hx-btn hx-btn-ghost"><i class="fa-solid fa-cube" aria-hidden="true"></i>Ver en 3D</a>'
    title_html = '%s <span>%s</span>' % (e(it['title']), e(it['sub'])) if not standalone else '%s <span>%s</span>' % ('Calefactores', 'eléctricos')
    body = hero(c, title_html, it['lead'], c['eyebrow'], crumbs, btns, it['code'].replace('®', '') if not standalone else c['big'], 380)
    back = '' if standalone else '<a class="pd-back" href="/%s"><i class="fa-solid fa-circle-arrow-left" aria-hidden="true"></i>%s</a>' % (key, e(c['name']))
    intro = ''
    if not standalone:
        img = IMG + it.get('hero_img', it.get('card', it['slug'])) + '.webp'
        intro = '''<section class="pd-intro">
        <div class="pd-intro-media"><img src="%s" alt="%s %s %s" fetchpriority="high"></div>
        <div class="pd-intro-body">
          <img class="pd-intro-logo" src="%s" alt="%s">
          <h2 class="pd-model">%s</h2>
          <p class="pd-model-sub">%s %s</p>
          <p class="pd-p">%s</p>
          <ul class="pd-chips"><li><i class="fa-solid fa-shield-halved" aria-hidden="true"></i>Distribuidor autorizado</li><li><i class="fa-solid fa-screwdriver-wrench" aria-hidden="true"></i>Soporte técnico en México</li>%s</ul>
        </div>
      </section>''' % (img, e(c['one']), e(c['brand']), e(it['code']), c['logo'], e(c['brand']), e(it['title']), e(c['one']), e(it['sub'][0].lower() + it['sub'][1:]), e(it['lead']),
                     '<li><i class="fa-solid fa-file-pdf" aria-hidden="true"></i>%d documentos</li>' % len(it['docs']) if it['docs'] else '')
    others = ''
    if not standalone:
        sib = [x for x in c['items'] if x['slug'] != it['slug']]
        others = '<section class="pd-sec" aria-labelledby="otros-h"><h2 id="otros-h" class="pd-h"><i class="fa-solid fa-layer-group" aria-hidden="true"></i>Otros %s</h2><div class="pd-grid is-mini">%s</div></section>' % (
            e(c['name'].lower()), ''.join(card(key, x) for x in sib))
    body += '''  <main class="pd-main" id="main">
    <div class="pd-wrap">
      %s
      %s
      %s
      <article class="pd-body">
        %s
      </article>
      %s
      %s
      %s
      %s
    </div>
  </main>''' % (cat_tabs(key), back, intro, render_blocks(it['blocks']), docs_html(key, it), videos_html(it), others, cta(c['one']))
    name = c['name'] if standalone else '%s %s %s' % (c['one'], c['brand'], it['code'])
    desc = '%s — %s' % (name, it['lead'])
    og = IMG + it.get('hero_img', it.get('card', it['slug'])) + '.webp' if not standalone else IMG + 'calefactores-linea.webp'
    return page(tpl, '%s — Haften' % (name if standalone else '%s · %s' % (name, it['sub'])), desc, url, body, og)


def main():
    tpl = load_template()
    written = []

    def w(path, txt):
        full = os.path.join(ROOT, path)
        os.makedirs(os.path.dirname(full), exist_ok=True)
        open(full, 'w', encoding='utf-8').write(txt)
        written.append(path)

    for key in ('humidificadores', 'deshumidificadores'):
        w(key + '.html', build_category(tpl, key))
        for it in CATEGORIES[key]['items']:
            w('%s/%s.html' % (key, it['slug']), build_product(tpl, key, it))
    w('calefactores.html', build_product(tpl, 'calefactores', CALEFACTORES, standalone=True))

    # comprueba que todos los documentos e imágenes existan
    missing = []
    for path in written:
        s = open(os.path.join(ROOT, path), encoding='utf-8').read()
        for ref in re.findall(r'(?:src|href)="(assets/[^"]+)"', s):
            if not os.path.exists(os.path.join(ROOT, ref)):
                missing.append((path, ref))
    for m in sorted(set(missing)):
        print('FALTA', *m)
    print('%d páginas generadas' % len(written))


def doc_map():
    """(archivo del sitio anterior, ruta nueva) para copiar PDFs y crear redirecciones."""
    out = []
    for key in ('humidificadores', 'deshumidificadores'):
        for it in CATEGORIES[key]['items']:
            out += [(a, doc_path(key, it['slug'], a, l)) for a, l in it['docs']]
    out += [(a, doc_path('calefactores', 'calefactores', a, l)) for a, l in CALEFACTORES['docs']]
    return out


if __name__ == '__main__':
    import sys
    if len(sys.argv) > 1 and sys.argv[1] == 'docs':
        for a, p in doc_map():
            print(a, p)
    else:
        main()
