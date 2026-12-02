"""Small integer rasterizer used to author the scenery and the original resident sheets."""
import math
import struct
import zlib
from functools import lru_cache


@lru_cache(maxsize=2048)
def color(value):
    if isinstance(value, tuple):
        return bytes(value)
    value = value.lstrip("#")
    return bytes.fromhex(value + ("ff" if len(value) == 6 else ""))


class Bitmap:
    def __init__(self, width, height, background="00000000"):
        self.w, self.h = width, height
        self.data = bytearray(color(background) * (width * height))

    def pixel(self, x, y, shade):
        x, y = round(x), round(y)
        if 0 <= x < self.w and 0 <= y < self.h:
            i = (y * self.w + x) * 4
            self.data[i:i + 4] = color(shade)

    def rect(self, x, y, w, h, shade):
        x, y, w, h = map(round, (x, y, w, h))
        left, right = max(0, x), min(self.w, x + w)
        if right <= left:
            return
        row = color(shade) * (right - left)
        for yy in range(max(y, 0), min(y + h, self.h)):
            p = (yy * self.w + left) * 4
            self.data[p:p + len(row)] = row

    def ellipse(self, cx, cy, rx, ry, shade):
        if rx < 0 or ry < 0:
            return
        for y in range(math.ceil(cy - ry), math.floor(cy + ry) + 1):
            t = (y - cy) / max(ry + 0.3, 0.5)
            dx = rx * math.sqrt(max(0, 1 - t * t))
            left, right = math.ceil(cx - dx), math.floor(cx + dx)
            self.rect(left, y, right - left + 1, 1, shade)

    def poly(self, points, shade):
        bottom = math.ceil(max(y for x, y in points))
        for y in range(max(0, math.floor(min(y for x, y in points))), min(self.h, bottom + 1)):
            scan = y + 0.35
            xs = []
            for (x1, y1), (x2, y2) in zip(points, points[1:] + points[:1]):
                if min(y1, y2) <= scan < max(y1, y2):
                    xs.append(x1 + (scan - y1) * (x2 - x1) / (y2 - y1))
            xs.sort()
            for left, right in zip(xs[::2], xs[1::2]):
                self.rect(math.ceil(left), y, math.ceil(right) - math.ceil(left), 1, shade)

    def line(self, x0, y0, x1, y1, shade):
        x0, y0, x1, y1 = map(round, (x0, y0, x1, y1))
        dx, dy = abs(x1-x0), -abs(y1-y0)
        sx = 1 if x0 < x1 else -1
        sy = 1 if y0 < y1 else -1
        err = dx + dy
        while True:
            self.pixel(x0, y0, shade)
            if (x0, y0) == (x1, y1):
                return
            twice = 2 * err
            if twice >= dy:
                err += dy
                x0 += sx
            if twice <= dx:
                err += dx
                y0 += sy

    def blit(self, src, x, y, flip=False):
        for sy in range(max(0, -y), min(src.h, self.h-y)):
            for sx in range(max(0, -x), min(src.w, self.w-x)):
                i = (sy * src.w + (src.w-1-sx if flip else sx)) * 4
                if src.data[i+3]:
                    j = ((sy+y) * self.w + sx+x) * 4
                    self.data[j:j+4] = src.data[i:i+4]

    def save(self, path):
        def chunk(name, body):
            return struct.pack(">I",len(body))+name+body+struct.pack(">I",zlib.crc32(name+body)&0xffffffff)
        rows = b"".join(b"\0"+self.data[y*self.w*4:(y+1)*self.w*4] for y in range(self.h))
        with open(path,"wb") as file:
            file.write(b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">IIBBBBB",self.w,self.h,8,6,0,0,0))+chunk(b"IDAT",zlib.compress(rows,9))+chunk(b"IEND",b""))
