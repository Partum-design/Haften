# Prompt para Muse: recopilar los documentos técnicos de cada marca

Copia todo lo que está dentro del bloque y pégalo en Muse. Si una marca es muy
grande (Belimo, Johnson Controls, Dwyer Omega, Vaisala), pídele **una marca por
conversación**. Cuando entregue el CSV, impórtalo con:

```bash
python3 tools/bibliotecas.py importar <id-de-marca> <archivo.csv>
```

---

```text
Eres un asistente de investigación. Necesito un inventario COMPLETO de los
documentos técnicos públicos en PDF de los fabricantes que distribuye Haften
(distribuidor HVAC/BMS en México). NO descargues ni subas los PDF: solo necesito
el enlace directo de cada uno, tal como lo publica el fabricante, para mostrarlo
en nuestra web (ver en otra pestaña o descargar).

MARCA A TRABAJAR AHORA: <ESCRIBE AQUÍ UNA MARCA DE LA TABLA, p. ej. belimo>

| id                     | Marca                  | Dónde empezar (verifícalo; puede haber cambiado)                 |
|------------------------|------------------------|-----------------------------------------------------------------|
| air-monitor            | Air Monitor            | airmonitor.com (Literature / Downloads)                          |
| badger-meter           | Badger Meter           | badgermeter.com (Literature / Resources)                         |
| belimo                 | Belimo                 | belimo.com → Download Center (filtrar idiomas en-US y es-MX)     |
| bry-air                | Bry-Air                | bryair.com (Downloads / Brochures)                               |
| contemporary-controls  | Contemporary Controls  | ccontrols.com (cada producto → Documentation)                    |
| control-techniques     | Control Techniques     | controltechniques.com (Downloads / Manuals)                      |
| cool-automation        | CoolAutomation         | coolautomation.com (Support / Downloads)                         |
| delta                  | Delta Electronics      | deltaww.com (Download Center: Industrial Automation / Drives)    |
| dwyer-omega            | Dwyer Omega            | dwyeromega.com (página de cada producto → Documents)             |
| flowcon                | FlowCon International  | flowcon.com (Downloads / Documentation)                          |
| gpi                    | GPI (Great Plains)     | gpi.net (Manuals / Literature)                                   |
| greystone              | Greystone Energy       | greystoneenergy.com (Products → Datasheets / Installation)       |
| intesis                | Intesis (HMS Networks) | intesis.com y hms-networks.com (Support → Documents)             |
| johnson-controls       | Johnson Controls       | docs.johnsoncontrols.com y johnsoncontrols.com (Literature)      |
| loytec                 | LOYTEC                 | loytec.com (Support → Downloads → Datasheets/Manuals)            |
| meitav-tec             | Meitav-Tec             | meitavtec.com (Products → Downloads)                             |
| neptronic              | Neptronic              | neptronic.com (cada producto → Documents)                        |
| onicon                 | ONICON                 | onicon.com (Products → Downloads / Literature)                   |
| particles-plus         | Particles Plus         | particlesplus.com (Resources / Downloads)                        |
| senva                  | Senva                  | senvainc.com (cada producto → Documents)                         |
| vaisala                | Vaisala                | vaisala.com y docs.vaisala.com (Datasheets / User guides)        |

QUÉ INCLUIR (todo lo técnico y público):
- Fichas técnicas / datasheets, submittals, manuales (IOM, usuario, instalación),
  instrucciones de instalación, diagramas de cableado, guías de especificación,
  guías de aplicación, catálogos, folletos, certificados/declaraciones, notas técnicas.
- Idiomas: español e inglés (prioriza es-MX / es y en-US / en). Si un documento
  existe en ambos idiomas, incluye AMBOS como filas separadas.
- También productos descontinuados si su PDF sigue publicado.

QUÉ NO INCLUIR:
- Documentos que piden registro, usuario o contraseña.
- Páginas HTML, visores en línea o enlaces a ZIP/software (solo PDF).
- Documentos corporativos (proveedores, compras, informes financieros, prensa).
- Enlaces de sitios de terceros (distribuidores, alldatasheet, scribd, etc.).
  Solo el dominio oficial del fabricante o su CDN oficial.

REGLAS DEL ENLACE (muy importante):
- La URL debe abrir el PDF DIRECTAMENTE (termina en .pdf o responde con un PDF),
  no una página intermedia. Si el sitio usa un visor, busca el enlace de
  "Download PDF" real.
- Comprueba que cada enlace funcione. Si no puedes comprobarlo, NO lo inventes:
  nunca construyas URLs "por patrón". Solo enlaces que hayas visto publicados.
- Sin duplicados (misma URL una sola vez).

CÓMO RECORRERLO:
1. Entra al centro de descargas o biblioteca de documentos de la marca y usa
   sus filtros (tipo de documento, idioma) y su paginación hasta el final.
2. Si no hay centro de descargas, recorre el catálogo de productos familia por
   familia y toma los PDF de la pestaña de documentos de cada producto.
3. Revisa también el sitemap (sitemap.xml) del fabricante en busca de PDF.
4. Lleva la cuenta: al terminar dime cuántas páginas/familias recorriste y
   cuántos documentos encontraste, y si algo quedó pendiente (por bloqueo,
   paginación rota, etc.) dilo claramente para continuar en otra sesión.

FORMATO DE ENTREGA: un archivo CSV en UTF-8, separado por comas, con esta fila
de encabezado exacta y una fila por documento:

marca,titulo,url,tipo,idioma,modelo

- marca: el id de la tabla (p. ej. belimo)
- titulo: el título del documento tal como lo muestra el fabricante
  (p. ej. "LMB24-MFT Technical data sheet" o "Ficha técnica AMX24-MFT95")
- url: enlace directo al PDF (completo, con https://)
- tipo: UNA de estas palabras exactamente:
  ficha | ensamble | submittal | instalacion | manual | diagrama |
  especificacion | catalogo | folleto | certificado | guia | apoyo | documento
- idioma: es-mx, es, en-us, en, fr, … (vacío si no se sabe)
- modelo: los códigos de modelo o serie que cubre, separados por espacio
  (p. ej. "LMB24-MFT LMB24-3"); vacío si es un documento general

Pon entre comillas dobles cualquier campo que tenga comas. Ejemplo:

marca,titulo,url,tipo,idioma,modelo
belimo,"Butterfly Valve Vic Submittal",https://www.belimo.com/mam/general-documents/submittals/butterfly_valve_vic_submittal.pdf,submittal,en-us,
belimo,"LMB24-MFT Technical data sheet",https://www.belimo.com/mam/general-documents/datasheets/en-us/belimo_LMB24-MFT_datasheet_en-us.pdf,ficha,en-us,LMB24-MFT
belimo,"Ficha técnica AMX24-MFT95",https://www.belimo.com/mam/general-documents/datasheets/es-mx/belimo_AMX24-MFT95_datasheet_es-mx.pdf,ficha,es-mx,AMX24-MFT95

Si el inventario es muy grande para una sola respuesta, entrégalo en varias
partes numeradas (parte 1, parte 2, …), todas con el mismo encabezado, y dime
cuál es la última.
```

---

## Después de recibir el CSV

```bash
# primera parte de una marca (reemplaza lo que hubiera)
python3 tools/bibliotecas.py importar belimo belimo-parte1.csv

# partes siguientes (se suman, sin duplicados)
python3 tools/bibliotecas.py importar belimo belimo-parte2.csv --sumar

# revisar una muestra de enlaces y ver el resumen
python3 tools/bibliotecas.py revisar belimo --muestra 200
python3 tools/bibliotecas.py estado
```

La marca aparece sola en /catalogos ("Biblioteca técnica <Marca>") y en el
buscador del sitio en cuanto su archivo existe en `assets/data/docs/`.
