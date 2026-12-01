#!/usr/bin/env python3
"""
BlueDot · Servidor Local Wi-Fi + Generador QR sin dependencias externas.
Sirve la PWA en 0.0.0.0:8080, detecta la IP local de la PC y muestra un código QR
grande tanto en la terminal como en una ventana Tkinter limpia.
"""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import mimetypes
import os
import re
import socket
import sys
import threading

# ============================================================================
# Pure-Python ISO/IEC 18004 QR Code Encoder (Byte Mode, Error Correction M)
# ============================================================================

# GF(256) with primitive polynomial 0x11D
_GF_EXP = [0] * 512
_GF_LOG = [0] * 256
_val = 1
for _i in range(255):
    _GF_EXP[_i] = _val
    _GF_LOG[_val] = _i
    _val <<= 1
    if _val & 0x100:
        _val ^= 0x11D
for _i in range(255, 512):
    _GF_EXP[_i] = _GF_EXP[_i - 255]


def _gf_mul(a, b):
    if a == 0 or b == 0:
        return 0
    return _GF_EXP[_GF_LOG[a] + _GF_LOG[b]]


def _rs_generator(ec_count):
    g = [1]
    for i in range(ec_count):
        nxt = [0] * (len(g) + 1)
        factor = _GF_EXP[i]
        for j, coef in enumerate(g):
            nxt[j] ^= coef
            nxt[j + 1] ^= _gf_mul(coef, factor)
        g = nxt
    return g


def _rs_encode(data, ec_count):
    gen = _rs_generator(ec_count)
    buf = list(data) + [0] * ec_count
    for i in range(len(data)):
        coef = buf[i]
        if coef != 0:
            for j in range(1, len(gen)):
                buf[i + j] ^= _gf_mul(gen[j], coef)
    return buf[len(data):]


# Version specs for EC Level M:
# version: (total_data_cw, ec_cw_per_block, num_blocks, align_coords)
_QR_SPECS_M = {
    1: (16, 10, 1, []),
    2: (28, 16, 1, [6, 18]),
    3: (44, 26, 1, [6, 22]),
    4: (64, 18, 2, [6, 26]),
    5: (86, 24, 2, [6, 30]),
    6: (108, 16, 4, [6, 34]),
}


def _choose_version(byte_len):
    for ver, (data_cw, _, _, _) in _QR_SPECS_M.items():
        # Byte mode header: 4 bits mode + 8 bits length = 12 bits
        needed_bits = 12 + byte_len * 8
        if needed_bits <= data_cw * 8:
            return ver
    raise ValueError("URL demasiado larga para QR Version 1-6")


def _build_codewords(payload_bytes, version):
    total_data_cw, ec_per_block, num_blocks, _ = _QR_SPECS_M[version]
    bits = []

    def push_bits(val, count):
        for shift in range(count - 1, -1, -1):
            bits.append((val >> shift) & 1)

    push_bits(0b0100, 4)  # Byte mode
    push_bits(len(payload_bytes), 8)
    for b in payload_bytes:
        push_bits(b, 8)

    max_bits = total_data_cw * 8
    term = min(4, max_bits - len(bits))
    push_bits(0, term)
    while len(bits) % 8 != 0:
        bits.append(0)

    data_cw = []
    for i in range(0, len(bits), 8):
        byte = 0
        for j in range(8):
            byte = (byte << 1) | bits[i + j]
        data_cw.append(byte)

    pad_bytes = (0xEC, 0x11)
    idx = 0
    while len(data_cw) < total_data_cw:
        data_cw.append(pad_bytes[idx & 1])
        idx += 1

    # Split into equal-sized blocks (all V1..V6 Level M have equal block sizes)
    block_size = total_data_cw // num_blocks
    data_blocks = [
        data_cw[i * block_size:(i + 1) * block_size]
        for i in range(num_blocks)
    ]
    ec_blocks = [_rs_encode(blk, ec_per_block) for blk in data_blocks]

    interleaved = []
    for col in range(block_size):
        for blk in data_blocks:
            interleaved.append(blk[col])
    for col in range(ec_per_block):
        for blk in ec_blocks:
            interleaved.append(blk[col])
    return interleaved


def _place_finder(grid, reserved, r0, c0):
    size = len(grid)
    for dr in range(-1, 8):
        for dc in range(-1, 8):
            r, c = r0 + dr, c0 + dc
            if 0 <= r < size and 0 <= c < size:
                if 0 <= dr <= 6 and 0 <= dc <= 6:
                    dark = (
                        dr in (0, 6)
                        or dc in (0, 6)
                        or (2 <= dr <= 4 and 2 <= dc <= 4)
                    )
                    grid[r][c] = 1 if dark else 0
                else:
                    grid[r][c] = 0
                reserved[r][c] = True


def _place_alignment(grid, reserved, r0, c0):
    for dr in range(-2, 3):
        for dc in range(-2, 3):
            r, c = r0 + dr, c0 + dc
            dark = max(abs(dr), abs(dc)) != 1
            grid[r][c] = 1 if dark else 0
            reserved[r][c] = True


def _format_bits_m(mask_id):
    # EC Level M = 0b00
    data = (0b00 << 3) | mask_id
    rem = data << 10
    gen = 0b10100110111
    for shift in range(14, 9, -1):
        if (rem >> shift) & 1:
            rem ^= gen << (shift - 10)
    fmt = ((data << 10) | rem) ^ 0b101010000010010
    return fmt


def _apply_format_bits(grid, reserved, mask_id):
    size = len(grid)
    fmt = _format_bits_m(mask_id)
    for i in range(15):
        bit = (fmt >> (14 - i)) & 1
        # Top-left strip
        if i < 6:
            grid[8][i] = bit
            reserved[8][i] = True
        elif i == 6:
            grid[8][7] = bit
            reserved[8][7] = True
        elif i == 7:
            grid[8][8] = bit
            reserved[8][8] = True
        elif i == 8:
            grid[7][8] = bit
            reserved[7][8] = True
        else:
            grid[14 - i][8] = bit
            reserved[14 - i][8] = True

        # Bottom-left & Top-right strips
        if i < 7:
            grid[size - 1 - i][8] = bit
            reserved[size - 1 - i][8] = True
        else:
            grid[8][size - 15 + i] = bit
            reserved[8][size - 15 + i] = True


def _mask_cond(mask_id, r, c):
    if mask_id == 0:
        return (r + c) % 2 == 0
    if mask_id == 1:
        return r % 2 == 0
    if mask_id == 2:
        return c % 3 == 0
    if mask_id == 3:
        return (r + c) % 3 == 0
    if mask_id == 4:
        return (r // 2 + c // 3) % 2 == 0
    if mask_id == 5:
        return (r * c) % 2 + (r * c) % 3 == 0
    if mask_id == 6:
        return ((r * c) % 2 + (r * c) % 3) % 2 == 0
    return ((r + c) % 2 + (r * c) % 3) % 2 == 0


def _penalty_score(grid):
    n = len(grid)
    score = 0
    # 1. Consecutive same-color modules in rows & cols
    for r in range(n):
        run_c = 1
        for c in range(1, n):
            if grid[r][c] == grid[r][c - 1]:
                run_c += 1
            else:
                if run_c >= 5:
                    score += 3 + (run_c - 5)
                run_c = 1
        if run_c >= 5:
            score += 3 + (run_c - 5)
    for c in range(n):
        run_r = 1
        for r in range(1, n):
            if grid[r][c] == grid[r - 1][c]:
                run_r += 1
            else:
                if run_r >= 5:
                    score += 3 + (run_r - 5)
                run_r = 1
        if run_r >= 5:
            score += 3 + (run_r - 5)

    # 2. 2x2 blocks
    for r in range(n - 1):
        for c in range(n - 1):
            v = grid[r][c]
            if v == grid[r][c + 1] == grid[r + 1][c] == grid[r + 1][c + 1]:
                score += 3

    # 3. Finder-like patterns 1:1:3:1:1 with 4 light modules
    pat1 = (1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0)
    pat2 = (0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1)
    for r in range(n):
        row = grid[r]
        for c in range(n - 10):
            seg = tuple(row[c:c + 11])
            if seg == pat1 or seg == pat2:
                score += 40
    for c in range(n):
        for r in range(n - 10):
            seg = tuple(grid[r + k][c] for k in range(11))
            if seg == pat1 or seg == pat2:
                score += 40

    # 4. Dark/light balance
    dark = sum(sum(row) for row in grid)
    pct = (dark * 100) / (n * n)
    score += int(abs(pct - 50) // 5) * 10
    return score


def encode_qr(text):
    """Returns a 2D boolean/int matrix (1=dark, 0=light) including 2-module quiet zone? No, raw matrix; quiet zone added by renderers."""
    payload = text.encode("utf-8")
    version = _choose_version(len(payload))
    size = 17 + 4 * version
    _, _, _, align_coords = _QR_SPECS_M[version]

    grid = [[0] * size for _ in range(size)]
    reserved = [[False] * size for _ in range(size)]

    # Finder patterns
    _place_finder(grid, reserved, 0, 0)
    _place_finder(grid, reserved, 0, size - 7)
    _place_finder(grid, reserved, size - 7, 0)

    # Alignment patterns
    for r in align_coords:
        for c in align_coords:
            if not reserved[r][c]:
                _place_alignment(grid, reserved, r, c)

    # Timing patterns
    for i in range(8, size - 8):
        val = 1 if i % 2 == 0 else 0
        if not reserved[6][i]:
            grid[6][i] = val
            reserved[6][i] = True
        if not reserved[i][6]:
            grid[i][6] = val
            reserved[i][6] = True

    # Dark module
    grid[4 * version + 9][8] = 1
    reserved[4 * version + 9][8] = True

    # Reserve format info strips before placing data
    _apply_format_bits(grid, reserved, 0)

    # Place codewords in zigzag order
    codewords = _build_codewords(payload, version)
    bit_stream = []
    for cw in codewords:
        for shift in range(7, -1, -1):
            bit_stream.append((cw >> shift) & 1)

    bit_idx = 0
    upward = True
    c = size - 1
    while c > 0:
        if c == 6:
            c -= 1
        rows = range(size - 1, -1, -1) if upward else range(size)
        for r in rows:
            for dc in (0, -1):
                col = c + dc
                if not reserved[r][col]:
                    if bit_idx < len(bit_stream):
                        grid[r][col] = bit_stream[bit_idx]
                        bit_idx += 1
                    else:
                        grid[r][col] = 0
        upward = not upward
        c -= 2

    # Evaluate all 8 masks and pick lowest penalty
    best_grid = None
    best_score = 10**9
    for mask_id in range(8):
        cand = [row[:] for row in grid]
        for r in range(size):
            for c in range(size):
                if not reserved[r][c] and _mask_cond(mask_id, r, c):
                    cand[r][c] ^= 1
        _apply_format_bits(cand, reserved, mask_id)
        sc = _penalty_score(cand)
        if sc < best_score:
            best_score = sc
            best_grid = cand

    return best_grid


def render_qr_terminal(matrix, border=2):
    """Render compact crisp QR using Unicode half-blocks (black module on white background for reliable scanning)."""
    n = len(matrix)
    padded = []
    full_w = n + border * 2
    for _ in range(border):
        padded.append([0] * full_w)
    for row in matrix:
        padded.append([0] * border + row + [0] * border)
    for _ in range(border):
        padded.append([0] * full_w)

    lines = []
    h = len(padded)
    # Use white-on-black inversion: light module = '█' (white block on dark terminal), dark module = ' ' (dark terminal background)
    for r in range(0, h, 2):
        top = padded[r]
        bot = padded[r + 1] if r + 1 < h else [0] * full_w
        chars = []
        for c in range(full_w):
            t_light = top[c] == 0
            b_light = bot[c] == 0
            if t_light and b_light:
                chars.append("█")
            elif t_light and not b_light:
                chars.append("▀")
            elif not t_light and b_light:
                chars.append("▄")
            else:
                chars.append(" ")
        lines.append("".join(chars))
    return "\n".join(lines)


# ============================================================================
# LAN IP Detection & HTTP Server
# ============================================================================

def detect_lan_ip():
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        sock.settimeout(1.0)
        sock.connect(("8.8.8.8", 80))
        ip = sock.getsockname()[0]
        sock.close()
        if ip and not ip.startswith("127."):
            return ip
    except OSError:
        pass

    try:
        _, _, ips = socket.gethostbyname_ex(socket.gethostname())
        for ip in ips:
            if ip.startswith(("192.168.", "10.", "172.")):
                return ip
        for ip in ips:
            if not ip.startswith("127."):
                return ip
    except OSError:
        pass

    return "127.0.0.1"


class BlueDotHTTPHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".json": "application/manifest+json; charset=utf-8",
        ".webmanifest": "application/manifest+json; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".html": "text/html; charset=utf-8",
        ".svg": "image/svg+xml",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".mp4": "video/mp4",
        ".m4v": "video/mp4",
        ".mov": "video/quicktime",
        ".webm": "video/webm",
    }

    _range_remaining = None

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Accept-Ranges", "bytes")
        super().end_headers()

    def _parse_range_header(self, range_header, file_size):
        match = re.match(r"^\s*bytes=(\d*)-(\d*)\s*$", range_header or "")
        if not match:
            return None
        start_s, end_s = match.groups()
        if not start_s and not end_s:
            return None
        if file_size <= 0:
            return None

        if start_s == "":
            suffix_len = int(end_s)
            if suffix_len <= 0:
                return None
            start = max(0, file_size - suffix_len)
            end = file_size - 1
        else:
            start = int(start_s)
            end = int(end_s) if end_s else file_size - 1
            if start >= file_size:
                return None
            if end >= file_size:
                end = file_size - 1
            if end < start:
                return None
        return start, end

    def send_head(self):
        self._range_remaining = None
        range_header = self.headers.get("Range")
        if not range_header:
            return super().send_head()

        path = self.translate_path(self.path)
        if os.path.isdir(path) or not os.path.isfile(path):
            return super().send_head()

        try:
            f = open(path, "rb")
        except OSError:
            self.send_error(404, "File not found")
            return None

        try:
            fs = os.fstat(f.fileno())
            file_size = fs[6]
            parsed = self._parse_range_header(range_header, file_size)
            if parsed is None:
                f.close()
                self.send_response(416, "Range Not Satisfiable")
                self.send_header("Content-Range", f"bytes */{file_size}")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return None

            start, end = parsed
            length = end - start + 1
            ctype = self.guess_type(path)
            f.seek(start)
            self._range_remaining = length

            self.send_response(206, "Partial Content")
            self.send_header("Content-type", ctype)
            self.send_header("Content-Range", f"bytes {start}-{end}/{file_size}")
            self.send_header("Content-Length", str(length))
            self.send_header("Last-Modified", self.date_time_string(fs.st_mtime))
            self.end_headers()
            return f
        except Exception:
            f.close()
            raise

    def copyfile(self, source, outputfile):
        remaining = self._range_remaining
        self._range_remaining = None
        if remaining is None:
            try:
                super().copyfile(source, outputfile)
            except (BrokenPipeError, ConnectionAbortedError, ConnectionResetError):
                pass
            return

        buf_size = 64 * 1024
        try:
            while remaining > 0:
                chunk = source.read(min(buf_size, remaining))
                if not chunk:
                    break
                outputfile.write(chunk)
                remaining -= len(chunk)
        except (BrokenPipeError, ConnectionAbortedError, ConnectionResetError):
            pass

    def log_message(self, format, *args):
        # Clean concise request log
        sys.stdout.write(f"[HTTP] {self.address_string()} - {format % args}\n")
        sys.stdout.flush()


def create_server(directory, preferred_port=8080):
    mimetypes.init()
    handler_cls = partial(BlueDotHTTPHandler, directory=directory)
    for port in (preferred_port, preferred_port + 1, 0):
        try:
            httpd = ThreadingHTTPServer(("0.0.0.0", port), handler_cls)
            return httpd, httpd.server_address[1]
        except OSError:
            continue
    raise RuntimeError("No se pudo abrir ningún puerto local.")


# ============================================================================
# Tkinter QR Window
# ============================================================================

def launch_qr_window(matrix, url, on_close):
    import tkinter as tk

    root = tk.Tk()
    root.title("BlueDot · Abrir en celular")
    root.configure(bg="#1B1D1E")
    root.resizable(False, False)

    n = len(matrix)
    quiet = 3
    mod_px = max(7, min(11, 320 // (n + quiet * 2)))
    canvas_size = (n + quiet * 2) * mod_px

    frame = tk.Frame(root, bg="#1B1D1E", padx=26, pady=22)
    frame.pack()

    title_row = tk.Frame(frame, bg="#1B1D1E")
    title_row.pack(pady=(0, 2))
    tk.Label(
        title_row,
        text="BlueDot",
        font=("Georgia", 18),
        fg="#F2EFEA",
        bg="#1B1D1E",
    ).pack(side="left")
    dot_cv = tk.Canvas(title_row, width=14, height=14, bg="#1B1D1E", highlightthickness=0)
    dot_cv.create_oval(3, 3, 11, 11, fill="#8AB4C8", outline="")
    dot_cv.pack(side="left", padx=(6, 0), pady=(4, 0))

    tk.Label(
        frame,
        text="BLUEDOT",
        font=("Consolas", 8),
        fg="#8FA395",
        bg="#1B1D1E",
    ).pack(pady=(0, 8))

    tk.Label(
        frame,
        text="Escanea este QR con la cámara de tu iPhone o Android",
        font=("Segoe UI", 10),
        fg="#9CA1A3",
        bg="#1B1D1E",
    ).pack(pady=(0, 14))

    qr_canvas = tk.Canvas(
        frame,
        width=canvas_size,
        height=canvas_size,
        bg="#FFFFFF",
        highlightthickness=1,
        highlightbackground="#323638",
    )
    qr_canvas.pack()

    for r, row in enumerate(matrix):
        for c, val in enumerate(row):
            if val:
                x0 = (c + quiet) * mod_px
                y0 = (r + quiet) * mod_px
                qr_canvas.create_rectangle(
                    x0, y0, x0 + mod_px, y0 + mod_px,
                    fill="#1B1D1E", outline=""
                )

    url_label = tk.Label(
        frame,
        text=url,
        font=("Consolas", 13, "bold"),
        fg="#D8C8B4",
        bg="#232627",
        padx=14,
        pady=8,
    )
    url_label.pack(pady=(16, 10), fill="x")

    status_var = tk.StringVar(value="Servidor Wi-Fi activo · Misma red que tu celular")

    def copy_url():
        root.clipboard_clear()
        root.clipboard_append(url)
        status_var.set("URL copiada al portapapeles")
        root.after(2200, lambda: status_var.set("Servidor Wi-Fi activo · Misma red que tu celular"))

    btn = tk.Button(
        frame,
        text="Copiar URL",
        command=copy_url,
        font=("Segoe UI", 10, "bold"),
        fg="#1B1D1E",
        bg="#D8C8B4",
        activebackground="#C8B69E",
        relief="flat",
        padx=18,
        pady=7,
        cursor="hand2",
    )
    btn.pack(pady=(0, 10))

    tk.Label(
        frame,
        textvariable=status_var,
        font=("Segoe UI", 9),
        fg="#8FA395",
        bg="#1B1D1E",
    ).pack()

    tk.Label(
        frame,
        text="Cierra esta ventana para apagar el servidor.",
        font=("Segoe UI", 8),
        fg="#6E7477",
        bg="#1B1D1E",
    ).pack(pady=(4, 0))

    def handle_close():
        try:
            on_close()
        finally:
            root.destroy()

    root.protocol("WM_DELETE_WINDOW", handle_close)
    root.mainloop()


def main():
    # Windows consoles default to cp1252 and crash on the QR block glyphs.
    # Force UTF-8 with replacement so the server always starts.
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except (AttributeError, ValueError):
        pass

    app_dir = os.path.dirname(os.path.abspath(__file__))
    httpd, port = create_server(app_dir, preferred_port=8080)
    lan_ip = detect_lan_ip()
    url = f"http://{lan_ip}:{port}"
    matrix = encode_qr(url)

    print("=" * 56)
    print("  BLUEDOT · SERVIDOR LOCAL WIFI")
    print("=" * 56)
    print(f"  URL para tu celular:  {url}")
    print("  Escanea el QR con la cámara de tu iPhone o Android:")
    print()
    try:
        print(render_qr_terminal(matrix, border=2))
    except UnicodeEncodeError:
        print("  (Esta consola no puede dibujar el QR: abre la URL de arriba en el celular)")
    print()
    print("  * Asegúrate de que PC y celular estén en el mismo Wi-Fi.")
    print("  * Si Windows Firewall pregunta, pulsa 'Permitir acceso'.")
    print("  * Mantén esta ventana abierta mientras usas o instalas la app.")
    print("=" * 56)
    sys.stdout.flush()

    server_thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    server_thread.start()

    try:
        launch_qr_window(matrix, url, on_close=httpd.shutdown)
    except Exception:
        # Fallback if display/tkinter isn't available
        try:
            server_thread.join()
        except KeyboardInterrupt:
            pass
    finally:
        httpd.shutdown()
        httpd.server_close()


if __name__ == "__main__":
    main()
