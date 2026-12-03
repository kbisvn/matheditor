#!/usr/bin/env python3
"""Build a Word-like DOCX that embeds MathType OLE equations (Equation.DSMT4) — test fixture."""
import sys, zipfile, struct, zlib, os
bins = sys.argv[2:]; out = sys.argv[1]
def png(w=60, h=24):
    raw = b''.join(b'\x00' + b'\xff\xff\xff' * w for _ in range(h))
    def chunk(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw)) + chunk(b'IEND', b'')
NS = ('xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
      'xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"')
paras, rels = [], []
for i, b in enumerate(bins, 1):
    paras.append('<w:p><w:r><w:t xml:space="preserve">[%s] </w:t></w:r><w:r><w:object w:dxaOrig="1200" w:dyaOrig="480">'
                 '<v:shape id="_x0000_i%d" type="#_x0000_t75" style="width:60pt;height:24pt" o:ole=""><v:imagedata r:id="rImg%d" o:title=""/></v:shape>'
                 '<o:OLEObject Type="Embed" ProgID="Equation.DSMT4" ShapeID="_x0000_i%d" DrawAspect="Content" ObjectID="_17000%05d" r:id="rOle%d"/></w:object></w:r><w:r><w:t xml:space="preserve"> (sau)</w:t></w:r></w:p>'
                 % (os.path.basename(b), 1024 + i, i, 1024 + i, i, i))
    rels.append('<Relationship Id="rOle%d" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/oleObject" Target="embeddings/oleObject%d.bin"/>' % (i, i))
    rels.append('<Relationship Id="rImg%d" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image%d.png"/>' % (i, i))
doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document %s><w:body>%s<w:sectPr/></w:body></w:document>' % (NS, ''.join(paras))
z = zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED)
z.writestr('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
           '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
           '<Default Extension="bin" ContentType="application/vnd.openxmlformats-officedocument.oleObject"/><Default Extension="png" ContentType="image/png"/>'
           '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
z.writestr('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
z.writestr('word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">%s</Relationships>' % ''.join(rels))
z.writestr('word/document.xml', doc)
for i, b in enumerate(bins, 1):
    z.writestr('word/embeddings/oleObject%d.bin' % i, open(b, 'rb').read())
    z.writestr('word/media/image%d.png' % i, png())
z.close()
print('wrote', out, len(bins), 'equations')
