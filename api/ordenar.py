"""IA opcional para «📥 Importar»: ordena títulos, secciones y textos de las láminas.
POST /api/ordenar  {laminas: [{i, titulo, textos: [..]}]}  ->  {laminas: [{i, titulo, seccion, textos: [..]}]}
Solo recibe TEXTO (nunca el archivo ni las fotos). Usa Claude Haiku 5.5 (muy barato: menos de 1 centavo de dólar
por presentación). Se activa poniendo la variable ANTHROPIC_API_KEY en Vercel (Settings → Environment Variables).
Sin la variable responde 501 y el importador sigue sin IA."""
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlparse
import json, os, re, urllib.request

MODELO = os.environ.get("DIAPO_IA_MODELO", "claude-haiku-5-5")
MAX_ENTRADA = 60000  # caracteres: una presentación grande cabe de sobra
PERMITIDOS = re.compile(r"^(localhost|127\.0\.0\.1|diapositivas-seguridad[a-z0-9-]*\.vercel\.app)$")

INSTRUCCIONES = """Eres el editor de las presentaciones de seguridad minera de la U.M. Pallancata – Selene (Hochschild).
Recibes las láminas de una presentación ya extraídas como JSON. Para cada lámina devuelve:
- "titulo": título corto y claro (máx. 60 caracteres), en español, sin punto final.
- "seccion": una o dos palabras para el rótulo de sección (ej. "Indicadores", "Eventos", "Campaña").
- "textos": la misma cantidad de textos que recibiste y en el mismo orden, corregidos y más claros.
  Si un texto es una lista, sepárala con saltos de línea. No inventes cifras, nombres ni fechas: consérvalos tal cual.
Responde SOLO con JSON válido: {"laminas":[{"i":0,"titulo":"...","seccion":"...","textos":["..."]}]}"""


class handler(BaseHTTPRequestHandler):
    def _send(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _origen_ok(self):
        ref = self.headers.get("Origin") or self.headers.get("Referer") or ""
        host = urlparse(ref).hostname or ""
        return bool(PERMITIDOS.match(host))

    def do_POST(self):
        clave = os.environ.get("ANTHROPIC_API_KEY")
        if not clave:
            return self._send(501, {"error": "IA no configurada"})
        if not self._origen_ok():
            return self._send(403, {"error": "origen no permitido"})
        try:
            n = int(self.headers.get("Content-Length") or 0)
            if n <= 0 or n > MAX_ENTRADA * 2:
                return self._send(413, {"error": "contenido muy grande"})
            datos = json.loads(self.rfile.read(n).decode("utf-8"))
            laminas = datos.get("laminas")
            if not isinstance(laminas, list) or not laminas or len(laminas) > 80:
                return self._send(400, {"error": "formato"})
            texto = json.dumps({"laminas": laminas}, ensure_ascii=False)[:MAX_ENTRADA]
        except Exception:
            return self._send(400, {"error": "formato"})
        pedido = {
            "model": MODELO,
            "max_tokens": 8000,
            "system": INSTRUCCIONES,
            "messages": [{"role": "user", "content": texto}],
        }
        req = urllib.request.Request(
            "https://api.anthropic.com/v1/messages",
            data=json.dumps(pedido).encode("utf-8"),
            headers={"x-api-key": clave, "anthropic-version": "2023-06-01", "content-type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=55) as r:
                resp = json.loads(r.read().decode("utf-8"))
            salida = "".join(b.get("text", "") for b in resp.get("content", []) if b.get("type") == "text")
            m = re.search(r"\{.*\}", salida, re.S)
            out = json.loads(m.group(0)) if m else {"laminas": []}
            if not isinstance(out.get("laminas"), list):
                out = {"laminas": []}
            return self._send(200, out)
        except Exception as e:  # la IA no respondió: el importador sigue sin ella
            return self._send(502, {"error": str(e)[:200]})
